/**
 * The Wecker without a time that could be wrong (ADR-0143 no. 6, ADR-0129): without a known now or zone its
 * Tageszeit stays and can be set, only the Nächste-Zeile goes — empty, its room kept —; the size follows none of it.
 * The panel's second sentences on zone and server are the Wecker's.
 *
 * @module DateTimeAlarmCollectionWidget/alarmWithoutTime.test
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { panelNote } from '../lib/testing/panelNote';
import { setWebServer } from '../lib/testing/webServer';

import type DateTimeAlarmCollectionWidget from './DateTimeAlarmCollectionWidget';
import type { mountAlarm as mountAlarmOf } from '../lib/testing/alarmScene';
import type { DateTimeScene, MountedDateTimeWidget } from '../lib/testing/dateTimeScene';

const P = '0_userdata.0.collection-test-states.zeit-datum';
const TAGESZEIT = `${P}.wecker.tageszeit`;
const WOCHENTAGE = `${P}.wochentage.werktags`;
const BEFORE = PRUEFMOMENT - 60_000;
const SECOND = 1000;

/** A zone the browser does not know. */
const UNKNOWN = 'Mars/Olympus_Mons';

/** A page just opened: nothing is known of the server yet. */
let mountAlarm: typeof mountAlarmOf;
let widgetType: typeof DateTimeAlarmCollectionWidget;

beforeEach(async () => {
    vi.resetModules();
    ({ mountAlarm } = await import('../lib/testing/alarmScene'));
    ({ default: widgetType } = await import('./DateTimeAlarmCollectionWidget'));
    setDeviceClock();
});

afterEach(() => {
    document.body.innerHTML = '';
});

const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

/** The reported states: each value with its `ts` and `lc`. */
const reportedAt = (at: number, states: Readonly<Record<string, unknown>>): Record<string, unknown> =>
    Object.fromEntries(
        Object.entries(states).flatMap(([id, val]) => [
            [`${id}.val`, val],
            [`${id}.ts`, at],
            [`${id}.lc`, at],
        ]),
    );

/** A Wecker at 06:30 on weekdays, both writable, with more data. */
const weekdayAlarm = (data: Record<string, unknown> = {}): DateTimeScene => ({
    data: {
        tageszeit: TAGESZEIT,
        tageszeitObject: { _id: TAGESZEIT, type: 'string', write: true },
        tageszeitForm: 'HH:mm',
        wochentage: WOCHENTAGE,
        wochentageObject: { _id: WOCHENTAGE, type: 'string', write: true },
        ...data,
    },
    values: reportedAt(BEFORE, { [TAGESZEIT]: '06:30', [WOCHENTAGE]: '[1,2,3,4,5]' }),
});

/** Taps a ±, as a finger does. */
const tap = (widget: MountedDateTimeWidget, field: 'hour' | 'minute', direction: 'up' | 'down'): Promise<void> =>
    act(async () => {
        const button = widget.container.querySelector<HTMLButtonElement>(
            `[data-datetime-step-${field}="${direction}"]`,
        )!;
        button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
        button.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));
        button.click();
        await Promise.resolve();
    });

const shownTime = (widget: MountedDateTimeWidget): string =>
    widget.container.querySelector('[data-datetime-time-setter]')?.textContent ?? '';
const nextLine = (widget: MountedDateTimeWidget): Element | null =>
    widget.container.querySelector('[data-datetime-alarm-next]');
const shortText = (widget: MountedDateTimeWidget): string =>
    widget.container.querySelector('[data-datetime-alarm-days]')?.textContent ?? '';
const steps = (widget: MountedDateTimeWidget): HTMLElement[] => [
    ...widget.container.querySelectorAll<HTMLElement>('[data-datetime-step-hour], [data-datetime-step-minute]'),
];
const writesOf = (widget: MountedDateTimeWidget): unknown[][] => widget.writes.map(({ id, value }) => [id, value]);

/** How the Wecker lays itself out: stage, arrangement, lines and the size of every text. */
const layoutOf = (widget: MountedDateTimeWidget): string[] => {
    const face = widget.container.querySelector('[data-datetime-alarm-arrangement]');
    return [
        widget.container.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage') ?? '',
        face?.getAttribute('data-datetime-alarm-arrangement') ?? '',
        face?.getAttribute('data-datetime-alarm-lines') ?? '',
        ...[...(face?.querySelectorAll<HTMLElement>('*') ?? [])]
            .filter(part => part.childElementCount === 0)
            .map(part => `${getComputedStyle(part).fontSize} ${getComputedStyle(part).lineHeight}`),
    ];
};

