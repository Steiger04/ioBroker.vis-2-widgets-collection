/**
 * The Terminbögen of the 24-hour ring and its Ringlegende, rendered from raw data with the Nachgebildete
 * Terminquelle.
 *
 * @module DateTimeDayRingCollectionWidget/ringAppointments.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { APPOINTMENTS_ID, HOLIDAY_FIELDS, HOLIDAY_IDS, icalTable } from '../lib/testing/calendarSource';
import { mountDayRing } from '../lib/testing/dayRingScene';
import type { DateTimeScene } from '../lib/testing/dateTimeScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { drawnArcOf, type DrawnArc } from '../lib/testing/drawnArc';
import { panelNote } from '../lib/testing/panelNote';
import { reportedStates } from '../lib/testing/reportedStates';
import DateTimeDayRingCollectionWidget from './DateTimeDayRingCollectionWidget';

beforeEach(() => setDeviceClock());

const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const CHOSEN = { termine: APPOINTMENTS_ID };
const TABLE = icalTable({ today: '2026-09-04', zone: 'Europe/Berlin' });

/** What the host holds of the list. */
const reported = (val: unknown, ts?: number): DateTimeScene['values'] => reportedStates({ [APPOINTMENTS_ID]: val }, ts);

/** The arcs as they are drawn. */
const arcsOf = (container: HTMLElement): DrawnArc[] =>
    [...container.querySelectorAll('[data-datetime-arc]')].map(drawnArcOf);

/** The lines of the legend one sees; nothing without a legend. */
function legendOf(container: HTMLElement): string[] | undefined {
    const legend = container.querySelector('[data-datetime-legend]');
    return legend
        ? Array.from(legend.children, ({ textContent }) => textContent.replace(/\s+/g, ' ').trim())
        : undefined;
}

describe('the Terminbögen and the Ringlegende', () => {
    it('show what runs or is still to come today, what begins first, then what runs', async () => {
        const { container } = await mountDayRing({ data: CHOSEN, values: reported(TABLE) });

        expect(legendOf(container)).toEqual([
            '14:30 Zahnarzt',
            '18:00 Paket abholen',
            'datetime_bis(17:00) Homeoffice',
        ]);
        expect(arcsOf(container)).toEqual([
            // 14:30 to 15:30.
            { dot: 37.5, line: { from: 37.5, to: 52.5 } },
            // 18:00, without an end: the dot alone.
            { dot: 90 },
            // 8:00 to 17:00, over noon at the top.
            { dot: 300, line: { from: 300, to: 75 } },
        ]);
    });
});

describe('how many Terminbögen the ring shows', () => {
    it.each([
        [1, 1],
        [2, 2],
        [99, 3],
    ])('is `termineAnzahl` (%s), for the arcs and the legend alike', async (termineAnzahl, count) => {
        const { container } = await mountDayRing({
            data: { ...CHOSEN, termineAnzahl },
            values: reported(TABLE),
            box: { width: 480, height: 800 },
        });

        expect(arcsOf(container)).toHaveLength(count);
        expect(legendOf(container)).toHaveLength(count);
    });

    it('is `termineAnzahl` also without the legend', async () => {
        const { container } = await mountDayRing({
            data: { ...CHOSEN, termineAnzahl: 2, legendeZeigen: false },
            values: reported(TABLE),
        });

        expect(legendOf(container)).toBeUndefined();
        expect(arcsOf(container).map(({ dot }) => dot)).toEqual([37.5, 90]);
    });

    it('stays at `termineAnzahl` when the legend has room for fewer lines', async () => {
        const { container } = await mountDayRing({
            data: { ...CHOSEN, inhaltsabstand: 0 },
            values: reported(TABLE),
            box: { width: 480, height: 400 },
        });

        const legend = legendOf(container) ?? [];
        expect(legend.length).toBeGreaterThan(0);
        expect(legend.length).toBeLessThan(3);
        // From the back: what is left are the first lines.
        expect(legend).toEqual(['14:30 Zahnarzt', '18:00 Paket abholen'].slice(0, legend.length));
        expect(arcsOf(container)).toHaveLength(3);
    });
});

