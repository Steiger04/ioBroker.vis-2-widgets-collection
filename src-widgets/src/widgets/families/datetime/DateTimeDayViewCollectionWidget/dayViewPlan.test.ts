/**
 * What the Tagesblick shows in its box, how it arranges it and how large: from the box, the settings and the
 * widths of its texts.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/dayViewPlan.test
 * @remarks
 * The thresholds are counted by hand from the design: at its least Maßstab, 11/12, where the smallest text
 * has 11 px.
 */
import { describe, expect, it } from 'vitest';

import { fixedTextWidths } from '@/widgets/families/datetime/shared/textWidths';
import { NARROW_TEXT_WIDTHS } from '@/testing/dayViewTextWidths';
import { cappedStage } from '@/widgets/families/shared/stageRule';
import type { DateTimeDayViewFieldsRxData } from '@/types/field-definitions/date-time-day-view-fields';
import { readDayViewData } from './dayViewFields';
import type { DayViewInput } from './dayViewPart';
import { dayViewPlan, dayViewStage, type DayViewPlan } from './dayViewPlan';
import { dayViewTexts } from './dayViewTexts';

const textWidths = NARROW_TEXT_WIDTHS;

const TIME_AND_DATE: DayViewInput = {
    data: readDayViewData({}),
    lang: 'de',
    hasPlace: false,
    hasAppointments: false,
    hasHoliday: false,
    textWidths,
};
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
            // Here the date stands beside the time.
            [32, 'einfach long'],
            [31, 'mini long'],
            [30, 'mini long'],
            [29, 'mini'],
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
        const timeAlone = { ...TIME_AND_DATE, data: readDayViewData({ datumZeigen: false }) };

        expect(shownIn(272, 73, TIME_AND_DATE)).toBe('voll short week');
        expect(shownIn(272, 84, TIME_AND_DATE)).toBe('voll long week');
        expect(shownIn(272, 84, timeAlone)).toBe('voll');
    });

    it('loses to a long pattern the week, then the date, but nothing below them', () => {
        const withPattern = (date: number): DayViewInput => ({
            ...ALL,
            data: readDayViewData({ datumsformat: 'muster' }),
            textWidths: { ...textWidths, date },
        });

        expect(shownIn(272, 600, withPattern(16))).toBe('voll long week sun:drawing 4 lines');
        expect(shownIn(272, 600, withPattern(18))).toBe('voll long sun:drawing 4 lines');
        expect(shownIn(272, 600, withPattern(22))).toBe('voll sun:drawing 4 lines');
        // Alone it may be smaller.
        expect(shownIn(272, 100, withPattern(22))).toBe('einfach long');
        // Where others stand beside it in Einfach, they stay.
        for (let height = 122; height < 203; height++) {
            expect(shownIn(272, height, withPattern(22))).toBe(
                shownIn(272, height, withPattern(8)).replace(' long', ''),
            );
        }
    });

    it('leaves the sun some free sky, before it costs a line', () => {
        const input: DayViewInput = { ...ALL, data: readDayViewData({ sonnendarstellung: 'himmel' }) };

        expect(shownIn(272, 283, input)).toBe('voll long week sun:drawing 4 lines');
        expect(shownIn(272, 282, input)).toBe('voll long week sun:line 4 lines');
        expect(shownIn(272, 218, input)).toBe('voll long week sun:line 3 lines');
        expect(shownIn(272, 147, input)).toBe('einfach long 1 lines');
    });
});

describe('what is set up and not to be seen', () => {
    /** It as one reads it; a number counts the appointments. */
    const leftOutIn = (...box: Parameters<typeof planIn>): string =>
        Object.entries(planIn(...box).leftOut)
            .filter(([, gone]) => gone)
            .map(([part, gone]) => (gone === true ? part : `${gone} ${part}`))
            .join(' ');

    it('follows what gives way to the height', () => {
        const steps: [number, string][] = [
            [294, ''],
            // The open symbol takes the place of the moon.
            [293, 'moon holiday'],
            [270, 'moon 1 appointments holiday'],
            [246, 'moon 2 appointments holiday'],
            // The small drawing of the sun shows it as well.
            [222, 'week moon 2 appointments holiday'],
            [174, 'week moon drawing 2 appointments holiday'],
            [147, 'week moon drawing times 2 appointments holiday'],
            [121, 'week moon drawing times 3 appointments holiday'],
            [29, 'date week moon drawing times 3 appointments holiday'],
        ];

        expect(steps.map(([height]) => [height, leftOutIn(272, height)])).toEqual(steps);
    });

    it('counts the holiday as the one line where no appointments are set up', () => {
        const holidayAlone = { ...ALL, hasAppointments: false };

        expect(leftOutIn(272, 147, holidayAlone)).toBe('week moon drawing times');
        expect(leftOutIn(272, 121, holidayAlone)).toBe('week moon drawing times holiday');
    });

    it('names the seconds where they have no room', () => {
        const seconds: DayViewInput = {
            ...TIME_AND_DATE,
            data: readDayViewData({ sekundenZeigen: true, datumZeigen: false }),
        };

        expect(leftOutIn(90, 24, seconds)).toBe('');
        expect(leftOutIn(90, 23, seconds)).toBe('seconds');
    });

    it('names nothing that is switched off or has no place, and no drawing the sky stands for', () => {
        expect(
            leftOutIn(272, 60, {
                ...TIME_AND_DATE,
                data: readDayViewData({ mondZeigen: false, kalenderwocheZeigen: false }),
            }),
        ).toBe('');
        expect(leftOutIn(272, 174, { ...ALL, data: readDayViewData({ sonnendarstellung: 'himmel' }) })).not.toContain(
            'drawing',
        );
    });
});

