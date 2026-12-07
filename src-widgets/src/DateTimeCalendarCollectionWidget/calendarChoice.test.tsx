/**
 * The Kalender's bound date (ADR-0139 no. 4–6, ADR-0134, ADR-0143): a tap writes the tapped day at once in its form
 * and makes it the Blicktag; a date from outside moves the Blicktag, never the sheet; an unreadable one is shown and
 * never overwritten.
 *
 * @module DateTimeCalendarCollectionWidget/calendarChoice.test
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { mountCalendar } from '../lib/testing/calendarScene';
import type { DateTimeScene, MountedDateTimeWidget } from '../lib/testing/dateTimeScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { SIMULATED_STELLWERT_IDS } from '../lib/testing/simulatedStellwerte';

/** The text the eye sees: without what lies over a drawing for a screen reader. */
const seenText = (element: Element): string => {
    const copy = element.cloneNode(true) as Element;
    copy.querySelectorAll('[data-said]').forEach(said => said.remove());
    return copy.textContent ?? '';
};

const { datum: DATUM, tag: TAG } = SIMULATED_STELLWERT_IDS.kalender;
const BEFORE = PRUEFMOMENT - 60_000;
const MINUTE = 60_000;

/** The reported states: each value with its `ts` and `lc`. */
const reportedAt = (at: number, states: Readonly<Record<string, unknown>>): Record<string, unknown> =>
    Object.fromEntries(
        Object.entries(states).flatMap(([id, val]) => [
            [`${id}.val`, val],
            [`${id}.ts`, at],
            [`${id}.lc`, at],
        ]),
    );

/** A Kalender bound to a date in a form, of a type, writable or not. */
const bound = (
    value: unknown,
    {
        id = DATUM,
        form = 'YYYY-MM-DD',
        type = 'string',
        write = true,
        data = {},
    }: {
        id?: string;
        form?: string;
        type?: string;
        write?: boolean;
        data?: Record<string, unknown>;
    } = {},
): DateTimeScene => ({
    data: { datum: id, datumObject: { _id: id, type, write }, datumForm: form, ...data },
    values: value === undefined ? {} : reportedAt(BEFORE, { [id]: value }),
});

const tap = (widget: MountedDateTimeWidget, iso: string): Promise<void> =>
    act(async () => {
        widget.container.querySelector<HTMLElement>(`[data-sheet-day="${iso}"]`)!.click();
        await Promise.resolve();
    });

const pass = (ms: number): Promise<void> =>
    act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
    });

/** The days drawn with a disc of a tone. */
const discs = (widget: MountedDateTimeWidget, tone: string): string[] =>
    Array.from(widget.container.querySelectorAll(`[data-mark="disc"][data-tone="${tone}"]`), disc =>
        disc.closest('[data-sheet-day]')!.getAttribute('data-sheet-day')!,
    );

const headOf = (widget: MountedDateTimeWidget): string | undefined => {
    const head = widget.container.querySelector('[data-calendar-head]');
    return head ? seenText(head).replace(/\s/g, ' ') : undefined;
};

const monthOf = (widget: MountedDateTimeWidget): string | null | undefined =>
    widget.container.querySelector('[data-month-sheet] [role="grid"]')?.getAttribute('aria-label');

const written = (widget: MountedDateTimeWidget): unknown[] =>
    widget.writes.map(({ id, value, ack }) => [id, value, ack]);

beforeEach(() => setDeviceClock());

afterEach(() => {
    document.body.innerHTML = '';
});