describe('the Wecker without a known now', () => {
    it('keeps its Tageszeit and leaves the Nächste-Zeile empty, its room kept, before the server answers', async () => {
        setWebServer({ reachable: false });
        const widget = await mountAlarm(weekdayAlarm({ zeitquelle: 'server' }));
        await pass(5 * SECOND);

        expect(shownTime(widget)).toBe('06:30');
        expect(shortText(widget)).toBe('Mo–Fr');
        expect(nextLine(widget)).not.toBeNull();
        expect(nextLine(widget)?.textContent).toBe('');
    });

    it('can still be set: the ± are not locked and write the stepped Tageszeit', async () => {
        setWebServer({ reachable: false });
        const widget = await mountAlarm(weekdayAlarm({ zeitquelle: 'server' }));
        await pass(5 * SECOND);

        expect(steps(widget).every(step => step.getAttribute('aria-disabled') !== 'true')).toBe(true);
        await tap(widget, 'minute', 'up');
        await pass(310);

        expect(writesOf(widget)).toEqual([[TAGESZEIT, '06:35']]);
    });

    it('shows the Nächste-Zeile once the server has answered', async () => {
        const server = setWebServer({ reachable: false });
        const widget = await mountAlarm(weekdayAlarm({ zeitquelle: 'server' }));
        await pass(5 * SECOND);
        server.reachable = true;
        await pass(61 * SECOND);

        // Friday afternoon: the next weekday is Monday.
        expect(nextLine(widget)?.textContent).toBe('Mo');
    });
});

describe('the Wecker in a zone the browser does not know', () => {
    it('keeps its Tageszeit, leaves the Nächste-Zeile empty and can be set', async () => {
        const widget = await mountAlarm(weekdayAlarm({ zeitzone: UNKNOWN }));
        await pass(5 * SECOND);

        expect(shownTime(widget)).toBe('06:30');
        expect(nextLine(widget)?.textContent).toBe('');
        await tap(widget, 'hour', 'down');
        await pass(310);

        expect(writesOf(widget)).toEqual([[TAGESZEIT, '05:30']]);
    });

    it('leaves the Nächste-Zeile empty while a bound zone loads, and after the wait', async () => {
        const widget = await mountAlarm({
            // The host puts an empty text where the binding has no value yet.
            ...weekdayAlarm({ zeitzone: '' }),
            stored: { zeitzone: '{0_userdata.0.zone}' },
        });
        expect(nextLine(widget)?.textContent).toBe('');
        await pass(5 * SECOND);

        expect(nextLine(widget)?.textContent).toBe('');
        expect(shownTime(widget)).toBe('06:30');
    });
});

describe('the size of the Wecker without a time', () => {
    it('stays as it is with a time: unknown zone and server before its answer', async () => {
        const known = layoutOf(await mountAlarm(weekdayAlarm()));
        document.body.innerHTML = '';
        const unknown = await mountAlarm(weekdayAlarm({ zeitzone: UNKNOWN }));
        await pass(5 * SECOND);
        expect(layoutOf(unknown)).toEqual(known);
        document.body.innerHTML = '';

        setWebServer({ reachable: false });
        const silent = await mountAlarm(weekdayAlarm({ zeitquelle: 'server' }));
        await pass(5 * SECOND);
        expect(layoutOf(silent)).toEqual(known);
    });
});

describe('the notes on the zone and the server of the Wecker', () => {
    it('says on an unknown zone that there is no next occurrence', async () => {
        const note = panelNote(widgetType, 'zeitzone');
        await mountAlarm({ ...weekdayAlarm({ zeitzone: UNKNOWN }), editMode: true });
        await pass(5 * SECOND);

        expect(note()).toBe(`datetime_ausfall_zone_wecker(${UNKNOWN})`);
    });

    it('says while the server has not answered that there is no next occurrence', async () => {
        setWebServer({ reachable: false });
        const note = panelNote(widgetType, 'zeitquelle');
        await mountAlarm({ ...weekdayAlarm({ zeitquelle: 'server' }), editMode: true });
        await pass(5 * SECOND);

        expect(note()).toBe('datetime_ausfall_server_ohne_zeit_wecker');
    });
});