describe('a Terminbogen', () => {
    it('goes on the change of the minute its appointment ends, one without an end a minute after it began', async () => {
        const { container } = await mountDayRing({ data: CHOSEN, values: reported(TABLE) });
        const dots = (): number[] => arcsOf(container).map(({ dot }) => dot);

        // 15:29: the Zahnarzt still runs.
        pass(84 * MINUTE);
        expect(dots()).toEqual([90, 37.5, 300]);
        expect(legendOf(container)).toContain('datetime_bis(15:30) Zahnarzt');
        pass(MINUTE);
        expect(dots()).toEqual([90, 300]);
        expect(legendOf(container)?.join()).not.toContain('Zahnarzt');

        // 18:00: the Paket, which has no end, for one minute, still at its time.
        pass(150 * MINUTE);
        expect(dots()).toEqual([90]);
        expect(legendOf(container)).toEqual(['18:00 Paket abholen']);
        pass(MINUTE);
        expect(dots()).toEqual([]);
        // More than a minute of fake time drawn by the second.
    }, 20_000);
});

/** How far each zone of the four runs is ahead of UTC on the Prüftag. */
const OFFSETS = {
    'Europe/Berlin': '+02:00',
    UTC: '+00:00',
    'Pacific/Auckland': '+12:00',
    'Pacific/Honolulu': '-10:00',
} as const;

describe.each(Object.entries(OFFSETS))('in the run %s', (zone, offset) => {
    /** A time of a day around the Prüftag on the clock of the zone. */
    const local = (day: number, time: string): string => `2026-09-0${4 + day}T${time}:00${offset}`;
    const LIST = JSON.stringify([
        { event: 'Nachtschicht', _date: local(-1, '22:00'), _end: local(0, '09:00') },
        { event: 'Meeting', _date: local(0, '10:00'), _end: local(0, '11:00') },
        { event: 'Telefonat', _date: local(0, '10:30'), _end: local(0, '11:30') },
        { event: 'Ohne Ende', _date: local(0, '12:00') },
        { event: 'Spätdienst', _date: local(0, '23:00'), _end: local(1, '01:00') },
        { event: 'Ganztag', _date: '2026-09-04', _end: '2026-09-05', _allDay: true },
        { event: 'Morgen', _date: local(1, '09:00'), _end: local(1, '10:00') },
    ]);

    beforeEach(() => setDeviceClock(Date.parse(local(0, '08:00')), zone));

    it('stands from midnight since yesterday, is cut off at midnight, overlaps, and is a dot without an end', async () => {
        const { container } = await mountDayRing({
            data: { ...CHOSEN, termineAnzahl: 10 },
            values: reported(LIST, Date.parse(local(0, '08:00'))),
            box: { width: 480, height: 900 },
        });

        expect(legendOf(container)).toEqual([
            '10:00 Meeting',
            '10:30 Telefonat',
            '12:00 Ohne Ende',
            '23:00 Spätdienst',
            'datetime_bis(09:00) Nachtschicht',
        ]);
        expect(arcsOf(container)).toEqual([
            // 10:00 to 11:00 and 10:30 to 11:30, one over the other.
            { dot: 330, line: { from: 330, to: 345 } },
            { dot: 337.5, line: { from: 337.5, to: 352.5 } },
            { dot: 0 },
            // 23:00 to midnight, cut off there.
            { dot: 165, line: { from: 165, to: 180 } },
            // Since yesterday: from midnight to 9:00.
            { dot: 180, line: { from: 180, to: 315 } },
        ]);
    });
});

describe('what never stands at the ring', () => {
    it('is what lasts all day, what comes tomorrow, and the Feiertag', async () => {
        const { container } = await mountDayRing({
            data: { ...CHOSEN, ...HOLIDAY_FIELDS, termineAnzahl: 10 },
            values: {
                ...reported(TABLE),
                ...reportedStates({
                    [HOLIDAY_IDS.name]: 'Tag der Einheit',
                    [HOLIDAY_IDS.date]: '03.10.2026',
                    [HOLIDAY_IDS.today]: 'Heutiger Feiertag',
                }),
            },
            box: { width: 480, height: 900 },
        });

        expect(legendOf(container)).toEqual([
            '14:30 Zahnarzt',
            '18:00 Paket abholen',
            'datetime_bis(17:00) Homeoffice',
        ]);
        expect(arcsOf(container)).toHaveLength(3);
    });

    it('is anything while no list is chosen', async () => {
        const { container } = await mountDayRing({ values: reported(TABLE) });

        expect(legendOf(container)).toBeUndefined();
        expect(arcsOf(container)).toEqual([]);
    });
});

