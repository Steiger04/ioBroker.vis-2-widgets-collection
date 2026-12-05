/**
 * The sizes of the Tagesblick from its box, its settings and the widths of its texts.
 *
 * @module DateTimeDayViewCollectionWidget/dayViewPlan.test
 */
import { describe, expect, it } from 'vitest';

import { fixedTextWidths } from '../lib/datetime/textWidths';
import { clockFont } from './clockNeed';
import type { DayViewInput } from './dayViewPart';
import { columnPlan, dayViewStage } from './dayViewPlan';
import { dayViewTexts } from './dayViewTexts';

/** A font whose „00:00“ is 2.2 em wide, its digits upright in their places. */
const textWidths = {
    ...fixedTextWidths(dayViewTexts({ data: {}, lang: 'de', hasPlace: false })),
    ...{ digit: 0.5, digitLeft: 0, digitRight: 0, colon: 0.2, period: 1.5 },
    ...{ date: 20, dateShort: 12, week: 2 },
};

const INPUT: DayViewInput = { data: {}, lang: 'de', hasPlace: false, textWidths };

/** The size of the time in px in a box as wide as given and as high as need be. */
const timeSize = (width: number, changed: Partial<DayViewInput> = {}): number =>
    clockFont(columnPlan({ width, height: 10_000 }, { ...INPUT, ...changed }).clockScale);

describe('the time of day', () => {
    it('fills the width of its box in the font it is drawn in', () => {
        expect(timeSize(440)).toBeCloseTo(200, 0);
        expect(timeSize(440, { textWidths: { ...textWidths, digit: 0.95 } })).toBeCloseTo(110, 0);
    });

    it('leaves room for digits that reach out of their places', () => {
        expect(timeSize(440, { textWidths: { ...textWidths, digitLeft: 0.1, digitRight: 0.45 } })).toBeCloseTo(160, 0);
    });

    it('is smaller beside seconds, AM and PM, which are smaller still', () => {
        const alone = timeSize(440);
        const withSeconds = timeSize(440, { data: { sekundenZeigen: true } });
        const withPeriod = timeSize(440, { data: { stundenformat: 'h12' } });
        const withBoth = timeSize(440, { data: { sekundenZeigen: true, stundenformat: 'h12' } });

        expect(withSeconds).toBeLessThan(alone);
        expect(withPeriod).toBeLessThan(alone);
        expect(withBoth).toBeLessThan(Math.min(withSeconds, withPeriod));
        // All of it as large as the hours: 2.2 + 0.2 + 1 + 1.5 em.
        expect(withBoth).toBeGreaterThan(1.2 * (440 / 4.9));
    });
});

describe('the date', () => {
    /** What stands in a box of a width: the date in its long or its short form, the week. */
    const shownIn = (width: number, data: DayViewInput['data'] = {}): string => {
        const box = { width, height: 10_000 };
        const { input } = columnPlan(box, { ...INPUT, data });
        const date = input.data.datumZeigen !== false && (input.shortDate ? 'short' : 'long');
        const week = input.data.datumZeigen !== false && input.data.kalenderwocheZeigen !== false && 'week';
        return [dayViewStage(box, { ...INPUT, data }), date, week].filter(Boolean).join(' ');
    };

    // At 11/12 of the design: 275 px long, 165 px short, 33 px the week with its gap.
    it('is shortened before anything goes, then the week goes, then the date', () => {
        expect(shownIn(309)).toBe('voll long week');
        expect(shownIn(307)).toBe('voll short week');
        expect(shownIn(199)).toBe('voll short week');
        expect(shownIn(197)).toBe('mini short');
        expect(shownIn(164)).toBe('mini');
    });

    it('goes after the week and the sun where the box is low, and leaves the sun where it is too long itself', () => {
        const shown = (width: number, height: number): string[] => {
            const { data, sunDrawn } = columnPlan({ width, height }, { ...INPUT, hasPlace: true }).input;
            return [
                data.datumZeigen !== false && 'date',
                data.datumZeigen !== false && data.kalenderwocheZeigen !== false && 'week',
                data.sonnendarstellung !== 'keine' && sunDrawn !== false && 'curve',
                data.sonnendarstellung !== 'keine' && 'sun',
            ].filter(part => part !== false);
        };

        // At 11/12 of the design: 63 px the time, 27 px the date, 79 px the curve and 26 px the sun with their gaps.
        expect(shown(480, 197)).toEqual(['date', 'week', 'curve', 'sun']);
        expect(shown(480, 193)).toEqual(['date', 'sun']);
        expect(shown(480, 118)).toEqual(['date', 'sun']);
        expect(shown(480, 114)).toEqual(['date']);
        expect(shown(480, 80)).toEqual([]);
        expect(shown(164, 500)).toEqual(['curve', 'sun']);
        expect(shown(164, 120)).toEqual(['sun']);
    });

    it('is never shortened in a format without a short form', () => {
        for (const datumsformat of ['kurz', 'system', 'muster'] as const) {
            expect(shownIn(307, { datumsformat })).toBe('mini long');
            expect(shownIn(274, { datumsformat })).toBe('mini');
        }
    });

    it('never makes the time smaller than its box allows', () => {
        const withDate = columnPlan({ width: 300, height: 1000 }, INPUT);
        const alone = columnPlan({ width: 300, height: 1000 }, { ...INPUT, data: { datumZeigen: false } });

        expect(withDate.clockScale).toBe(alone.clockScale);
        expect(withDate.scale).toBeLessThan(withDate.clockScale);
    });
});

describe('the moon', () => {
    const planIn = (
        width: number,
        height: number,
        data: DayViewInput['data'] = {},
    ): ReturnType<typeof columnPlan> & { stage: string } => ({
        ...columnPlan({ width, height }, { ...INPUT, data }),
        stage: dayViewStage({ width, height }, { ...INPUT, data }),
    });
    const hasMoon = (width: number, height = 10_000, data: DayViewInput['data'] = {}): boolean =>
        planIn(width, height, data).input.data.mondZeigen !== false;

    it('changes no stage and no size', () => {
        for (let width = 100; width < 700; width += 7) {
            for (const height of [60, 120, 200, 1000]) {
                const { stage, scale, clockScale } = planIn(width, height);
                expect(planIn(width, height, { mondZeigen: false })).toMatchObject({ stage, scale, clockScale });
            }
        }
    });

    // At 11/12 of the design: 308 px the long date with its week, 198 px the short one, 19 px the moon.
    it.each([
        [328, true],
        [326, false],
        [308, false],
        [307, true],
        [218, true],
        [216, false],
        // The tile.
        [197, false],
    ])('stands beside the date where there is room for both (%i px: %s)', (width, shown) => {
        expect(hasMoon(width)).toBe(shown);
    });

    it('takes nothing from the date as it comes', () => {
        expect(planIn(328, 10_000).scale).toBeCloseTo(planIn(326, 10_000).scale, 2);
    });
});
