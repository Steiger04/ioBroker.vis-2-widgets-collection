/**
 * The sizes of the Tagesblick, rendered from raw data: they hang on its box, its settings and its font, never on
 * the day (ADR-0122).
 *
 * @module DateTimeDayViewCollectionWidget/arrangement.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { APPOINTMENTS_ID, HOLIDAY_IDS, holidayValues, icalTable } from '../lib/testing/calendarSource';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { mountDayView, type DayViewScene } from '../lib/testing/dayViewScene';

beforeEach(() => setDeviceClock());

const DATA = {
    termine: APPOINTMENTS_ID,
    feiertagName: HOLIDAY_IDS.name,
    feiertagDatum: HOLIDAY_IDS.date,
    feiertagHeute: HOLIDAY_IDS.today,
};

const reported = (id: string, val: unknown, ts = PRUEFMOMENT): Record<string, unknown> => ({
    [`${id}.val`]: val,
    [`${id}.ts`]: ts,
});
const calendar = (list: string, ts?: number): Record<string, unknown> => reported(APPOINTMENTS_ID, list, ts);
const TABLE = icalTable({ today: '2026-09-04', zone: 'Europe/Berlin' });
const holidays = Object.entries(holidayValues('2026-09-04')).reduce(
    (all, [key, val]) => ({ ...all, ...reported(HOLIDAY_IDS[key as keyof typeof HOLIDAY_IDS], val) }),
    {},
);

/** Every element that has a size of its own, with the size: the columns, the texts, the drawing, the list. */
function sizesOf(container: HTMLElement): string[] {
    const parts = ['clock', 'date', 'sun', 'curve', 'sky', 'appointments'].flatMap(name =>
        Array.from(container.querySelectorAll<HTMLElement>(`[data-datetime-${name}]`), part => ({ name, part })),
    );
    const digit = container.querySelector('[data-datetime-digit]')?.parentElement as HTMLElement;
    return [
        getComputedStyle(digit).fontSize,
        ...parts.map(({ name, part }) => {
            const column = part.parentElement?.parentElement as HTMLElement;
            return [name, getComputedStyle(part).height, getComputedStyle(column).width].join(' ');
        }),
    ];
}

const BOXES: [string, DayViewScene['box']][] = [
    ['Hoch', { width: 360, height: 480 }],
    ['Breit', { width: 620, height: 380 }],
    ['Quer', { width: 676, height: 86 }],
    ['Schmal', { width: 216, height: 576 }],
    ['Einfach', { width: 320, height: 200 }],
    ['Mini', { width: 120, height: 60 }],
];

describe.each(BOXES)('the sizes in %s', (_name, box) => {
    it.each<[string, DayViewScene]>([
        ['without an appointment', { values: { ...calendar('[]'), ...holidays } }],
        ['while the lists are awaited', { values: {} }],
        ['with an unreadable list', { values: { ...calendar('?'), ...holidays } }],
        ['with a list nobody writes any more', { values: { ...calendar('[]', PRUEFMOMENT - 1e9), ...holidays } }],
        ['with a Standort that cannot be used', { data: { ...DATA, standortBreite: '95', standortLaenge: '13' } }],
    ])('are the same %s', async (_case, scene) => {
        const { container, update } = await mountDayView({
            data: DATA,
            values: { ...calendar(TABLE), ...holidays },
            box,
        });
        const sizes = sizesOf(container);

        await update(scene);
        expect(sizesOf(container)).toEqual(sizes);
        act(() => void vi.advanceTimersByTime(5000));
        expect(sizesOf(container)).toEqual(sizes);
    });
});

describe('the Sonnendarstellung', () => {
    it.each([
        ['tageskurve', 'curve', 'sky'],
        ['himmelsband', 'sky', 'curve'],
    ])('%s stays what it is in every size', async (sonnendarstellung, own, other) => {
        let drawn = 0;
        for (const [width, height] of [...BOXES.map(([, box]) => [box!.width, box!.height]), [1256, 776], [320, 320]]) {
            const { container } = await mountDayView({ data: { ...DATA, sonnendarstellung }, box: { width, height } });
            drawn += container.querySelectorAll(`[data-datetime-${own}]`).length;
            expect(container.querySelector(`[data-datetime-${other}]`)).toBeNull();
        }
        expect(drawn).toBeGreaterThan(3);
    });
});