describe('a tap with a writable date', () => {
    it('writes the tapped day at once as YYYY-MM-DD, with ack false, and fills it', async () => {
        const widget = await mountCalendar(bound('2026-09-06'));

        await tap(widget, '2026-09-20');
        expect(written(widget)).toEqual([[DATUM, '2026-09-20', false]]);
        expect(discs(widget, 'chosen')).toEqual(['2026-09-20']);
        expect(headOf(widget)).toBe('Sonntag, 20. September');
    });

    it('writes the day already chosen again', async () => {
        const widget = await mountCalendar(bound('2026-09-06'));

        await tap(widget, '2026-09-06');
        expect(written(widget)).toEqual([[DATUM, '2026-09-06', false]]);
    });

    it('writes the form tag as the midnight of the day in the zone of the widget', async () => {
        const widget = await mountCalendar(bound(Date.UTC(2026, 8, 7, 22), { id: TAG, form: 'tag', type: 'number' }));

        await tap(widget, '2026-09-20');
        expect(written(widget)).toEqual([[TAG, Date.UTC(2026, 8, 19, 22), false]]);
        expect(discs(widget, 'chosen')).toEqual(['2026-09-20']);
    });

    it('writes 29 February 2028 in both forms, and reads it back', async () => {
        setDeviceClock(Date.UTC(2028, 1, 20, 11));
        const pattern = await mountCalendar(bound('2028-02-21'));
        await tap(pattern, '2028-02-29');
        const tag = await mountCalendar(bound(Date.UTC(2028, 1, 20, 23), { id: TAG, form: 'tag', type: 'number' }));
        await tap(tag, '2028-02-29');

        expect([written(pattern), written(tag)]).toEqual([
            [[DATUM, '2028-02-29', false]],
            [[TAG, Date.UTC(2028, 1, 28, 23), false]],
        ]);
        expect([discs(pattern, 'chosen'), discs(tag, 'chosen')]).toEqual([['2028-02-29'], ['2028-02-29']]);
    });

    it('stays operable while the date loads', async () => {
        const widget = await mountCalendar(bound(undefined));

        await tap(widget, '2026-09-20');
        expect(written(widget)).toEqual([[DATUM, '2026-09-20', false]]);
    });

    it('says „Nicht gespeichert“ in the head line where the write was rejected, and shows the reported Wahl', async () => {
        const widget = await mountCalendar({ ...bound('2026-09-06'), answer: 'rejected' });

        await tap(widget, '2026-09-20');
        await pass(0);
        expect(discs(widget, 'chosen')).toEqual(['2026-09-06']);
        expect(headOf(widget)).toBe('Sonntag, 6. September · datetime_stellmeldung_nicht_gespeichert');
        expect(widget.container.querySelector('[data-calendar-meldung]')?.getAttribute('data-calendar-meldung')).toBe(
            'error',
        );
    });
});

describe('without a writable date', () => {
    it('a tap only sets the Blicktag; the bound Wahl stays filled', async () => {
        const widget = await mountCalendar(bound('2026-09-06', { write: false }));

        await tap(widget, '2026-09-20');
        expect(widget.writes).toEqual([]);
        expect([discs(widget, 'chosen'), discs(widget, 'viewed')]).toEqual([['2026-09-06'], ['2026-09-20']]);
        expect(headOf(widget)).toBe('Sonntag, 20. September');
    });

    it('the Blicktag comes back to the Wahl two to three minutes after the last input', async () => {
        const widget = await mountCalendar(bound('2026-09-06', { write: false }));

        await tap(widget, '2026-09-20');
        await pass(3 * MINUTE);
        expect([headOf(widget), discs(widget, 'viewed')]).toEqual(['Sonntag, 6. September', []]);
    });

    it('„Nur anzeigen“ makes a tap only set the Blicktag', async () => {
        const widget = await mountCalendar(bound('2026-09-06', { data: { onlyDisplay: true } }));

        await tap(widget, '2026-09-20');
        expect(widget.writes).toEqual([]);
        expect(discs(widget, 'viewed')).toEqual(['2026-09-20']);
    });

    it('fills no day without a bound date', async () => {
        const widget = await mountCalendar();

        await tap(widget, '2026-09-20');
        expect(discs(widget, 'chosen')).toEqual([]);
    });
});

describe('nothing is written without a user action', () => {
    it('neither while loading, nor once the date counts as missing', async () => {
        const widget = await mountCalendar(bound(undefined));

        await pass(6000);
        expect(widget.writes).toEqual([]);
    });

    it('neither for an unreadable date nor for a date from outside', async () => {
        const widget = await mountCalendar(bound('bald'));
        await pass(6000);
        await widget.update({ values: reportedAt(PRUEFMOMENT, { [DATUM]: '2026-09-25' }) });
        await pass(6000);

        expect(widget.writes).toEqual([]);
    });
});