describe('the sun on the sky', () => {
    const input: DayViewInput = { ...ALL, data: readDayViewData({ sonnendarstellung: 'himmel' }) };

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
        const input: DayViewInput = { ...ALL, data: readDayViewData({ datumsformat: 'system' }) };

        expect(shownIn(208, 900, input)).toMatch(/^einfach long/);
    });

    it('goes alone where it is too long for the box, whatever its form', () => {
        const pattern: DayViewInput = {
            ...ALL,
            data: readDayViewData({ datumsformat: 'muster' }),
            textWidths: { ...textWidths, date: 40 },
        };

        expect(shownIn(272, 500, pattern)).toBe('voll sun:drawing 4 lines');
    });
});

describe('the moon', () => {
    it('changes no stage and no size', () => {
        const without = { ...ALL, data: readDayViewData({ mondZeigen: false }) };
        for (let width = 100; width < 900; width += 31) {
            for (const height of [60, 120, 250, 400, 1000]) {
                const { stage, scale, timeFont } = planIn(width, height);
                expect(planIn(width, height, without)).toMatchObject({ stage, scale, timeFont });
            }
        }
    });

    it('stands where there is room beside the date, in Voll alone', () => {
        expect(planIn(272, 400).signs.moon).toBe(true);
        expect(planIn(210, 900).signs.moon).toBe(false);
        expect(planIn(272, 200).signs.moon).toBe(false);
    });
});

describe('the open symbol', () => {
    it('changes no stage and no size', () => {
        const appointments = (termineAnzahl: number): DayViewInput => ({
            ...ALL,
            hasHoliday: false,
            data: readDayViewData({ termineAnzahl }),
        });
        let opened = 0;
        for (let width = 160; width < 1300; width += 31) {
            for (let height = 80; height < 900; height += 37) {
                const { stage, scale, timeFont, shown, opens } = planIn(width, height, appointments(10));
                if (stage === 'voll' && opens) {
                    // As many as it shows, so there is nothing to open.
                    const all = planIn(width, height, appointments(shown.lines));
                    expect(all).toMatchObject({ stage, scale, timeFont, opens: false });
                    opened++;
                }
            }
        }
        expect(opened).toBeGreaterThan(50);
    });

    it('stands in the line of the date where there is room, in the place of the moon', () => {
        expect(planIn(272, 280).signs).toEqual({ open: true, moon: false });
        expect(planIn(272, 400).signs).toEqual({ open: false, moon: true });
        expect(planIn(160, 250).signs).toEqual({ open: false, moon: false });
    });
});

describe('the arrangement', () => {
    it.each<[number, number, string, string]>([
        [152, 72, 'hoch', 'einfach long'],
        [272, 152, 'hoch', 'einfach long sun:times 1 lines'],
        [272, 272, 'hoch', 'voll long week sun:drawing 3 lines'],
        [360, 440, 'hoch', 'voll long week sun:drawing 4 lines'],
        [572, 332, 'breit', 'voll long week sun:drawing 4 lines'],
        [1232, 752, 'breit', 'voll long week sun:drawing 4 lines'],
        [1872, 1032, 'breit', 'voll long week sun:drawing 4 lines'],
        [552, 852, 'hoch', 'voll long week sun:drawing 4 lines'],
        [652, 62, 'quer', 'einfach long sun:small 1 lines'],
        [1152, 112, 'quer', 'voll long week sun:drawing 4 lines'],
        // The digits of this font are narrow, so in one line the time is large as well: schmal wins a little later.
        [192, 562, 'schmal', 'voll short week sun:drawing 4 lines'],
    ])('of %d × %d is %s', (width, height, arrangement, shown) => {
        expect(planIn(width, height).arrangement).toBe(arrangement);
        expect(shownIn(width, height)).toBe(shown);
    });

    it('is the one that shows more, be the time smaller', () => {
        const { arrangement, shown } = planIn(500, 240);

        expect([arrangement, shown.lines]).toEqual(['breit', 4]);
    });

    it('is schmal only where the time is at least twice as large', () => {
        const turns: number[] = [];
        for (let width = 100; width <= 340; width += 20) {
            let last = planIn(width, 60);
            for (let height = 61; height < 1000; height += 3) {
                const plan = planIn(width, height);
                if (last.arrangement !== 'schmal' && plan.arrangement === 'schmal') {
                    turns.push(plan.timeFont / last.timeFont);
                }
                last = plan;
            }
        }

        expect(turns.length).toBeGreaterThan(5);
        expect(Math.min(...turns)).toBeGreaterThan(1.97);
    });

    it('is one column where there is no list to stand beside it', () => {
        expect(planIn(1232, 752, TIME_AND_DATE).arrangement).toBe('hoch');
    });
});

