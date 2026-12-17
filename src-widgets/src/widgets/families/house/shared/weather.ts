/**
 * The weather around the house: what its data points say, and whether snow lies — the one place it is worked out, for
 * every picture of the family and for the window that sets the house up.
 *
 * @module widgets/families/house/shared/weather
 * @remarks
 * No weather service is asked; what counts is bound. Nothing is guessed either: a value nobody has assigned is no
 * weather, a snow depth without a unit is no snow depth, and every doubt ends at „no snow“. Whether snow lies goes by
 * four rules, the first that can answer decides:
 * 1. a readable snow depth alone: from 1 cm on;
 * 2. it snows;
 * 3. snow fell within the hours snow stays, it has not rained since and it freezes;
 * 4. no snow — never because it is winter.
 *
 * Hail lies for minutes and melts nothing: it counts neither as snow nor as rain. Pure.
 */
import optionalNumber from '@/core/util/optionalNumber';
import { HOUR } from '@/widgets/families/shared/durations';
import { neutralOfDeviceValue, type DeviceValue } from '@/widgets/families/shared/valueMapping';
import {
    SNOW_DEPTH_UNITS,
    WEATHER_STATES,
    type HouseWeather,
    type SnowDepthUnit,
    type WeatherState,
} from './deviceList';
import { readState, type DeviceReport, type DeviceReports } from './houseSituation';

/** What a data point of the weather says. */
export type Told<T> =
    /** None is bound, or it has not answered yet, or it says nothing (no object, no value, not reported yet). */
    | { readonly kind: 'unbound' | 'pending' | 'silent' }
    /** It says something, but not what it means: nobody has assigned the value, or its unit is not known. */
    | { readonly kind: 'unclear'; readonly value: DeviceValue }
    | { readonly kind: 'known'; readonly value: T; readonly since?: number };

/** What is read of the weather. */
export interface WeatherReadings {
    readonly condition: Told<WeatherState>;
    /** In centimetres. */
    readonly snowDepth: Told<number>;
    /** In degrees Celsius. */
    readonly temperature: Told<number>;
}

/** A recorded weather: from when on it was so; without a state nobody can tell what it was. */
export interface RecordedWeather {
    readonly ts: number;
    readonly state: WeatherState | undefined;
}

/** From which depth on snow lies, in centimetres. */
const LYING_CM = 1;

/** How many centimetres a unit of the snow depth is. */
const CENTIMETRES: Readonly<Record<SnowDepthUnit, number>> = { m: 100, cm: 1, mm: 0.1 };

/** What a temperature is in degrees Celsius, by its unit in lower case. */
const CELSIUS: Readonly<Record<string, ((value: number) => number) | undefined>> = {
    '°f': value => ((value - 32) * 5) / 9,
    f: value => ((value - 32) * 5) / 9,
    k: value => value - 273.15,
};

/** Takes the noise off a converted number: 0.37 m are 37 cm. */
const settled = (value: number): number => Math.round(value * 1000) / 1000;

/**
 * A temperature in degrees Celsius.
 *
 * @param value - The number its data point reports.
 * @param unit - The unit its object names; without one, or with another than °F and K, it is °C.
 * @returns The degrees.
 */
export function inCelsius(value: number, unit: string | undefined): number {
    const convert = CELSIUS[unit?.trim().toLowerCase() ?? ''];
    return convert ? settled(convert(value)) : value;
}

/**
 * The unit of a snow depth as its data point names it.
 *
 * @param unit - The unit its object names.
 * @returns The unit; `undefined` for none or one that is no unit of a snow depth.
 */
export const snowDepthUnitOf = (unit: string | undefined): SnowDepthUnit | undefined =>
    SNOW_DEPTH_UNITS.find(known => known === unit?.trim().toLowerCase());

/**
 * The weather a value stands for.
 *
 * @param weather - The stored weather, with its Wertezuordnung.
 * @param value - The value of its data point.
 * @returns The weather; `undefined` while nobody has assigned the value.
 */
