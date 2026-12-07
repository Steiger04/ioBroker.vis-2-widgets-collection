/**
 * The Kontrast-Orakel of the Kalender and its Monatsblatt (spec „Monatsblatt“ → Markierungen, „Kalender“, „Theme und
 * Farbe“; ADR-0124, ADR-0135, ADR-0139): the sheet with Termine, Feiertage, KW, the past locked and a chosen day, and
 * a sheet with a band over the month's edge, a viewed and a locked day — in vis-2 without a Collection-Theme and under
 * every Vorlage, Glas among them ({@link module:lib/testing/drawnContrast}).
 *
 * @module DateTimeCalendarCollectionWidget/calendarContrast.test
 */
import { mountCalendar } from '../lib/testing/calendarScene';

import { beforeEach, describe, expect, it } from 'vitest';

import { HOLIDAY_CALENDAR, icalMonateTable, MONTHS_ID } from '../lib/testing/calendarSource';
import { THEMES } from '../lib/testing/contrastGrounds';
import type { DateTimeScene } from '../lib/testing/dateTimeScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { ORACLE_TIMEOUT, drawnContrastIn } from '../lib/testing/drawnContrast';
import { mountMonthSheet } from '../lib/testing/monthSheetScene';
import { reportedStates } from '../lib/testing/reportedStates';
import { SIMULATED_STELLWERT_IDS } from '../lib/testing/simulatedStellwerte';

const { datum: DATUM } = SIMULATED_STELLWERT_IDS.kalender;

/** The calendar day of an ISO date. */
const day = (iso: string): number => Date.parse(iso) / 86_400_000;

/** A Kalender with Termine, a Feiertagskalender, the KW column, the past locked and a chosen date. */
const CALENDAR: DateTimeScene = {
    data: {
        termine: MONTHS_ID,
        feiertagskalender: HOLIDAY_CALENDAR,
        kalenderwocheZeigen: true,
        vergangenheitSperren: true,
        datum: DATUM,
        datumObject: { _id: DATUM, type: 'string', write: true },
        datumForm: 'YYYY-MM-DD',
    },
    values: {
        ...reportedStates({ [MONTHS_ID]: icalMonateTable({ today: '2026-09-04', zone: 'Europe/Berlin' }) }),
        ...reportedStates({ [DATUM]: '2026-09-10' }, PRUEFMOMENT - 60_000),
    },
};

/** Days with Termine, the first of them locked. */
const MARKED = [day('2026-09-10'), day('2026-09-11'), day('2026-09-28')];

beforeEach(() => setDeviceClock());

describe('every part of the Kalender and its Monatsblatt holds its contrast', () => {
    it.each(THEMES)(
        'in %s',
        async (_name, user) => {
            const oracle = drawnContrastIn(user);

            await oracle.onTheCard('Kalender', mountCalendar(CALENDAR));
            await oracle.onTheCard(
                'Monatsblatt with a band, a viewed and a locked day',
                mountMonthSheet({
                    selection: { kind: 'range', from: day('2026-09-24'), to: day('2026-10-06') },
                    viewed: day('2026-09-15'),
                    dayInfo: shown =>
                        MARKED.includes(shown) ? { termin: true, locked: shown === MARKED[0] } : undefined,
                }),
            );

            expect(oracle.short()).toEqual([]);
        },
        ORACLE_TIMEOUT,
    );
});
