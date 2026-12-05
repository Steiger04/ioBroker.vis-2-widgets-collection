/**
 * What the Tagesblick shows in its box, how it arranges it and how large: from the box, the settings and the
 * widths of its texts.
 *
 * @module DateTimeDayViewCollectionWidget/dayViewPlan.test
 * @remarks
 * The thresholds are counted by hand from the design: at its least Maßstab, 11/12, where the smallest text
 * has 11 px.
 */
import { describe, expect, it } from 'vitest';

import { fixedTextWidths } from '../lib/datetime/textWidths';
import { cappedStage } from '../lib/widgetFamily/stageRule';
import type { DayViewInput } from './dayViewPart';
import { dayViewPlan, dayViewStage, type DayViewPlan } from './dayViewPlan';
import { dayViewTexts } from './dayViewTexts';

/** A font whose „00:00“ is 2.2 em wide, its digits upright in their places. */
const textWidths = {
    ...fixedTextWidths(dayViewTexts({ data: {}, lang: 'de', hasPlace: false })),
    ...{ digit: 0.5, digitLeft: 0, digitRight: 0, colon: 0.2, period: 1.5 },
    ...{ date: 12, dateShort: 8, week: 3, sunTime: 3, polarDay: 5, whenDay: 6, whenTime: 6 },
};

const TIME_AND_DATE: DayViewInput = { data: {}, lang: 'de', hasPlace: false, textWidths };
/** All there is: the sun, three appointments and the holiday. */
const ALL: DayViewInput = { ...TIME_AND_DATE, hasPlace: true, hasAppointments: true, hasHoliday: true };

/** The plan of a box, with the stage it is drawn in. */
const planIn = (
    width: number,
    height: number,
    input: DayViewInput = ALL,
    ansicht = 'voll',
): DayViewPlan & { stage: string } => {
    const box = { width, height };
    const stage = cappedStage(dayViewStage(box, input), ansicht);
    return { ...dayViewPlan(stage, box, input), stage };
};

/** What stands in a box beside the time, as one reads it. */
const shownIn = (...box: Parameters<typeof planIn>): string => {
    const { stage, shown } = planIn(...box);
    const { date, week, sun, lines } = shown;
    return [stage, date, week && 'week', sun && `sun:${sun}`, lines && `${lines} lines`].filter(Boolean).join(' ');
};

describe('what is shown', () => {
    it('gives way to the height, the least important first', () => {
        const steps: [number, string][] = [
            [294, 'voll long week sun:drawing 4 lines'],
            [293, 'voll long week sun:drawing 3 lines'],
            [271, 'voll long week sun:drawing 3 lines'],
            [270, 'voll long week sun:drawing 2 lines'],
            [247, 'voll long week sun:drawing 2 lines'],
            [246, 'voll long week sun:drawing 1 lines'],
            [223, 'voll long week sun:drawing 1 lines'],
            [222, 'einfach long sun:small 1 lines'],
            [175, 'einfach long sun:small 1 lines'],
            [174, 'einfach long sun:times 1 lines'],
            [148, 'einfach long sun:times 1 lines'],
            [147, 'einfach long 1 lines'],
            [122, 'einfach long 1 lines'],
            [121, 'einfach long'],
            [67, 'einfach long'],
            [66, 'mini'],
        ];

        expect(steps.map(([height]) => [height, shownIn(272, height)])).toEqual(steps);
    });

    it('is all of Voll in a widget 320 px wide, be it as high as need be, before any text is measured', () => {
        // Frame and Inhaltsabstand take 48 px.
        const widest = { ...ALL, textWidths: fixedTextWidths(dayViewTexts(ALL)) };

        expect(shownIn(272, 600, widest)).toBe('voll short week sun:drawing 4 lines');
    });

    it('is in Einfach the first line and a small sun, however large the box', () => {
        expect(shownIn(1200, 900, ALL, 'einfach')).toBe('einfach long sun:small 1 lines');
    });

    it('counts as Voll where nothing else is set up', () => {
        const timeAlone = { ...TIME_AND_DATE, data: { datumZeigen: false } };

        expect(shownIn(272, 73, TIME_AND_DATE)).toBe('einfach long');
        expect(shownIn(272, 84, TIME_AND_DATE)).toBe('voll long week');
        expect(shownIn(272, 84, timeAlone)).toBe('voll');
    });

    it('leaves the sun some free sky, before it costs a line', () => {
        const input: DayViewInput = { ...ALL, data: { sonnendarstellung: 'himmel' } };

        expect(shownIn(272, 283, input)).toBe('voll long week sun:drawing 4 lines');
        expect(shownIn(272, 282, input)).toBe('voll long week sun:line 4 lines');
        expect(shownIn(272, 218, input)).toBe('voll long week sun:line 3 lines');
        expect(shownIn(272, 147, input)).toBe('einfach long 1 lines');
    });
});

describe('the sun on the sky', () => {
    const input: DayViewInput = { ...ALL, data: { sonnendarstellung: 'himmel' } };

    it.each([
        ['hoch', 360, 440],
        ['breit', 1232, 752],
    ])('has its free sky between the date and its times in %s', (arrangement, width, height) => {
        const plan = planIn(width, height, input);
        const [, date, times] = plan.texts;

        expect(plan.arrangement).toBe(arrangement);
        expect(plan.sky?.top).toBeGreaterThanOrEqual(date.top + date.height);
        expect((plan.sky?.top ?? 0) + (plan.sky?.height ?? 0)).toBeLessThanOrEqual(times.top + 0.001);
        expect(plan.sky?.height).toBeGreaterThan(60 * plan.scale);
        expect(plan.sky).toMatchObject({ left: 0, width: date.width });
    });

    it('has none of its own in another Sonnendarstellung', () => {
        expect(planIn(360, 440).sky).toBeUndefined();
    });
});