export const weatherStateOf = (weather: HouseWeather, value: DeviceValue): WeatherState | undefined =>
    neutralOfDeviceValue<WeatherState>(weather.condition?.mapping, WEATHER_STATES, value);

/** Reads one data point of the weather. */
function tell<T>(
    oid: string | undefined,
    reports: DeviceReports,
    read: (value: DeviceValue, report: DeviceReport) => T | undefined,
): Told<T> {
    if (!oid) {
        return { kind: 'unbound' };
    }
    const report = reports[oid];
    if (!report) {
        return { kind: 'pending' };
    }
    const point = readState(oid, report.state);
    if (!report.exists || point.kind !== 'reported') {
        return { kind: 'silent' };
    }
    const value = read(point.value, report);
    return value === undefined
        ? { kind: 'unclear', value: point.value }
        : { kind: 'known', value, ...(point.lc === undefined ? {} : { since: point.lc }) };
}

/**
 * Reads the data points of the weather.
 *
 * @param weather - The stored weather.
 * @param reports - What its data points have answered so far.
 * @returns What they say.
 */
export function weatherReadings(weather: HouseWeather, reports: DeviceReports): WeatherReadings {
    return {
        condition: tell(weather.condition?.oid, reports, value => weatherStateOf(weather, value)),
        snowDepth: tell(weather.snowDepth, reports, (value, report) => {
            const unit = snowDepthUnitOf(report.unit) ?? weather.snowDepthUnit;
            const depth = optionalNumber(value);
            return unit === undefined || depth === undefined || depth < 0
                ? undefined
                : settled(depth * CENTIMETRES[unit]);
        }),
        temperature: tell(weather.outdoorTemperature, reports, (value, report) => {
            const degrees = optionalNumber(value);
            return degrees === undefined ? undefined : inCelsius(degrees, report.unit);
        }),
    };
}

/**
 * Whether only the recorded weather can tell if snow lies: no rule before it answers, and it freezes.
 *
 * @param readings - What the data points say.
 * @param snowHours - How many hours snow stays after it fell.
 * @returns Whether the recording is to be read.
 */
export function asksRecording(readings: WeatherReadings, snowHours: number): boolean {
    const { condition, snowDepth, temperature } = readings;
    return (
        snowHours > 0 &&
        snowDepth.kind !== 'known' &&
        snowDepth.kind !== 'pending' &&
        condition.kind !== 'unbound' &&
        condition.kind !== 'pending' &&
        !(condition.kind === 'known' && (condition.value === 'snow' || condition.value === 'rain')) &&
        temperature.kind === 'known' &&
        temperature.value <= 0
    );
}

/**
 * Whether snow lies.
 *
 * @param readings - What the data points say.
 * @param snowHours - How many hours snow stays after it fell.
 * @param recorded - The recorded weather, oldest first; `undefined` where there is none to read.
 * @param now - The time, ms.
 * @returns Whether it does.
 */
export function snowLies(
    readings: WeatherReadings,
    snowHours: number,
    recorded: readonly RecordedWeather[] | undefined,
    now: number,
): boolean {
    const { condition, snowDepth } = readings;
    if (snowDepth.kind === 'known') {
        return snowDepth.value >= LYING_CM;
    }
    if (condition.kind === 'known' && condition.value === 'snow') {
        return true;
    }
    if (!recorded || !asksRecording(readings, snowHours)) {
        return false;
    }
    // What is reported now follows the last record, even where the recording is a change behind.
    const last = recorded[recorded.length - 1];
    const course =
        condition.kind === 'known' && condition.since !== undefined
            ? [...recorded, { ts: Math.max(condition.since, last?.ts ?? 0), state: condition.value }]
            : recorded;
    const snowfall = course.map(({ state }) => state).lastIndexOf('snow');
    if (snowfall < 0) {
        return false;
    }
    const stopped = course[snowfall + 1]?.ts ?? now;
    return stopped >= now - snowHours * HOUR && !course.slice(snowfall).some(({ state }) => state === 'rain');
}
