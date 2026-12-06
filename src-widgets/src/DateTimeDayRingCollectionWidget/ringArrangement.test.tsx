/**
 * How the Tagesring arranges itself in its box and how large it draws, rendered from raw data: it hangs on its box,
 * its settings and its font, never on the day (ADR-0122).
 *
 * @module DateTimeDayRingCollectionWidget/ringArrangement.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { APPOINTMENTS_ID, icalTable } from '../lib/testing/calendarSource';
import { mountDayRing } from '../lib/testing/dayRingScene';
import type { DateTimeScene } from '../lib/testing/dateTimeScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { NARROW_RING_WIDTHS } from '../lib/testing/dayRingTextWidths';
import { reportedStates } from '../lib/testing/reportedStates';

beforeEach(() => setDeviceClock());

const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** A Terminquelle, without an Inhaltsabstand: the box is what the plan reads. */
const DATA = { termine: APPOINTMENTS_ID, inhaltsabstand: 0 };

const TABLE = icalTable({ today: '2026-09-04', zone: 'Europe/Berlin' });
const calendar = (list: unknown, ts?: number): DateTimeScene['values'] =>
    reportedStates({ [APPOINTMENTS_ID]: list }, ts);

const BOXES: [string, DateTimeScene['box']][] = [
    ['hoch', { width: 360, height: 520 }],
    ['breit', { width: 620, height: 380 }],
    ['quer', { width: 436, height: 96 }],
];

/** The arrangement the widget draws, as it names it. */
const arrangementOf = (container: HTMLElement): string | null =>
    container.querySelector('[data-datetime-arrangement]')?.getAttribute('data-datetime-arrangement') ?? null;

/** Every element that has a size of its own, with the size: the ring, the texts, the legend. */
function sizesOf(container: HTMLElement): string[] {
    const digit = container.querySelector('[data-datetime-digit]')?.parentElement as HTMLElement;
    return [
        arrangementOf(container) ?? 'none',
        getComputedStyle(digit).fontSize,
        ...['ring', 'date', 'sun', 'legend'].map(name => {
            const part = container.querySelector<HTMLElement>(`[data-datetime-${name}]`);
            if (!part) {
                return `${name} none`;
            }
            const { width, height, fontSize, top } = getComputedStyle(part);
            return [name, width, height, fontSize, top].join(' ');
        }),
    ];
}

describe.each(BOXES)('the Tagesring in a box for %s', (arrangement, box) => {
    it('draws that arrangement', async () => {
        const { container } = await mountDayRing({
            data: DATA,
            values: calendar(TABLE),
            box,
            textWidths: NARROW_RING_WIDTHS,
        });

        expect(arrangementOf(container)).toBe(arrangement);
    });

    it('stands with time and date inside the ring in Hoch and Breit, beside it in Quer', async () => {
        const { container } = await mountDayRing({
            data: DATA,
            values: calendar(TABLE),
            box,
            textWidths: NARROW_RING_WIDTHS,
        });
        const ring = container.querySelector('[data-datetime-ring]') as HTMLElement;

        expect(ring.contains(container.querySelector('[data-datetime-clock]'))).toBe(arrangement !== 'quer');
        expect(ring.contains(container.querySelector('[data-datetime-date]'))).toBe(arrangement !== 'quer');
    });

    it.each<[string, DateTimeScene]>([
        ['without an appointment', { values: calendar('[]') }],
        ['while the list is awaited', { values: {} }],
        ['with an unreadable list', { values: calendar('?') }],
        ['with a list nobody writes any more', { values: calendar('[]', PRUEFMOMENT - 1e9) }],
        [
            'with a Standort of the widget that is awaited',
            { stored: { standortBreite: '{gps.lat}', standortLaenge: '{gps.lon}' } },
        ],
        ['with a Standort that cannot be used', { data: { ...DATA, standortBreite: '95', standortLaenge: '13' } }],
    ])('keeps its sizes, stage and arrangement %s', async (_case, scene) => {
        const { container, update } = await mountDayRing({
            data: DATA,
            values: calendar(TABLE),
            box,
            textWidths: NARROW_RING_WIDTHS,
        });
        const sizes = sizesOf(container);

        await update(scene);
        expect(sizesOf(container)).toEqual(sizes);
        pass(5000);
        expect(sizesOf(container)).toEqual(sizes);
    });
});

describe('the legend', () => {
    it('has one line in `ansicht` `einfach`, however large the box, the Terminbögen all of `termineAnzahl`', async () => {
        const { container } = await mountDayRing({
            data: { ...DATA, ansicht: 'einfach' },
            values: calendar(TABLE),
            box: { width: 900, height: 1200 },
            textWidths: NARROW_RING_WIDTHS,
        });

        expect(container.querySelector('[data-datetime-legend]')?.children).toHaveLength(1);
        expect(container.querySelectorAll('[data-datetime-arc]')).toHaveLength(3);
    });
});
