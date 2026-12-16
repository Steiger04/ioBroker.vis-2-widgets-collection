/**
 * The weather around the house as its data points report it, and whether snow lies.
 *
 * @module widgets/families/house/shared/useWeather
 * @remarks
 * The one place a component follows the weather: the drawings read it through `useOutside`, the window that sets the
 * house up reads it to say what it makes of a choice. The weather is followed apart from the devices, as it never
 * makes the house less calm. The recording is read only while the rules of `weather` cannot do without it.
 */
import { useMemo, useState } from 'react';

import { pickAutoInstance } from '@/core/history/historyFetcher';
import { useNowReading } from '@/widgets/families/shared/now';
import type { HouseWeather } from './deviceList';
import type { HouseConnection } from './houseWatch';
import type { Recording } from './recording';
import { useAnswers } from './useAnswers';
import { useRecording } from './useRecording';
import {
    asksRecording,
    snowLies,
    weatherReadings,
    weatherStateOf,
    type RecordedWeather,
    type WeatherReadings,
} from './weather';

/** How much further back than the hours the recording is read: the snowfall may have begun before them. */
const LEAD_HOURS = 24;

/** The weather around the house. */
export interface WeatherAround {
    /** What its data points say. */
    readonly readings: WeatherReadings;
    /** The unit the data point of the snow depth names itself; `undefined` without one, and while it has not answered. */
    readonly depthUnit?: string;
    /** Whether the weather is recorded; `undefined` while that is not known. */
    readonly recorded?: boolean;
    /** Whether the recording is needed now but could not be read. */
    readonly recordingFailed: boolean;
    /** Whether snow lies. */
    readonly snow: boolean;
}

/** The recorded weather in its neutral states, every change once. */
function recordedWeather(weather: HouseWeather, recording: Recording): RecordedWeather[] {
    const points = recording.kind === 'read' ? recording.points : [];
    return points
        .map(({ ts, value }) => ({ ts, state: value === undefined ? undefined : weatherStateOf(weather, value) }))
        .filter(({ state }, index, all) => index === 0 || all[index - 1].state !== state);
}

/**
 * Follows the weather.
 *
 * @param connection - The host's connection.
 * @param weather - The data points around the weather.
 * @returns The weather.
 */
export function useWeather(connection: HouseConnection, weather: HouseWeather): WeatherAround {
    const { condition, snowDepth, outdoorTemperature, snowHours } = weather;
    const { reports, current } = useAnswers(connection, [condition?.oid, snowDepth, outdoorTemperature]);
    const readings = useMemo(() => weatherReadings(weather, reports), [weather, reports]);

    const report = condition && reports[condition.oid];
    const recorded = report && pickAutoInstance({ common: report.common }) !== null;
    const asks = asksRecording(readings, snowHours);
    const recording = useRecording(connection, {
        oid: asks && recorded ? condition?.oid : undefined,
        hours: snowHours + LEAD_HOURS,
        current,
    });
    const course = useMemo(() => recording && recordedWeather(weather, recording), [weather, recording]);

    const undecided =
        readings.snowDepth.kind === 'pending' ||
        readings.condition.kind === 'pending' ||
        readings.temperature.kind === 'pending' ||
        (asks && recorded && !recording);
    const lies = useNowReading(now =>
        undecided ? undefined : snowLies(readings, snowHours, course, now ? now.at : Date.now()),
    );
    // Snow does not melt while it is found out whether it lies.
    const [snow, setSnow] = useState(false);
    if (lies !== undefined && lies !== snow) {
        setSnow(lies);
    }
    const depthUnit = snowDepth === undefined ? undefined : reports[snowDepth]?.unit;
    return {
        readings,
        ...(depthUnit === undefined ? {} : { depthUnit }),
        ...(recorded === undefined ? {} : { recorded }),
        recordingFailed: recording?.kind === 'failed',
        snow: lies ?? snow,
    };
}
