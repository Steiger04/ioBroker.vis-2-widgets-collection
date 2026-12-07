/**
 * The next appointments in the Tagesblick, rendered from raw data.
 *
 * @module DateTimeDayViewCollectionWidget/appointments.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { APPOINTMENTS_ID, icalTable } from '../lib/testing/calendarSource';
import { mountDayView, type DayViewScene } from '../lib/testing/dayViewScene';
import { reportedStates } from '../lib/testing/reportedStates';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';

beforeEach(() => setDeviceClock());

const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const CHOSEN = { termine: APPOINTMENTS_ID };
const TABLE = icalTable({ today: '2026-09-04', zone: 'Europe/Berlin' });

/** What the host holds of the list. */
const reported = (val: unknown, ts?: number): DayViewScene['values'] => reportedStates({ [APPOINTMENTS_ID]: val }, ts);

/** The lines one sees; nothing without a list. */
function linesOf(container: HTMLElement): string[] | undefined {
    const list = container.querySelector('[data-datetime-appointments]');
    return list ? Array.from(list.children, ({ textContent }) => textContent.replace(/\s/g, ' ')) : undefined;
}

const clockSize = (container: HTMLElement): string =>
    getComputedStyle(container.querySelector('[data-datetime-digit]')?.parentElement as HTMLElement).fontSize;

describe('the appointments in the Tagesblick', () => {
    it('are not read until the user chooses a list', async () => {
        const { container } = await mountDayView({ values: reported(TABLE) });

        expect(linesOf(container)).toBeUndefined();
    });

    it('are the next three of the chosen list', async () => {
        const { container } = await mountDayView({ data: CHOSEN, values: reported(TABLE) });

        expect(linesOf(container)).toEqual(['14:30 Zahnarzt', '18:00 Paket abholen', 'datetime_bis(17:00) Homeoffice']);
    });

    it.each([
        [1, 1],
        [5, 5],
        ['2', 2],
        [0, 1],
        [99, 10],
        ['', 3],
        ['many', 3],
        [undefined, 3],
    ])('are as many as chosen (%s)', async (termineAnzahl, count) => {
        const { container } = await mountDayView({
            data: { ...CHOSEN, termineAnzahl },
            values: reported(TABLE),
            box: { width: 480, height: 800 },
        });

        expect(linesOf(container)).toHaveLength(count);
    });

    it('go the minute they are over, and the time stays as large as it is', async () => {
        const { container } = await mountDayView({
            data: CHOSEN,
            values: reported(TABLE),
            box: { width: 480, height: 320 },
        });
        const size = clockSize(container);

        pass(25 * MINUTE);
        expect(linesOf(container)).toContain('datetime_bis(15:30) Zahnarzt');
        pass(HOUR - 1000);
        expect(linesOf(container)).toContain('datetime_bis(15:30) Zahnarzt');
        pass(1000);
        expect(linesOf(container)?.join()).not.toContain('Zahnarzt');
        expect(clockSize(container)).toBe(size);
    });

    it('stay Termine when they stand in a holiday calendar: the Tagesblick has no Feiertagskalender', async () => {
        const list = JSON.stringify([{ event: 'Kirchweih', _date: '2026-09-05', _calName: 'Feiertage' }]);
        const { container } = await mountDayView({ data: CHOSEN, values: reported(list) });

        expect(linesOf(container)).toEqual(['morgen Kirchweih']);
    });

    it('have a name even if the calendar gives them none', async () => {
        const list = JSON.stringify([{ event: '', _date: '2026-09-04' }]);
        const { container } = await mountDayView({ data: CHOSEN, values: reported(list) });

        expect(linesOf(container)).toEqual(['heute datetime_termin']);
    });

    it('stay empty in their room without a time', async () => {
        const { container } = await mountDayView({ data: { ...CHOSEN, zeitzone: 'nowhere' }, values: reported(TABLE) });
        pass(5000);

        expect(linesOf(container)).toEqual([]);
    });
});

