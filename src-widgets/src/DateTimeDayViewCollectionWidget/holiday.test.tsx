/**
 * The next holiday in the Tagesblick, rendered from raw data.
 *
 * @module DateTimeDayViewCollectionWidget/holiday.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { APPOINTMENTS_ID, HOLIDAY_IDS, holidayValues, icalTable } from '../lib/testing/calendarSource';
import { mountDayView } from '../lib/testing/dayViewScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';

beforeEach(() => setDeviceClock());

const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));
const DAY = 86_400_000;

const HOLIDAY = {
    feiertagName: HOLIDAY_IDS.name,
    feiertagDatum: HOLIDAY_IDS.date,
    feiertagHeute: HOLIDAY_IDS.today,
};
const APPOINTMENTS = { termine: APPOINTMENTS_ID };

/** What the host holds of the holidays. */
const holiday = (
    changed: Partial<Record<keyof typeof HOLIDAY_IDS, unknown>> = {},
    ts = PRUEFMOMENT,
): Record<string, unknown> => {
    const values = { ...holidayValues('2026-09-04'), ...changed };
    return Object.fromEntries(
        Object.entries(HOLIDAY_IDS).flatMap(([key, id]) => [
            [`${id}.val`, values[key as keyof typeof values]],
            [`${id}.ts`, ts],
        ]),
    );
};

/** What the host holds of the appointments. */
const appointments = (val = icalTable({ today: '2026-09-04', zone: 'Europe/Berlin' })): Record<string, unknown> => ({
    [`${APPOINTMENTS_ID}.val`]: val,
    [`${APPOINTMENTS_ID}.ts`]: PRUEFMOMENT,
});

/** The lines one sees; nothing without a list. */
function linesOf(container: HTMLElement): string[] | undefined {
    const list = container.querySelector('[data-datetime-appointments]');
    return list ? Array.from(list.children, ({ textContent }) => textContent.replace(/\s/g, ' ')) : undefined;
}

describe('the holiday in the Tagesblick', () => {
    it('is the last line, after the appointments', async () => {
        const { container } = await mountDayView({
            data: { ...APPOINTMENTS, ...HOLIDAY },
            values: { ...appointments(), ...holiday() },
            box: { width: 480, height: 800 },
        });

        expect(linesOf(container)).toEqual([
            '14:30 Zahnarzt',
            '18:00 Paket abholen',
            'datetime_bis(17:00) Homeoffice',
            'Sa., 3. Okt. Tag der Deutschen Einheit',
        ]);
    });

    it('moves up as the appointments get fewer, and stands alone where nothing else is on', async () => {
        const one = JSON.stringify([{ event: 'a', _date: '2026-09-06' }]);
        const { container, update } = await mountDayView({
            data: { ...APPOINTMENTS, ...HOLIDAY },
            values: { ...appointments(one), ...holiday() },
        });
        expect(linesOf(container)).toEqual(['So a', 'Sa., 3. Okt. Tag der Deutschen Einheit']);

        await update({ values: { ...appointments('[]'), ...holiday() } });
        expect(linesOf(container)).toEqual(['Sa., 3. Okt. Tag der Deutschen Einheit']);

        await update({ values: { ...appointments('{'), ...holiday() } });
        pass(5000);
        expect(linesOf(container)).toEqual(['datetime_termine_unbekannt', 'Sa., 3. Okt. Tag der Deutschen Einheit']);
    });

    it('waits for the appointments instead of moving when they arrive', async () => {
        const data = { ...APPOINTMENTS, ...HOLIDAY };
        const { container, update } = await mountDayView({ data, values: holiday() });
        expect(linesOf(container)).toEqual([]);

        await update({ values: { ...appointments(), ...holiday() } });
        expect(linesOf(container)?.at(-1)).toBe('Sa., 3. Okt. Tag der Deutschen Einheit');

        await update({ values: holiday() });
        pass(5000);
        expect(linesOf(container)).toEqual(['datetime_termine_unbekannt', 'Sa., 3. Okt. Tag der Deutschen Einheit']);
    });

    it('is today with the name of today, though the next one is known already', async () => {
        const { container } = await mountDayView({ data: HOLIDAY, values: holiday({ today: 'Oma-Tag' }) });

        expect(linesOf(container)).toEqual(['heute Oma-Tag']);
    });

    it('does not take the name of today from the day before', async () => {
        const yesterday = holiday({ today: 'Oma-Tag' }, PRUEFMOMENT - DAY);
        const { container, update } = await mountDayView({ data: HOLIDAY, values: yesterday });
        expect(linesOf(container)).toEqual(['Sa., 3. Okt. Tag der Deutschen Einheit']);

        // Written at 23:59 and at midnight of the widget's zone.
        const midnight = Date.parse('2026-09-03T22:00:00Z');
        await update({ values: holiday({ today: 'Oma-Tag' }, midnight - 60_000) });
        expect(linesOf(container)).toEqual(['Sa., 3. Okt. Tag der Deutschen Einheit']);
        await update({ values: holiday({ today: 'Oma-Tag' }, midnight) });
        expect(linesOf(container)).toEqual(['heute Oma-Tag']);
    });

    it('is over at midnight', async () => {
        const { container } = await mountDayView({ data: HOLIDAY, values: holiday({ today: 'Oma-Tag' }) });
        act(() => void vi.setSystemTime(Date.parse('2026-09-04T22:00:00Z')));
        pass(1000);

        expect(linesOf(container)).toEqual(['Sa., 3. Okt. Tag der Deutschen Einheit']);
    });

    it.each([
        [{ feiertagName: HOLIDAY_IDS.name }, undefined],
        [{ feiertagHeute: HOLIDAY_IDS.today }, 'heute Oma-Tag'],
        [{ feiertagName: HOLIDAY_IDS.name, feiertagDatum: HOLIDAY_IDS.date }, 'Sa., 3. Okt. Tag der Deutschen Einheit'],
    ])('needs no more than what is set (%o)', async (data, line) => {
        const { container } = await mountDayView({ data, values: holiday({ today: 'Oma-Tag' }) });

        expect(linesOf(container)).toEqual(line ? [line] : []);
    });

    it('is not there with a date alone', async () => {
        const { container } = await mountDayView({ data: { feiertagDatum: HOLIDAY_IDS.date }, values: holiday() });

        expect(linesOf(container)).toBeUndefined();
    });
});