describe('the Wahl as it is reported', () => {
    it('not set: no filled day, the Blicktag today, the head line without a message', async () => {
        const widget = await mountCalendar(bound(null));
        await pass(6000);

        expect([discs(widget, 'chosen'), headOf(widget)]).toEqual([[], 'Freitag, 4. September']);
    });

    it('empty in the form `tag` — zero or less —: no filled day, the head line without a message', async () => {
        for (const value of [0, -1]) {
            const widget = await mountCalendar(bound(value, { id: TAG, form: 'tag', type: 'number' }));
            await pass(0);

            expect([discs(widget, 'chosen'), headOf(widget)]).toEqual([[], 'Freitag, 4. September']);
            document.body.innerHTML = '';
        }
    });

    it('unreadable: „Wahl unlesbar“ in the error colour after the day, never overwritten; a tap repairs it', async () => {
        const widget = await mountCalendar(bound('bald'));

        expect([discs(widget, 'chosen'), headOf(widget)]).toEqual([
            [],
            'Freitag, 4. September · datetime_stellmeldung_wahl_unlesbar',
        ]);
        expect(widget.writes).toEqual([]);
        await tap(widget, '2026-09-20');
        expect(written(widget)).toEqual([[DATUM, '2026-09-20', false]]);
        expect(headOf(widget)).toBe('Sonntag, 20. September');
    });

    it('„Nicht gespeichert“ ranks above „Wahl unlesbar“', async () => {
        const widget = await mountCalendar({ ...bound('bald'), answer: 'rejected' });

        await tap(widget, '2026-09-20');
        await pass(0);
        expect(headOf(widget)).toBe('Freitag, 4. September · datetime_stellmeldung_nicht_gespeichert');
    });

    it('a form that does not fit the data point reads as unreadable and writes nothing', async () => {
        const widget = await mountCalendar(bound('2026-09-06', { form: 'tag' }));

        expect(headOf(widget)).toBe('Freitag, 4. September · datetime_stellmeldung_wahl_unlesbar');
        await tap(widget, '2026-09-20');
        expect(widget.writes).toEqual([]);
    });

    it('a date from outside is a new disc and the Blicktag; the sheet does not page to it', async () => {
        const widget = await mountCalendar(bound('2026-09-06'));
        await tap(widget, '2026-09-12');
        await pass(0);

        await widget.update({ values: reportedAt(PRUEFMOMENT, { [DATUM]: '2026-10-20' }) });
        expect([monthOf(widget), headOf(widget), discs(widget, 'chosen')]).toEqual([
            'September 2026',
            'Dienstag, 20. Oktober',
            [],
        ]);
        await widget.update({ values: reportedAt(PRUEFMOMENT + 1, { [DATUM]: '2026-09-25' }) });
        expect([headOf(widget), discs(widget, 'chosen'), discs(widget, 'viewed')]).toEqual([
            'Freitag, 25. September',
            ['2026-09-25'],
            [],
        ]);
    });
});

describe('locked days', () => {
    const disabled = (widget: MountedDateTimeWidget, iso: string): boolean =>
        widget.container.querySelector(`[data-sheet-day="${iso}"]`)!.getAttribute('aria-disabled') === 'true';

    it('„Vergangenheit sperren“ locks the days before today; a stored past Wahl stays filled', async () => {
        const widget = await mountCalendar(bound('2026-09-01', { data: { vergangenheitSperren: true } }));

        expect([disabled(widget, '2026-09-03'), disabled(widget, '2026-09-04')]).toEqual([true, false]);
        expect(discs(widget, 'chosen')).toEqual(['2026-09-01']);
        await tap(widget, '2026-09-02');
        expect(widget.writes).toEqual([]);
    });

    it('„Vergangenheit sperren“ locks nothing without a writable date', async () => {
        const widget = await mountCalendar(bound('2026-09-01', { write: false, data: { vergangenheitSperren: true } }));

        expect(disabled(widget, '2026-09-03')).toBe(false);
    });

    it('tag without a known zone: every day locked, „Zeitzone unbekannt“; a pattern stays operable', async () => {
        const tag = await mountCalendar(
            bound(Date.UTC(2026, 8, 7, 22), {
                id: TAG,
                form: 'tag',
                type: 'number',
                data: { zeitzone: 'Europe/Berln' },
            }),
        );
        await pass(6000);
        const pattern = await mountCalendar(bound('2026-09-06', { data: { zeitzone: 'Europe/Berln' } }));
        await pass(6000);

        expect(disabled(tag, '2026-09-20')).toBe(true);
        expect(headOf(tag)).toMatch(/ · datetime_stellmeldung_zeitzone_unbekannt$/);
        await tap(tag, '2026-09-20');
        expect(tag.writes).toEqual([]);
        expect(disabled(pattern, '2026-09-20')).toBe(false);
        await tap(pattern, '2026-09-20');
        expect(written(pattern)).toEqual([[DATUM, '2026-09-20', false]]);
    });
});
