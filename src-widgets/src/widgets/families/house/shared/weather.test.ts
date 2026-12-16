import { describe, expect, it } from 'vitest';

import { DEMO_WEATHER } from '@/testing/houseWeather';
import type { WeatherState } from './deviceList';
import type { DeviceReport, DeviceReports } from './houseSituation';
import { snowLies, weatherReadings, type RecordedWeather } from './weather';

const HOUR = 3_600_000;
const NOW = Date.UTC(2026, 0, 20, 12);

/** What a data point answered; `undefined` as the value for one without any. */
const report = (val: ioBroker.StateValue | undefined, unit?: string, lc = NOW - 2 * HOUR): DeviceReport => ({
    state: val === undefined ? null : ({ val, ack: true, ts: lc, lc, from: 'demo', q: 0 } as ioBroker.State),
    exists: true,
    ...(unit ? { unit } : {}),
});

/** The weather of a case, and since when it is as it is. */
interface Case {
    readonly condition?: WeatherState;
    readonly depth?: readonly [value: ioBroker.StateValue, unit?: string];
    readonly temperature?: number;
    readonly hours?: number;
    /** What was recorded: how many hours ago it began, and what. */
    readonly recorded?: readonly (readonly [hoursAgo: number, state: WeatherState])[];
}

/** Whether snow lies in a case. What is left out is bound, but reports nothing. */
function lies({ condition = 'clouds', depth, temperature, hours = 12, recorded }: Case): boolean {
    const readings = weatherReadings(DEMO_WEATHER, {
        'demo.0.weather': report(condition),
        'demo.0.snow': report(depth?.[0], depth?.[1]),
        'demo.0.outside': report(temperature, '°C'),
    });
    const records = recorded?.map(([ago, state]): RecordedWeather => ({ ts: NOW - ago * HOUR, state }));
    return snowLies(readings, hours, records, NOW);
}

/** It snowed for an hour, until so many hours ago. */
const snowed = (hoursAgo: number): NonNullable<Case['recorded']> => [
    [hoursAgo + 5, 'clear'],
    [hoursAgo + 1, 'snow'],
    [hoursAgo, 'clouds'],
];

describe('snow lies', () => {
    it.each<[string, Case, boolean]>([
        ['37 cm at 4 °C', { depth: [37, 'cm'], temperature: 4 }, true],
        ['1 cm', { depth: [1, 'cm'] }, true],
        ['less than 1 cm', { depth: [0.9, 'cm'] }, false],
        ['0 cm in a winter frost', { depth: [0, 'cm'], temperature: -8, recorded: snowed(3) }, false],
        ['0 cm while it snows', { depth: [0, 'cm'], condition: 'snow' }, false],
    ])('by the snow depth alone where there is one: %s', (_case, weather, expected) => {
        expect(lies(weather)).toBe(expected);
    });

    it.each<[string, Case, boolean]>([
        ['it snows', { condition: 'snow', temperature: 2 }, true],
        ['it snows, nothing else is known', { condition: 'snow' }, true],
        ['it snows and no hours are set', { condition: 'snow', hours: 0 }, true],
        ['snow fell 10 hours ago and it freezes', { temperature: -2, recorded: snowed(10) }, true],
        ['snow fell 10 hours ago and it is just 0 °C', { temperature: 0, recorded: snowed(10) }, true],
        ['snow fell 14 hours ago', { temperature: -2, recorded: snowed(14) }, false],
        ['snow fell 14 hours ago and 24 are set', { temperature: -2, recorded: snowed(14), hours: 24 }, true],
        [
            'it began to snow 14 hours ago and stopped 10 hours ago',
            {
                temperature: -2,
                recorded: [
                    [14, 'snow'],
                    [10, 'clouds'],
                ],
            },
            true,
        ],
        [
            'it has rained since',
            {
                temperature: -2,
                recorded: [
                    [10, 'snow'],
                    [9, 'rain'],
                    [7, 'clouds'],
                ],
            },
            false,
        ],
        ['it rains now', { condition: 'rain', temperature: -2, recorded: [[10, 'snow']] }, false],
        [
            'it rained before',
            {
                temperature: -2,
                recorded: [
                    [12, 'rain'],
                    [10, 'snow'],
                    [9, 'clear'],
                ],
            },
            true,
        ],
        ['it thaws', { temperature: 3, recorded: snowed(3) }, false],
        ['nothing is recorded', { temperature: -2 }, false],
        ['the record holds no snow', { temperature: -2, recorded: [[20, 'clear']] }, false],
        ['the temperature outside is not known', { recorded: snowed(3) }, false],
        ['no hours are set', { temperature: -2, recorded: snowed(1), hours: 0 }, false],
    ])('without a snow depth: %s', (_case, weather, expected) => {
        expect(lies(weather)).toBe(expected);
    });

    it('counts a snowfall that only stopped with the last report, though its end is not recorded yet', () => {
        expect(lies({ temperature: -2, recorded: [[30, 'snow']] })).toBe(true);
    });
});

describe('what is read of the weather', () => {
    const depthOf = (unit: string | undefined, value: ioBroker.StateValue, stored?: 'm' | 'cm' | 'mm'): unknown =>
        weatherReadings(
            { ...DEMO_WEATHER, ...(stored ? { snowDepthUnit: stored } : {}) },
            { 'demo.0.snow': report(value, unit) },
        ).snowDepth;

    it.each([
        ['m', 0.37, 37],
        ['cm', 37, 37],
        ['mm', 370, 37],
        [' CM ', '37', 37],
    ])('the snow depth in %s', (unit, value, cm) => {
        expect(depthOf(unit, value)).toEqual({ kind: 'known', value: cm, since: NOW - 2 * HOUR });
    });

    it('takes the unit the user gave where the data point names none, and never over one it names', () => {
        expect(depthOf(undefined, 370, 'mm')).toMatchObject({ kind: 'known', value: 37 });
        expect(depthOf('cm', 37, 'mm')).toMatchObject({ kind: 'known', value: 37 });
    });

    it.each<[string, string | undefined, ioBroker.StateValue]>([
        ['without a unit', undefined, 37],
        ['with a unit nobody knows', 'kg', 37],
        ['with a text for a number', 'cm', 'deep'],
        ['below nothing', 'cm', -1],
    ])('guesses no snow depth %s', (_case, unit, value) => {
        expect(depthOf(unit, value)).toEqual({ kind: 'unclear', value });
    });

    it.each([
        ['°C', -3, -3],
        ['°F', 14, -10],
        ['K', 263.15, -10],
        [undefined, -3, -3],
    ])('the temperature outside in %s', (unit, value, celsius) => {
        const { temperature } = weatherReadings(DEMO_WEATHER, { 'demo.0.outside': report(value, unit) });

        expect(temperature).toMatchObject({ kind: 'known', value: celsius });
    });

    it('tells apart what is not bound, has not answered, says nothing and says something nobody assigned', () => {
        const conditionOf = (reports: DeviceReports, weather = DEMO_WEATHER): unknown =>
            weatherReadings(weather, reports).condition;

        expect(conditionOf({}, { snowHours: 12 })).toEqual({ kind: 'unbound' });
        expect(conditionOf({})).toEqual({ kind: 'pending' });
        expect(conditionOf({ 'demo.0.weather': report(undefined) })).toEqual({ kind: 'silent' });
        expect(conditionOf({ 'demo.0.weather': { ...report('rain'), exists: false } })).toEqual({ kind: 'silent' });
        expect(conditionOf({ 'demo.0.weather': report('fog') })).toEqual({ kind: 'unclear', value: 'fog' });
    });
});