describe('a holiday that is not to be shown', () => {
    const box = { width: 480, height: 320 };
    const sizeOf = (container: HTMLElement): string =>
        getComputedStyle(container.querySelector('[data-datetime-digit]')?.parentElement as HTMLElement).fontSize;

    it.each<[string, Record<string, unknown>]>([
        ['has no readable date', holiday({ date: 'soon' })],
        ['is over', holiday({ date: '03.09.2026' })],
        ['has no name', holiday({ name: '' })],
        // What feiertage writes in some languages.
        ['has none in the language of the system', holiday({ name: 'undefined', today: 'undefined' })],
        ['does not exist', {}],
    ])('because it %s leaves its line empty, and the time stays as large as it is', async (_case, values) => {
        const { container, update } = await mountDayView({ data: HOLIDAY, values: holiday(), box });
        const size = sizeOf(container);

        await update({ values });
        expect([linesOf(container), sizeOf(container)]).toEqual([[], size]);
        pass(5000);
        expect([linesOf(container), sizeOf(container)]).toEqual([[], size]);
    });

    it('lets an empty list say so, once it is known', async () => {
        const data = { ...APPOINTMENTS, ...HOLIDAY };
        const { container, update } = await mountDayView({ data, values: appointments('[]') });
        expect(linesOf(container)).toEqual([]);

        await update({ values: { ...appointments('[]'), ...holiday({ date: '' }) } });
        expect(linesOf(container)).toEqual(['datetime_nichts_geplant']);
    });
});

describe('the room of the holiday', () => {
    it('is the first the list gives up, and the one line where there are no appointments', async () => {
        const lines = async (height: number, data: Record<string, unknown>): Promise<string[] | undefined> => {
            const { container } = await mountDayView({
                data: { ...data, inhaltsabstand: 0 },
                values: { ...appointments(), ...holiday() },
                box: { width: 360, height },
            });
            return linesOf(container)?.map(line => line.split(' ').at(-1) as string);
        };
        const both = { ...APPOINTMENTS, ...HOLIDAY };

        expect(await lines(300, both)).toEqual(['Zahnarzt', 'abholen', 'Homeoffice', 'Einheit']);
        expect(await lines(280, both)).toEqual(['Zahnarzt', 'abholen', 'Homeoffice']);
        expect(await lines(230, both)).toEqual(['Zahnarzt']);
        expect(await lines(230, HOLIDAY)).toEqual(['Einheit']);
        expect(await lines(100, HOLIDAY)).toBeUndefined();
    });
});
