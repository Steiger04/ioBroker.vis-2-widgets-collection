/**
 * What every type of the family leaves out, by its Weglassgrund, and whether its Mini-Dialog exists — one table over
 * all seven types, at the interface of the family module (ADR-0122 Nachtrag 2026-12-08 no. 1).
 *
 * @module widgets/families/datetime/shared/leftOutReasons.types.test
 * @remarks
 * A row is a box (inside frame and Inhaltsabstand; the tile in its own box, half the Inhaltsabstand larger), an
 * Ansicht and the settings. Counted with the narrow letters of the type tests; the expectations are those the plan and
 * Platzhinweis tests of the types pin.
 */
import { describe, expect, it } from 'vitest';

import { ALARM_LEFT_OUT, type AlarmInput } from '@/widgets/families/datetime/DateTimeAlarmCollectionWidget/alarmPlan';
import {
    CALENDAR_LEFT_OUT,
    type CalendarInput,
} from '@/widgets/families/datetime/DateTimeCalendarCollectionWidget/calendarPlan';
import type { DayRingInput } from '@/widgets/families/datetime/DateTimeDayRingCollectionWidget/dayRingPlan';
import { DAY_RING_LEFT_OUT } from '@/widgets/families/datetime/DateTimeDayRingCollectionWidget/ringLeavingOut';
import type { DayViewInput } from '@/widgets/families/datetime/DateTimeDayViewCollectionWidget/dayViewPart';
import { DAY_VIEW_LEFT_OUT } from '@/widgets/families/datetime/DateTimeDayViewCollectionWidget/dayViewPlan';
import {
    PERIOD_LEFT_OUT,
    type PeriodInput,
} from '@/widgets/families/datetime/DateTimePeriodCollectionWidget/periodPlan';
import {
    POINTS_LEFT_OUT,
    pointsList,
    type PointParts,
    type PointsInput,
} from '@/widgets/families/datetime/DateTimePointsCollectionWidget/pointsPlan';
import {
    plannedListOf,
    WORLD_CLOCK_LEFT_OUT,
    type LineParts,
    type WorldClockInput,
} from '@/widgets/families/datetime/DateTimeWorldClockCollectionWidget/worldClockPlan';
import { NARROW_ALARM_WIDTHS } from '@/testing/alarmTextWidths';
import { CALENDAR_TEXT_WIDTHS } from '@/testing/calendarTextWidths';
import { NARROW_RING_WIDTHS } from '@/testing/dayRingTextWidths';
import { NARROW_TEXT_WIDTHS } from '@/testing/dayViewTextWidths';
import { NARROW_POINTS_WIDTHS } from '@/testing/pointsTextWidths';
import { NARROW_WORLD_CLOCK_WIDTHS } from '@/testing/worldClockTextWidths';
import { cappedStage, type MeasuredBox } from '@/widgets/families/shared/stageRule';
import { readCalendarData } from '@/widgets/families/datetime/DateTimeCalendarCollectionWidget/calendarFields';
import { readDayRingData } from '@/widgets/families/datetime/DateTimeDayRingCollectionWidget/dayRingFields';
import { readDayViewData } from '@/widgets/families/datetime/DateTimeDayViewCollectionWidget/dayViewFields';
import { hasMiniDialog, leftOutByReason, type LeavingOut, type LeftOutParts } from './leftOutReasons';
import type { ListLeftOut } from './listLeftOut';
import { listPlan, type PlannedList } from './listPlan';
import { readWorldClockData } from '@/widgets/families/datetime/DateTimeWorldClockCollectionWidget/worldClockFields';

/** A row: the box, the Ansicht, the settings and whether a Stellwert can be written. */
interface Row<Input> {
    readonly box: MeasuredBox;
    readonly ansicht?: 'voll' | 'einfach';
    readonly input: Input;
    readonly writable?: boolean;
    /** The tile's own box; by default the box half the standard Inhaltsabstand (12 px) larger. */
    readonly tile?: MeasuredBox;
}

