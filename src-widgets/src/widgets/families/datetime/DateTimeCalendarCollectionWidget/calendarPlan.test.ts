/**
 * The plan of the Kalender through its size stages (spec „Größe und Anordnung“, ADR-0122 Nachtrag „the types one
 * operates“): Voll with sheet, KW and Tagesdetails in the arrangements Hoch and Breit, its ladder, Einfach with the
 * sheet and the head line, and below the sheet's least box the tile.
 *
 * @module widgets/families/datetime/DateTimeCalendarCollectionWidget/calendarPlan.test
 */
import { describe, expect, it } from 'vitest';

import { readCalendarData } from './calendarFields';
import { CALENDAR_TEXT_WIDTHS } from '@/testing/calendarTextWidths';
import { LARGEST_CORNER_INSET, ruleBoxOf } from '@/widgets/families/shared/standardFrame';
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';
import { CALENDAR_START, calendarPlan, calendarStage, type CalendarInput } from './calendarPlan';
import { CALENDAR_FIXED_WIDTHS, type CalendarTextWidths } from './calendarTexts';

/** A Kalender with a list of three rows and the KW column, or as changed. */
const input = (data: Record<string, unknown> = {}, listChosen = true): CalendarInput => ({
    data: readCalendarData({ kalenderwocheZeigen: true, ...data }),
    lang: 'de',
    listChosen,
    textWidths: CALENDAR_TEXT_WIDTHS,
});

/** What a box shows: its stage, its arrangement, whether the KW column stands and how many rows. */
const shown = (box: MeasuredBox, settings: CalendarInput = input()): string => {
    const stage = calendarStage(box, settings);
    if (stage === 'mini') {
        return 'mini';
    }
    const plan = calendarPlan(box, settings, stage);
    return `${stage} ${plan.arrangement} ${plan.weekNumbers ? 'KW' : '-'} ${plan.rows}`;
};

/** The states a box passes through while it shrinks a pixel at a time, each once. */
const ladder = (from: MeasuredBox, shrink: (box: MeasuredBox) => MeasuredBox, settings?: CalendarInput): string[] => {
    const states: string[] = [];
    for (let box = from; box.width > 0 && box.height > 0; box = shrink(box)) {
        const state = shown(box, settings);
        if (states.at(-1) !== state) {
            states.push(state);
        }
    }
    return states;
};
const lower = (box: MeasuredBox): MeasuredBox => ({ ...box, height: box.height - 1 });

describe('the plan of the Kalender', () => {
    it('reaches Voll with the KW column in the 320-px grid section at enough height', () => {
        expect(shown(ruleBoxOf({ width: 320, height: 640 }))).toBe('voll hoch KW 3');
    });

    it('lets the rows go from the back down to one, then the KW column with the last row, then becomes the tile', () => {
        expect(ladder({ width: 300, height: 640 }, lower)).toEqual([
            'voll hoch KW 3',
            'voll hoch KW 2',
            'voll hoch KW 1',
            'einfach hoch - 0',
            'mini',
        ]);
    });

    it('drops the KW column where the sheet with it would fall below its least box, before the last row', () => {
        expect(ladder({ width: 264, height: 640 }, lower)).toEqual(['einfach hoch - 1', 'einfach hoch - 0', 'mini']);
    });

    it('without a list has the head line alone: Voll with the KW column, else Einfach without it', () => {
        const settings = input({}, false);

        expect([shown({ width: 300, height: 640 }, settings), shown({ width: 264, height: 640 }, settings)]).toEqual([
            'voll hoch KW 0',
            'einfach hoch - 0',
        ]);
    });

    it('draws the Tagesdetails beside the sheet in a wide box, below it in a tall one: the larger sheet wins', () => {
        const wide = { width: 760, height: 320 };
        const tall = { width: 480, height: 640 };

        expect([shown(wide), shown(tall)]).toEqual(['voll breit KW 3', 'voll hoch KW 3']);
    });

    it('in Einfach shows the sheet, the head line, the KW column and the first row where they fit', () => {
        const box = { width: 480, height: 640 };

        expect(calendarPlan(box, input(), 'einfach')).toMatchObject({ weekNumbers: true, rows: 1 });
    });

    it('has a dialog only while it shows less than is set', () => {
        const opens = (box: MeasuredBox, settings = input()): boolean => {
            const stage = calendarStage(box, settings);
            return stage === 'mini' || calendarPlan(box, settings, stage).opens;
        };

        expect([
            opens({ width: 480, height: 640 }),
            opens({ width: 300, height: 330 }),
            opens({ width: 264, height: 640 }),
            opens({ width: 480, height: 640 }, input({ termineAnzahl: 1 })),
        ]).toEqual([false, true, true, false]);
        expect(calendarPlan({ width: 480, height: 640 }, input({ termineAnzahl: 1 }), 'einfach').opens).toBe(false);
        expect(calendarPlan({ width: 480, height: 640 }, input(), 'einfach').opens).toBe(true);
    });

    it('names the day in the head line in full where it fits, else short', () => {
        expect([
            calendarPlan({ width: 480, height: 640 }, input(), 'voll').dayForm,
            calendarPlan({ width: 300, height: 640 }, input(), 'voll').dayForm,
        ]).toEqual(['lang', 'kurz']);
    });

    it('keeps room in the head line for the open button while there is a dialog', () => {
        const box = { width: 320, height: 330 };
        const all = calendarPlan(box, input({ termineAnzahl: 2 }), 'voll');
        const less = calendarPlan(box, input(), 'voll');

        expect([all.rows, all.opens, all.dayForm]).toEqual([2, false, 'lang']);
        expect([less.rows, less.opens, less.dayForm]).toEqual([2, true, 'kurz']);
    });

    it('in its Mini-Dialog shows Voll with all its rows', () => {
        const plan = calendarPlan({ width: 300, height: 300 }, input({ termineAnzahl: 10 }), 'dialog');

        expect([plan.weekNumbers, plan.rows]).toEqual([true, 10]);
    });
});