describe('a Terminquelle that shows nothing', () => {
    const OVER = JSON.stringify([
        { event: 'a', _date: '2026-09-04T08:00:00.000Z', _end: '2026-09-04T09:00:00.000Z' },
        { event: 'b', _date: '2026-09-04', _allDay: true },
        { event: 'c', _date: '2026-09-05T08:00:00.000Z' },
    ]);
    const YESTERDAY = PRUEFMOMENT - 25 * HOUR;

    it.each<[string, DateTimeScene['values'], string[], string[]]>([
        ['is empty', reported('[]'), ['datetime_nichts_geplant'], ['datetime_nichts_geplant']],
        ['holds nothing for today', reported(OVER), ['datetime_nichts_geplant'], ['datetime_nichts_geplant']],
        [
            'is empty and 25 hours old',
            reported('[]', YESTERDAY),
            ['datetime_termine_unbekannt'],
            ['datetime_termine_unbekannt'],
        ],
        [
            'holds nothing for today and is 25 hours old',
            reported(OVER, YESTERDAY),
            ['datetime_termine_unbekannt'],
            ['datetime_termine_unbekannt'],
        ],
        ['does not exist', {}, [], ['datetime_termine_unbekannt']],
        ['has no value', reported(null), [], ['datetime_termine_unbekannt']],
        ['is none', reported('{"a":'), [], ['datetime_termine_unbekannt']],
        ['has no entry one can read', reported('[{"event":"a"}]'), [], ['datetime_termine_unbekannt']],
    ])('because it %s says so in its first line, the lane empty', async (_case, values, first, later) => {
        const { container } = await mountDayRing({ data: CHOSEN, values });

        expect([legendOf(container), arcsOf(container)]).toEqual([first, []]);
        pass(5000);
        expect([legendOf(container), arcsOf(container)]).toEqual([later, []]);
    });

    it('leaves the lane empty without a legend, without a sign', async () => {
        for (const values of [reported('[]'), reported('[]', YESTERDAY), reported(null)]) {
            const { container } = await mountDayRing({ data: { ...CHOSEN, legendeZeigen: false }, values });
            pass(5000);

            expect(legendOf(container)).toBeUndefined();
            expect(container.querySelector('[data-datetime-arc]')).toBeNull();
        }
    });

    it('comes from a binding that delivers nothing: empty while it loads, then unknown', async () => {
        const { container } = await mountDayRing({ data: { termine: '' }, stored: { termine: '{calendar.id}' } });
        expect([legendOf(container), arcsOf(container)]).toEqual([[], []]);

        pass(5000);
        expect([legendOf(container), arcsOf(container)]).toEqual([['datetime_termine_unbekannt'], []]);
    });
});

describe('the room of the Terminbögen and the legend', () => {
    /** The size of the ring and of the legend. */
    const roomOf = (container: HTMLElement): string[] =>
        ['[data-datetime-ring]', '[data-datetime-legend]'].map(part => {
            const { width, height } = getComputedStyle(container.querySelector(part) as HTMLElement);
            return `${width} × ${height}`;
        });

    it('is that of `termineAnzahl`, whatever the day holds, also while the list loads or is unknown', async () => {
        const rooms: string[][] = [];
        for (const values of [reported(TABLE), reported('[]'), {}, reported(null)]) {
            const { container } = await mountDayRing({ data: CHOSEN, values });
            rooms.push(roomOf(container));
            pass(5000);
            rooms.push(roomOf(container));
        }

        expect(new Set(rooms.map(room => room.join()))).toHaveLength(1);
    });
});

describe('the note on the Terminquelle in the panel', () => {
    it('says what is wrong with the list as in the Tagesblick, and nothing while the clock face is shown', async () => {
        const note = panelNote(DateTimeDayRingCollectionWidget, 'termine');
        const { update } = await mountDayRing({ data: CHOSEN, values: reported('{"a":'), editMode: true });
        await act(async () => void (await vi.advanceTimersByTimeAsync(5000)));
        expect(note()).toBe('datetime_ausfall_termine_keine_liste');

        await update({ data: { ...CHOSEN, darstellung: 'zifferblatt' } });
        expect(note()).toBeUndefined();
    });
});
