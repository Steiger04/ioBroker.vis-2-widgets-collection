/**
 * The steps the Boost and the Urlaub surface offer (ADR-0120 Nachtrag 2026-11-30 K5): a step is
 * offered only where it exists, so the ordered write never skips one of them.
 *
 * @module widgets/families/heating/HeatingBoostHolidayCollectionWidget/surfaceSteps.test
 * @remarks
 * Runs in the dom project (`DOM_TS_TESTS`): the Heizzonen-Lesung translates display texts. Widget
 * data are written by hand, as the pick stores them (`<field>`, `<field>Object`, `<field>Zuordnung`).
 * Each offered sequence goes through the ordered write with a write that always succeeds.
 */
import { describe, expect, it } from 'vitest';

import { writeInOrder, type WriteStep } from '@/widgets/families/heating/shared/useOrderedWrite';
import { readZone } from '@/widgets/families/heating/shared/zoneReading';
import { boostStartSteps, boostSurface } from './boostSurfaceModel';
import { holidaySteps, holidaySurface } from './holidaySurfaceModel';

import type { WidgetData } from '@iobroker/types-vis-2';

/** A Bedeutung bound with its stored object (and mapping), as a pick stores it. */
const bind = (
    field: string,
    type: string,
    mapping?: Record<string, unknown>,
    write = true,
): Record<string, unknown> => ({
    [field]: `dev.0.room.${field}`,
    [`${field}Object`]: { _id: `dev.0.room.${field}`, type, write },
    ...(mapping ? { [`${field}Zuordnung`]: mapping } : {}),
});

/** What the ordered write skips of a sequence. */
async function skippedOf(data: Record<string, unknown>, steps: readonly WriteStep[]): Promise<unknown[]> {
    const result = await writeInOrder(readZone(data, {}), steps, () => Promise.resolve());
    return [...result.skipped];
}

const END = new Date(2026, 11, 27, 18, 0).getTime();

describe('the Boost surface offers only steps that exist', () => {
    it('offers no start where Boost maps `an` to a value its type does not take', () => {
        const data = { ...bind('soll', 'number'), ...bind('boost', 'number', { an: ['ein'], aus: ['aus'] }) };

        expect(boostSurface(readZone(data as WidgetData, {}), { boosting: false }).canStart).toBe(false);
    });

    it('offers no end where the way off maps nothing', () => {
        const data = { ...bind('soll', 'number'), ...bind('boost', 'boolean', { an: [true], aus: [] }) };

        expect(boostSurface(readZone(data as WidgetData, {}), { boosting: true }).end).toBeUndefined();
    });

    it('starts with a duration pill and Boost, and the ordered write skips none of them', async () => {
        const data = {
            ...bind('soll', 'number'),
            ...bind('boostDauer', 'number', { einheit: 'min' }),
            ...bind('boost', 'boolean', { an: [true], aus: [false] }),
        };
        const model = boostSurface(readZone(data, {}), { boosting: false });

        expect(model.canStart).toBe(true);
        await expect(skippedOf(data, boostStartSteps(model, 15))).resolves.toEqual([]);
    });
});

describe('the Urlaub surface offers only steps that exist', () => {
    /** HmIP-like: Ende as text, Urlaub through the operating mode, no own Urlaub temperature. */
    const holidayData = (setpointWritable: boolean): Record<string, unknown> => ({
        ...bind('soll', 'number', undefined, setpointWritable),
        ...bind('urlaubEnde', 'string', { zeitformat: 'YYYY_MM_DD HH:mm' }),
        ...bind('betriebsart', 'number', { auto: [0], manuell: [1], urlaub: [2] }),
    });

    it('leaves the set-point out of the sequence where it is not writable, and nothing is skipped', async () => {
        const data = holidayData(false);
        const zone = readZone(data, {});
        const steps = holidaySteps(holidaySurface(zone, {}), zone, { end: END, temperature: 17 });

        expect(steps.map(step => step.field)).toEqual(['urlaubEnde', 'betriebsart']);
        await expect(skippedOf(data, steps)).resolves.toEqual([]);
    });

    it('writes the temperature into a writable set-point after the trigger', async () => {
        const data = holidayData(true);
        const zone = readZone(data, {});
        const steps = holidaySteps(holidaySurface(zone, {}), zone, { end: END, temperature: 17 });

        expect(steps).toEqual([
            { field: 'urlaubEnde', value: '2026_12_27 18:00' },
            { field: 'betriebsart', neutral: 'urlaub' },
            { field: 'soll', value: 17 },
        ]);
        await expect(skippedOf(data, steps)).resolves.toEqual([]);
    });
});

describe('the Urlaub sequence and its Beginn', () => {
    /** Beginn and Ende as text, Urlaub through the operating mode, a writable set-point. */
    const DATA = {
        ...bind('soll', 'number'),
        ...bind('urlaubBeginn', 'string', { zeitformat: 'YYYY_MM_DD HH:mm' }),
        ...bind('urlaubEnde', 'string', { zeitformat: 'YYYY_MM_DD HH:mm' }),
        ...bind('betriebsart', 'number', { auto: [0], manuell: [1], urlaub: [2] }),
    };
    const BEGIN = new Date(2026, 11, 24, 18, 0).getTime();
    const LATER_END = new Date(2026, 11, 28, 18, 0).getTime();

    it('leaves the past Beginn out when Ende changes on a running Urlaub; the other steps keep their order', () => {
        const zone = readZone(DATA, {});
        const model = holidaySurface(zone, { holiday: { end: END } });

        expect(holidaySteps(model, zone, { begin: BEGIN, end: LATER_END, temperature: 17 })).toEqual([
            { field: 'urlaubEnde', value: '2026_12_28 18:00' },
            { field: 'betriebsart', neutral: 'urlaub' },
            { field: 'soll', value: 17 },
        ]);
    });

    it('still writes the Beginn of a geplant Urlaub', () => {
        const zone = readZone(DATA, {});
        const model = holidaySurface(zone, { plannedHoliday: { begin: BEGIN, end: END } });

        expect(holidaySteps(model, zone, { begin: BEGIN, end: LATER_END, temperature: 17 })).toEqual([
            { field: 'urlaubBeginn', value: '2026_12_24 18:00' },
            { field: 'urlaubEnde', value: '2026_12_28 18:00' },
            { field: 'betriebsart', neutral: 'urlaub' },
            { field: 'soll', value: 17 },
        ]);
    });
});