/**
 * The widths of the Kalender's texts in em as Chrome measures them (14 px, 13 px the Zeitangabe; Roboto, else
 * Helvetica): the longest of each in every language, with a year, the longest Stellmeldung or count, either Stundenformat.
 */
const MEASURED: Readonly<Record<string, CalendarTextWidths>> = {
    de: { dayLong: 14.79, dayShort: 8.73, after: 9.62, when: 7.78 },
    en: { dayLong: 14.81, dayShort: 8.65, after: 9.75, when: 7.99 },
    es: { dayLong: 16.45, dayShort: 8.28, after: 12.4, when: 8.51 },
    fr: { dayLong: 13.23, dayShort: 8.56, after: 11.34, when: 9.5 },
    it: { dayLong: 13.01, dayShort: 8.06, after: 11.45, when: 8.28 },
    nl: { dayLong: 13.68, dayShort: 7.23, after: 9.25, when: 6.12 },
    pl: { dayLong: 15.62, dayShort: 8.84, after: 12.01, when: 7.73 },
    pt: { dayLong: 17.79, dayShort: 11.4, after: 12.9, when: 9.17 },
    ru: { dayLong: 15.9, dayShort: 9.29, after: 12.92, when: 7.27 },
    uk: { dayLong: 15.28, dayShort: 9.38, after: 12.42, when: 7.21 },
    'zh-cn': { dayLong: 10.57, dayShort: 9.55, after: 6.95, when: 7.6 },
};

describe('the plan of the Kalender in every language', () => {
    const inLanguage = (lang: string): CalendarInput => ({ ...input(), lang, textWidths: MEASURED[lang] });

    it('has fixed widths that hold the longest texts of every language', () => {
        for (const widths of Object.values(MEASURED)) {
            for (const name of ['dayLong', 'dayShort', 'after', 'when'] as const) {
                expect(CALENDAR_FIXED_WIDTHS[name]).toBeGreaterThanOrEqual(widths[name]);
            }
        }
    });

    it('shows the Start-Anordnung at the start size, also under the largest Eckeneinzug', () => {
        const boxes = [ruleBoxOf(CALENDAR_START.size), ruleBoxOf(CALENDAR_START.size, LARGEST_CORNER_INSET)];

        for (const lang of Object.keys(MEASURED)) {
            expect([lang, ...boxes.map(box => shown(box, inLanguage(lang)))]).toEqual([
                lang,
                'voll hoch KW 3',
                'voll hoch KW 3',
            ]);
        }
    });

    it('reaches Voll with the KW column in the 320-px grid section at enough height', () => {
        for (const lang of Object.keys(MEASURED)) {
            expect([lang, shown(ruleBoxOf({ width: 320, height: 640 }), inLanguage(lang))]).toEqual([
                lang,
                'voll hoch KW 3',
            ]);
        }
    });
});

describe('the Mondtage in the plan', () => {
    const withMoons = input({ mondtageZeigen: true });
    /** What a box shows, with whether the moons stand. */
    const shownWithMoons = (box: MeasuredBox): string => {
        const stage = calendarStage(box, withMoons);
        return stage === 'mini'
            ? 'mini'
            : `${shown(box, withMoons)}${calendarPlan(box, withMoons, stage).moons ? ' Mond' : ''}`;
    };

    it('change no stage: a box holds Voll, Einfach or the tile as without them', () => {
        for (let height = 640; height > 100; height -= 7) {
            const box = { width: 320, height };
            expect(calendarStage(box, withMoons)).toBe(calendarStage(box, input()));
        }
    });

    it('go first where the cells have no room, before a row or the KW column', () => {
        const states: string[] = [];
        for (let box: MeasuredBox = { width: 320, height: 760 }; box.height > 0; box = lower(box)) {
            const state = shownWithMoons(box);
            if (states.at(-1) !== state) {
                states.push(state);
            }
        }

        expect(states.slice(0, 2)).toEqual(['voll hoch KW 3 Mond', 'voll hoch KW 3']);
    });

    it('stand in the Mini-Dialog with everything else', () => {
        const plan = calendarPlan({ width: 320, height: 300 }, withMoons, 'dialog');

        expect([plan.moons, plan.weekNumbers, plan.rows]).toEqual([true, true, 3]);
    });
});