/** What a row leaves out by its reasons, as one reads it, and whether there is a dialog. */
function said<Input, Parts extends LeftOutParts<Parts>>(type: LeavingOut<Input, Parts>, row: Row<Input>): string {
    const { box, ansicht = 'voll', input, writable = false } = row;
    const stage = cappedStage(type.stage(box, input), ansicht);
    const drawnIn = stage === 'mini' ? (row.tile ?? { width: box.width + 12, height: box.height + 12 }) : box;
    const reasons = leftOutByReason(type, stage, drawnIn, input);
    const read = (gone: Parts): string =>
        Object.entries<boolean | number>(gone)
            .filter(([, part]) => part)
            .map(([part, count]) => (count === true ? part : `${count} ${part}`))
            .join(' ');
    return [
        stage,
        ...(['ansicht', 'muster', 'groesse'] as const).flatMap(reason =>
            read(reasons[reason]) ? [`${reason}: ${read(reasons[reason])}`] : [],
        ),
        hasMiniDialog(type, stage, drawnIn, input, writable) ? 'dialog' : 'no dialog',
    ].join(' | ');
}

const OPERATED = { named: true, switched: true, keyed: true, stepped: true, period: false };
const alarm = (content = OPERATED): AlarmInput => ({ content, textWidths: NARROW_ALARM_WIDTHS });
const SHOWN_ONLY = { ...OPERATED, switched: false, keyed: false, stepped: false };

const calendar = (data: Record<string, unknown> = {}): CalendarInput => ({
    data: readCalendarData({ kalenderwocheZeigen: true, ...data }),
    lang: 'de',
    listChosen: true,
    textWidths: CALENDAR_TEXT_WIDTHS,
});

const period = (operated = true): PeriodInput => ({ content: { named: true, switched: operated, pills: true } });

const DAY_VIEW: DayViewInput = {
    data: readDayViewData({}),
    lang: 'de',
    hasPlace: true,
    hasAppointments: true,
    hasHoliday: true,
    textWidths: NARROW_TEXT_WIDTHS,
};
const longPattern: DayViewInput = {
    ...DAY_VIEW,
    data: readDayViewData({ datumsformat: 'muster' }),
    textWidths: { ...NARROW_TEXT_WIDTHS, date: 22 },
};

const DAY_RING: DayRingInput = {
    data: readDayRingData({}),
    lang: 'de',
    hasPlace: true,
    hasAppointments: true,
    textWidths: NARROW_RING_WIDTHS,
    placeHolds: true,
};
const WITH_SECONDS: DayRingInput = { ...DAY_RING, data: readDayRingData({ sekundenZeigen: true }) };
const ringPattern: DayRingInput = {
    ...DAY_RING,
    data: readDayRingData({ datumsformat: 'muster' }),
    textWidths: { ...NARROW_RING_WIDTHS, date: 30, dateShort: 30 },
};

const ALL_PARTS = { symbol: true, subline: true, progress: true, capsule: true };
const points = (input: Partial<PointsInput> = {}): PlannedList<PointParts> =>
    pointsList({ count: 5, widths: NARROW_POINTS_WIDTHS, parts: ALL_PARTS, ...input });

const worldClock = (data: Record<string, unknown> = {}): PlannedList<LineParts> => {
    const input: WorldClockInput = {
        data: readWorldClockData({ ortAnzahl: 4, ...data }),
        lang: 'de',
        textWidths: NARROW_WORLD_CLOCK_WIDTHS,
    };
    return plannedListOf(input);
};

/** A row by its name and what it says. */
const table = <Input, Parts extends LeftOutParts<Parts>>(
    type: LeavingOut<Input, Parts>,
    named: Readonly<Record<string, Row<Input>>>,
): Record<string, string> => Object.fromEntries(Object.entries(named).map(([name, row]) => [name, said(type, row)]));