describe('a list that shows nothing', () => {
    const OVER = JSON.stringify([{ event: 'a', _date: '2026-09-04T08:00:00.000Z', _end: '2026-09-04T09:00:00.000Z' }]);
    const YESTERDAY = PRUEFMOMENT - 25 * HOUR;

    it.each<[string, DayViewScene['values'], string[], string[]]>([
        ['is empty', reported('[]'), ['datetime_nichts_geplant'], ['datetime_nichts_geplant']],
        ['holds only what is over', reported(OVER), ['datetime_nichts_geplant'], ['datetime_nichts_geplant']],
        [
            'is empty and 25 hours old',
            reported('[]', YESTERDAY),
            ['datetime_termine_unbekannt'],
            ['datetime_termine_unbekannt'],
        ],
        ['does not exist', {}, [], ['datetime_termine_unbekannt']],
        ['has no value', reported(null), [], ['datetime_termine_unbekannt']],
        ['is none', reported('{"a":'), [], ['datetime_termine_unbekannt']],
        ['has no entry one can read', reported('[{"event":"a"}]'), [], ['datetime_termine_unbekannt']],
    ])('because it %s says so, and the time stays as large as it is', async (_case, values, first, later) => {
        const box = { width: 480, height: 320 };
        const { container, update } = await mountDayView({ data: CHOSEN, values: reported(TABLE), box });
        const size = clockSize(container);

        await update({ values });
        expect([linesOf(container), clockSize(container)]).toEqual([first, size]);

        pass(5000);
        expect([linesOf(container), clockSize(container)]).toEqual([later, size]);
    });

    it('is said to be unknown once nobody has written it for 24 hours', async () => {
        const { container } = await mountDayView({ data: CHOSEN, values: reported('[]') });
        pass(24 * HOUR - MINUTE);
        expect(linesOf(container)).toEqual(['datetime_nichts_geplant']);

        pass(MINUTE);
        expect(linesOf(container)).toEqual(['datetime_termine_unbekannt']);
        // A day of second beats takes about 2 s alone, more than 5 s under a loaded machine.
    }, 20_000);

    it('may be old as long as something is still to come, and partly unreadable', async () => {
        const list = JSON.stringify([{ event: 'a' }, null, { event: 'b', _date: '2026-09-06' }]);
        const { container } = await mountDayView({ data: CHOSEN, values: reported(list, YESTERDAY) });

        expect(linesOf(container)).toEqual(['So b']);
    });

    it('comes from a binding that delivers nothing', async () => {
        const { container } = await mountDayView({ data: { termine: '' }, stored: { termine: '{calendar.id}' } });
        expect(linesOf(container)).toEqual([]);

        pass(5000);
        expect(linesOf(container)).toEqual(['datetime_termine_unbekannt']);
    });
});

describe('the room of the appointments', () => {
    it('is that of their number, whatever the day holds, and free while none are chosen', async () => {
        const box = { width: 480, height: 320 };
        const sizeWith = async (data: Record<string, unknown>, values = reported('[]')): Promise<number> =>
            parseFloat(clockSize((await mountDayView({ data, values, box })).container));

        const three = await sizeWith(CHOSEN);
        expect(await sizeWith(CHOSEN, reported(TABLE))).toBe(three);
        expect(await sizeWith({ ...CHOSEN, termineAnzahl: 1 })).toBeGreaterThan(three);
        expect(await sizeWith({})).toBeGreaterThan(await sizeWith({ ...CHOSEN, termineAnzahl: 1 }));
    });

    it('shrinks by lines before anything else goes, down to one', async () => {
        const lines = async (height: number): Promise<(number | string | undefined)[]> => {
            const { container } = await mountDayView({
                data: { ...CHOSEN, inhaltsabstand: 0 },
                values: reported(TABLE),
                box: { width: 360, height },
            });
            const has = (part: string): string => (container.querySelector(`[data-datetime-${part}]`) ? part : '');
            return [linesOf(container)?.length, has('curve'), has('sun'), has('date')];
        };

        expect(await lines(275)).toEqual([3, 'curve', 'sun', 'date']);
        expect(await lines(255)).toEqual([2, 'curve', 'sun', 'date']);
        expect(await lines(230)).toEqual([1, 'curve', 'sun', 'date']);
        expect(await lines(200)).toEqual([1, 'curve', 'sun', 'date']);
        expect(await lines(160)).toEqual([1, '', 'sun', 'date']);
        expect(await lines(135)).toEqual([1, '', '', 'date']);
        expect(await lines(100)).toEqual([undefined, '', '', 'date']);
        expect(await lines(28)).toEqual([undefined, '', '', '']);
    });
});
