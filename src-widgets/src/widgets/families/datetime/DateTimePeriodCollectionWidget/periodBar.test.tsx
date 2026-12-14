/**
 * The bar of the Zeitraum (ADR-0138 Nr. 1, 10): Kalendertage and Zeitpunkte in a window of a quarter of their length
 * before and after, Tageszeiten on an axis of 24 hours in two parts over midnight, the now mark inside or at the edge,
 * hidden from a screen reader, drawn again on the shared change of the minute only.
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/periodBar.test
 */
import { act, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type * as PeriodBarModule from './PeriodBar';

/** How often the bar was drawn. */
const drawn = vi.hoisted(() => ({ bar: 0 }));

vi.mock('./PeriodBar', async importOriginal => {
    const original = await importOriginal<typeof PeriodBarModule>();
    const { memo } = await import('react');
    const inner = (original.default as unknown as { type: (props: PeriodBarModule.PeriodBarProps) => ReactNode }).type;
    return {
        ...original,
        default: memo((props: PeriodBarModule.PeriodBarProps): ReactNode => {
            drawn.bar += 1;
            return inner(props);
        }),
    };
});

import { mountDateTimeWidget, type DateTimeScene, type MountedDateTimeWidget } from '@/testing/dateTimeScene';
import { PRUEFMOMENT, setDeviceClock } from '@/testing/deviceClock';
import { speak } from '@/testing/hostLanguage';
import DateTimePeriodCollectionWidget from './DateTimePeriodCollectionWidget';

const P = '0_userdata.0.collection-test-states.zeit-datum';
const VON = `${P}.zeitraum.von`;
const BIS = `${P}.zeitraum.bis`;

const reported = (states: Readonly<Record<string, unknown>>): Record<string, unknown> =>
    Object.fromEntries(
        Object.entries(states).flatMap(([id, val]) => [
            [`${id}.val`, val],
            [`${id}.ts`, PRUEFMOMENT - 60_000],
            [`${id}.lc`, PRUEFMOMENT - 60_000],
        ]),
    );

const ends = (art: string, form: string, type: string): Record<string, unknown> => ({
    art,
    von: VON,
    vonObject: { _id: VON, type, write: true },
    vonForm: form,
    bis: BIS,
    bisObject: { _id: BIS, type, write: true },
    bisForm: form,
});

const mount = (scene: DateTimeScene): Promise<MountedDateTimeWidget> =>
    mountDateTimeWidget(DateTimePeriodCollectionWidget, { lang: 'en', ...scene });

/** A place on the bar in percent of its width. */
const percentOf = (element: Element | null, side: 'left' | 'width'): number =>
    Number.parseFloat((element as HTMLElement).style[side]);
const barOf = (widget: MountedDateTimeWidget): Element | null => widget.container.querySelector('[data-period-bar]');
const segmentsOf = (widget: MountedDateTimeWidget): [number, number][] =>
    [...widget.container.querySelectorAll('[data-period-segment]')].map(segment => [
        percentOf(segment, 'left'),
        percentOf(segment, 'width'),
    ]);
const markOf = (widget: MountedDateTimeWidget): HTMLElement | null =>
    widget.container.querySelector('[data-period-mark]');

beforeEach(() => {
    setDeviceClock();
    speak('en');
    drawn.bar = 0;
});

afterEach(() => {
    document.body.innerHTML = '';
});

describe('the bar of Kalendertage and Zeitpunkte', () => {
    it('shows the Zeitraum in a window of a quarter of its length before and after, now inside it', async () => {
        // 3–5 September in Berlin: 2 Sep 22:00 to 5 Sep 22:00 UTC, 72 hours; the window starts 18 hours before.
        const widget = await mount({
            data: ends('kalendertage', 'YYYY-MM-DD', 'string'),
            values: reported({ [VON]: '2026-09-03', [BIS]: '2026-09-05' }),
        });
        const [[left, width]] = segmentsOf(widget);

        expect(left).toBeCloseTo(100 / 6, 3);
        expect(width).toBeCloseTo(200 / 3, 3);
        // Now: 4 Sep 12:05 UTC, 56 h 5 min after the window starts, of 108 hours.
        expect(percentOf(markOf(widget), 'left')).toBeCloseTo((56 + 5 / 60) / 1.08, 3);
        expect(markOf(widget)?.getAttribute('data-outside')).toBe('false');
        const elapsed = widget.container.querySelector('[data-period-elapsed]');
        expect(percentOf(elapsed, 'left')).toBeCloseTo(100 / 6, 3);
        expect(percentOf(elapsed, 'left') + percentOf(elapsed, 'width')).toBeCloseTo((56 + 5 / 60) / 1.08, 3);
    });

    it('sets the now mark at the edge while now lies outside the window, without an elapsed part', async () => {
        const widget = await mount({
            data: ends('zeitpunkte', 'iso', 'string'),
            values: reported({ [VON]: '2026-09-04T20:00:00Z', [BIS]: '2026-09-04T22:00:00Z' }),
        });

        expect(percentOf(markOf(widget), 'left')).toBe(0);
        expect(markOf(widget)?.getAttribute('data-outside')).toBe('true');
        expect(widget.container.querySelector('[data-period-elapsed]')).toBeNull();
    });
});

describe('the bar of Tageszeiten', () => {
    it('lies on an axis of 24 hours, in two parts over midnight', async () => {
        const widget = await mount({
            data: ends('tageszeiten', 'HH:mm', 'string'),
            values: reported({ [VON]: '22:00', [BIS]: '06:00' }),
        });
        const segments = segmentsOf(widget);

        expect(segments).toHaveLength(2);
        expect(segments[0][0]).toBeCloseTo((22 / 24) * 100, 3);
        expect(segments[0][1]).toBeCloseTo((2 / 24) * 100, 3);
        expect(segments[1][0]).toBe(0);
        expect(segments[1][1]).toBeCloseTo((6 / 24) * 100, 3);
        // 14:05 on the clock of the zone.
        expect(percentOf(markOf(widget), 'left')).toBeCloseTo(((14 + 5 / 60) / 24) * 100, 3);
    });
});

describe('the bar', () => {
    it('is hidden from a screen reader', async () => {
        const widget = await mount({
            data: ends('tageszeiten', 'HH:mm', 'string'),
            values: reported({ [VON]: '22:00', [BIS]: '06:00' }),
        });

        expect(barOf(widget)?.getAttribute('aria-hidden')).toBe('true');
    });

    it('stands without the now mark without a known now, while Von and Bis read', async () => {
        const widget = await mount({
            data: { ...ends('tageszeiten', 'HH:mm', 'string'), zeitzone: 'Mars/Olympus' },
            values: reported({ [VON]: '22:00', [BIS]: '06:00' }),
        });

        expect(segmentsOf(widget)).toHaveLength(2);
        expect(markOf(widget)).toBeNull();
    });

    it('shows no Zeitraum on it while it is ungültig', async () => {
        const widget = await mount({
            data: ends('tageszeiten', 'HH:mm', 'string'),
            values: reported({ [VON]: '10:00', [BIS]: '10:00' }),
        });

        expect(barOf(widget)).not.toBeNull();
        expect(segmentsOf(widget)).toEqual([]);
    });

    it('draws again on the change of the minute, never between two minutes', async () => {
        const widget = await mount({
            data: ends('kalendertage', 'YYYY-MM-DD', 'string'),
            values: reported({ [VON]: '2026-09-03', [BIS]: '2026-09-05' }),
        });
        const before = percentOf(markOf(widget), 'left');
        const settled = drawn.bar;

        act(() => void vi.advanceTimersByTime(59_000));
        expect(drawn.bar).toBe(settled);
        act(() => void vi.advanceTimersByTime(1000));
        expect(drawn.bar).toBe(settled + 1);
        expect(percentOf(markOf(widget), 'left')).toBeGreaterThan(before);
    });
});