describe('every type of the family says what it leaves out, why, and whether its Mini-Dialog exists', () => {
    it('the Wecker: the controls count while a Stellwert can be written, the tile always lacks the Nächste-Zeile', () => {
        expect(
            table(ALARM_LEFT_OUT, {
                voll: { box: { width: 380, height: 320 }, input: alarm(), writable: true },
                einfach: { box: { width: 190, height: 400 }, input: alarm(), writable: true },
                shownOnly: { box: { width: 134, height: 65 }, input: alarm(SHOWN_ONLY) },
                ansicht: { box: { width: 380, height: 320 }, ansicht: 'einfach', input: alarm(), writable: true },
                tile: { box: { width: 176, height: 30 }, input: alarm(), writable: true },
            }),
        ).toEqual({
            voll: 'voll | no dialog',
            einfach: 'einfach | groesse: switched stepped keyed | dialog',
            shownOnly: 'einfach | groesse: days next | dialog',
            ansicht: 'einfach | ansicht: switched stepped keyed | dialog',
            // Einfach in the tile's own box would show the Bezeichnung and the short text: still the size.
            tile: 'mini | groesse: switched stepped keyed name days next | dialog',
        });
    });

    it('the Kalender: rows and the KW column count, the tile leaves out the sheet', () => {
        expect(
            table(CALENDAR_LEFT_OUT, {
                voll: { box: { width: 480, height: 640 }, input: calendar() },
                lower: { box: { width: 300, height: 330 }, input: calendar() },
                narrow: { box: { width: 264, height: 640 }, input: calendar() },
                ansicht: { box: { width: 480, height: 640 }, ansicht: 'einfach', input: calendar() },
                ansichtOneRow: {
                    box: { width: 480, height: 640 },
                    ansicht: 'einfach',
                    input: calendar({ termineAnzahl: 1 }),
                },
                tile: { box: { width: 120, height: 120 }, input: calendar() },
            }),
        ).toEqual({
            voll: 'voll | no dialog',
            lower: 'voll | groesse: 1 rows | dialog',
            narrow: 'einfach | groesse: weekNumbers 2 rows | dialog',
            ansicht: 'einfach | ansicht: 2 rows | dialog',
            ansichtOneRow: 'einfach | no dialog',
            tile: 'mini | groesse: sheet weekNumbers 3 rows | dialog',
        });
    });

    it('the Zeitraum: switch and fields count only while a Stellwert can be written', () => {
        expect(
            table(PERIOD_LEFT_OUT, {
                voll: { box: { width: 600, height: 500 }, input: period(), writable: true },
                ansicht: { box: { width: 600, height: 500 }, ansicht: 'einfach', input: period(), writable: true },
                ansichtShown: { box: { width: 600, height: 500 }, ansicht: 'einfach', input: period(false) },
                tile: { box: { width: 100, height: 60 }, input: period(false) },
            }),
        ).toEqual({
            voll: 'voll | no dialog',
            ansicht: 'einfach | ansicht: switch fields | dialog',
            ansichtShown: 'einfach | ansicht: fields | no dialog',
            tile: 'mini | groesse: fields second | dialog',
        });
    });

    it('the Tagesblick: the moon never counts, a long pattern costs the date', () => {
        expect(
            table(DAY_VIEW_LEFT_OUT, {
                all: { box: { width: 272, height: 294 }, input: DAY_VIEW },
                lower: { box: { width: 272, height: 293 }, input: DAY_VIEW },
                ansicht: { box: { width: 1200, height: 900 }, ansicht: 'einfach', input: DAY_VIEW },
                pattern: { box: { width: 272, height: 600 }, input: longPattern },
                tile: { box: { width: 100, height: 40 }, input: DAY_VIEW, tile: { width: 600, height: 600 } },
            }),
        ).toEqual({
            all: 'voll | no dialog',
            // The open symbol takes the place of the moon.
            lower: 'voll | groesse: moon holiday | dialog',
            ansicht: 'einfach | ansicht: week moon 2 appointments holiday | dialog',
            pattern: 'voll | muster: date week moon | dialog',
            tile: 'mini | groesse: week moon drawing times 3 appointments holiday | dialog',
        });
        // Only the moon left out: no dialog.
        expect(hasMiniDialog(DAY_VIEW_LEFT_OUT, 'voll', { width: 272, height: 294 }, DAY_VIEW, true)).toBe(false);
    });

    it('the Tagesring: its Zählliste counts, a long own pattern may cost the stage', () => {
        expect(
            table(DAY_RING_LEFT_OUT, {
                all: { box: { width: 286, height: 286 }, input: WITH_SECONDS },
                small: { box: { width: 181, height: 181 }, input: DAY_RING },
                ansicht: { box: { width: 900, height: 1200 }, ansicht: 'einfach', input: DAY_RING },
                pattern: { box: { width: 360, height: 520 }, input: ringPattern },
                tile: { box: { width: 60, height: 60 }, input: DAY_RING },
            }),
        ).toEqual({
            all: 'voll | no dialog',
            small: 'einfach | groesse: 3 legend sun | dialog',
            ansicht: 'einfach | ansicht: 2 legend | dialog',
            pattern: 'mini | muster: 3 legend sun date | dialog',
            tile: 'mini | groesse: 3 legend arcs sun date | dialog',
        });
    });

    it('the Zeitpunkte: places and the parts that count, the Ansicht their own Kernzeilen', () => {
        expect(
            table(POINTS_LEFT_OUT, {
                voll: { box: { width: 800, height: 900 }, input: points() },
                ansicht: { box: { width: 800, height: 900 }, ansicht: 'einfach', input: points({ coreOnly: true }) },
                small: { box: { width: 300, height: 120 }, input: points() },
                tile: { box: { width: 60, height: 30 }, input: points() },
            }),
        ).toEqual({
            voll: 'voll | no dialog',
            ansicht: 'einfach | ansicht: subline progress | dialog',
            small: 'einfach | groesse: 2 places subline progress | dialog',
            tile: 'mini | groesse: 4 places name subline progress | dialog',
        });
    });

    it('the Weltzeit: places, Unterzeile and Tagesleiste', () => {
        expect(
            table(WORLD_CLOCK_LEFT_OUT, {
                voll: { box: { width: 800, height: 900 }, input: worldClock() },
                ansicht: {
                    box: { width: 800, height: 900 },
                    ansicht: 'einfach',
                    input: worldClock({ ansicht: 'einfach' }),
                },
                small: { box: { width: 300, height: 120 }, input: worldClock() },
                tile: { box: { width: 60, height: 30 }, input: worldClock() },
            }),
        ).toEqual({
            voll: 'voll | no dialog',
            ansicht: 'einfach | ansicht: subline strip | dialog',
            small: 'einfach | groesse: subline strip | dialog',
            tile: 'mini | groesse: 3 places subline strip | dialog',
        });
    });

    it('the tile of a list shows its open symbol only where the family says the Mini-Dialog exists', () => {
        /** The tiles with an open symbol and no Mini-Dialog, and how many tiles show the symbol at all. */
        const disagreeing = <Parts>(
            type: LeavingOut<PlannedList<Parts>, ListLeftOut<Parts>>,
            list: PlannedList<Parts>,
        ): { readonly found: string[]; readonly open: number } => {
            const found: string[] = [];
            let open = 0;
            for (let width = 40; width < 900; width += 37) {
                for (let height = 20; height < 900; height += 41) {
                    const box = { width, height };
                    if (!listPlan('mini', box, list).open) {
                        continue;
                    }
                    open += 1;
                    if (!hasMiniDialog(type, 'mini', box, list, false)) {
                        found.push(`${width}×${height}`);
                    }
                }
            }
            return { found, open };
        };

        const pointsTiles = disagreeing(POINTS_LEFT_OUT, points());
        const worldClockTiles = disagreeing(WORLD_CLOCK_LEFT_OUT, worldClock());

        expect(pointsTiles.found).toEqual([]);
        expect(pointsTiles.open).toBeGreaterThan(0);
        expect(worldClockTiles.found).toEqual([]);
        expect(worldClockTiles.open).toBeGreaterThan(0);
    });
});