describe('the tile', () => {
    const tile = (width: number, height: number, data: DateTimeDayViewFieldsRxData = {}): DayViewPlan =>
        dayViewPlan('mini', { width, height }, { ...ALL, data: readDayViewData(data) });

    it('shows the date beside the time where there is room for it', () => {
        expect(tile(140, 50).shown.date).toBe('long');
        expect(tile(114, 50).shown.date).toBe('short');
        // The time would be less than two and a half times as large: 30 and 15 px.
        expect(tile(114, 44).shown.date).toBeUndefined();
        expect(tile(84, 24).shown.date).toBeUndefined();
    });

    it('gives up the seconds before they get smaller than 11 px, then the time gets smaller', () => {
        const seconds = (height: number): boolean => tile(90, height, { sekundenZeigen: true }).shown.seconds;

        expect([60, 30, 24, 23, 10].map(seconds)).toEqual([true, true, true, false, false]);
        expect(tile(90, 10, { sekundenZeigen: true }).timeFont).toBeCloseTo(9.26);
    });

    it('never cuts anything off, with whatever beside the time', () => {
        for (const data of [{}, { sekundenZeigen: true }, { stundenformat: 'h12', sekundenZeigen: true } as const]) {
            for (let width = 10; width < 200; width += 13) {
                for (let height = 8; height < 120; height += 9) {
                    const { columns, scale } = tile(width, height, data);
                    const across =
                        columns.reduce((sum, column) => sum + column.width, 0) + 36 * scale * (columns.length - 1);
                    expect(across).toBeLessThanOrEqual(width + 0.001);
                    for (const { width: own, parts } of columns) {
                        expect(parts.reduce((sum, { gap, room }) => sum + gap + room.height, 0)).toBeLessThanOrEqual(
                            height + 0.001,
                        );
                        expect(Math.max(...parts.map(({ room }) => room.width))).toBeLessThanOrEqual(own + 0.001);
                    }
                }
            }
        }
    });
});

describe('the time of day', () => {
    /** Its size in px in a box as wide as given and high enough for one line. */
    const timeFont = (width: number, changed: Partial<DayViewInput> = {}): number =>
        planIn(width, 0.8 * width, { ...TIME_AND_DATE, ...changed }).timeFont;

    it('fills the width of its box in the font it is drawn in', () => {
        expect(timeFont(440)).toBeCloseTo(200, 0);
        expect(timeFont(440, { textWidths: { ...textWidths, digit: 0.95 } })).toBeCloseTo(110, 0);
    });

    it('leaves room for digits that reach out of their places', () => {
        expect(timeFont(440, { textWidths: { ...textWidths, digitLeft: 0.1, digitRight: 0.45 } })).toBeCloseTo(160, 0);
    });

    it('is smaller beside seconds, AM and PM, which are smaller still', () => {
        const alone = timeFont(440);
        const withSeconds = timeFont(440, { data: readDayViewData({ sekundenZeigen: true }) });
        const withPeriod = timeFont(440, { data: readDayViewData({ stundenformat: 'h12' }) });
        const withBoth = timeFont(440, { data: readDayViewData({ sekundenZeigen: true, stundenformat: 'h12' }) });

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
                    const { arrangement, timeFont: time, scale, shown } = planIn(width, height, input);
                    const isStacked = arrangement === 'schmal';
                    expect(time * (isStacked ? 1 : 2.2)).toBeLessThanOrEqual(width + 0.001);
                    expect(time * (isStacked ? 1.7 : 1)).toBeLessThanOrEqual(height);
                    expect(time).toBeGreaterThanOrEqual(shown.date ? 2.5 * 15 * scale : 0);
                }
            }
        }
    });
});