describe('the date', () => {
    // At the least Maßstab: 165 px long, 110 px short, 44 px the week with its gap.
    it('is shortened before anything goes', () => {
        expect(shownIn(210, 900)).toContain('voll long week');
        expect(shownIn(208, 900)).toContain('voll short week');
        expect(shownIn(155, 900)).toContain('voll short week');
        expect(shownIn(153, 900)).toMatch(/^einfach short/);
    });

    it('is never shortened in a format without a short form', () => {
        const input: DayViewInput = { ...ALL, data: { datumsformat: 'system' } };

        expect(shownIn(208, 900, input)).toMatch(/^einfach long/);
    });

    it('goes alone where it is too long for the box, whatever its form', () => {
        const pattern: DayViewInput = {
            ...ALL,
            data: { datumsformat: 'muster' },
            textWidths: { ...textWidths, date: 40 },
        };

        expect(shownIn(272, 500, pattern)).toBe('voll sun:drawing 4 lines');
    });
});

describe('the moon', () => {
    it('changes no stage and no size', () => {
        const without = { ...ALL, data: { mondZeigen: false } };
        for (let width = 100; width < 900; width += 31) {
            for (const height of [60, 120, 250, 400, 1000]) {
                const { stage, scale, timeFont } = planIn(width, height);
                expect(planIn(width, height, without)).toMatchObject({ stage, scale, timeFont });
            }
        }
    });

    it('stands where there is room beside the date, in Voll alone', () => {
        expect(planIn(272, 400).shown.moon).toBe(true);
        expect(planIn(210, 900).shown.moon).toBe(false);
        expect(planIn(272, 200).shown.moon).toBe(false);
    });
});

describe('the arrangement', () => {
    it.each<[number, number, string, string]>([
        [272, 272, 'hoch', 'voll long week sun:drawing 3 lines'],
        [360, 440, 'hoch', 'voll long week sun:drawing 4 lines'],
        [572, 332, 'breit', 'voll long week sun:drawing 4 lines'],
        [1232, 752, 'breit', 'voll long week sun:drawing 4 lines'],
        [1872, 1032, 'breit', 'voll long week sun:drawing 4 lines'],
        [552, 852, 'hoch', 'voll long week sun:drawing 4 lines'],
    ])('of %d × %d is %s', (width, height, arrangement, shown) => {
        expect(planIn(width, height).arrangement).toBe(arrangement);
        expect(shownIn(width, height)).toBe(shown);
    });

    it('is the one that shows more, be the time smaller', () => {
        const { arrangement, shown } = planIn(500, 240);

        expect([arrangement, shown.lines]).toEqual(['breit', 4]);
    });

    it('is one column where there is no list to stand beside it', () => {
        expect(planIn(1232, 752, TIME_AND_DATE).arrangement).toBe('hoch');
    });
});

describe('the time of day', () => {
    /** Its size in px in a box as wide as given and as high as need be. */
    const timeFont = (width: number, changed: Partial<DayViewInput> = {}): number =>
        planIn(width, 10_000, { ...TIME_AND_DATE, ...changed }).timeFont;

    it('fills the width of its box in the font it is drawn in', () => {
        expect(timeFont(440)).toBeCloseTo(200, 0);
        expect(timeFont(440, { textWidths: { ...textWidths, digit: 0.95 } })).toBeCloseTo(110, 0);
    });

    it('leaves room for digits that reach out of their places', () => {
        expect(timeFont(440, { textWidths: { ...textWidths, digitLeft: 0.1, digitRight: 0.45 } })).toBeCloseTo(160, 0);
    });

    it('is smaller beside seconds, AM and PM, which are smaller still', () => {
        const alone = timeFont(440);
        const withSeconds = timeFont(440, { data: { sekundenZeigen: true } });
        const withPeriod = timeFont(440, { data: { stundenformat: 'h12' } });
        const withBoth = timeFont(440, { data: { sekundenZeigen: true, stundenformat: 'h12' } });

        expect(withSeconds).toBeLessThan(alone);
        expect(withPeriod).toBeLessThan(alone);
        expect(withBoth).toBeLessThan(Math.min(withSeconds, withPeriod));
        // All of it as large as the hours: 2.2 + 0.2 + 1 + 1.5 em.
        expect(withBoth).toBeGreaterThan(1.2 * (440 / 4.9));
    });

    it('is at least two and a half times as large as the date, and never too large for its box', () => {
        for (let width = 150; width < 1900; width += 70) {
            for (let height = 80; height < 1100; height += 70) {
                for (const input of [ALL, TIME_AND_DATE]) {
                    const { timeFont: time, scale, shown } = planIn(width, height, input);
                    expect(time * 2.2).toBeLessThanOrEqual(width + 0.001);
                    expect(time).toBeLessThanOrEqual(height);
                    expect(time).toBeGreaterThanOrEqual(shown.date ? 2.5 * 15 * scale : 0);
                }
            }
        }
    });
});
