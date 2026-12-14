/**
 * The Zeitraum writes from its face (ADR-0138 Nr. 1, 7; ADR-0134; ADR-0144): the switch and the Dauer-Pillen write at
 * once, only on a user action; switching on is locked while the Zeitraum is ungültig or nicht gesetzt, switching off
 * always works and never clears Von or Bis; a pill sets Bis = Von + its duration. At the widget seam with `writes`
 * and the server's answers.
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/periodWriting.test
 */
import { mountDateTimeWidget, type DateTimeScene, type MountedDateTimeWidget } from '@/testing/dateTimeScene';

import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PRUEFMOMENT, setDeviceClock } from '@/testing/deviceClock';
import { speak } from '@/testing/hostLanguage';
import DateTimePeriodCollectionWidget from './DateTimePeriodCollectionWidget';

/** The text the eye sees: without what lies over a drawing for a screen reader. */
const seenText = (element: Element | null | undefined): string => {
    if (!element) {
        return '';
    }
    const copy = element.cloneNode(true) as Element;
    copy.querySelectorAll('[data-said]').forEach(said => said.remove());
    return copy.textContent ?? '';
};

const P = '0_userdata.0.collection-test-states.zeit-datum';
const VON = `${P}.zeitraum.von`;
const BIS = `${P}.zeitraum.bis`;
const AKTIV = `${P}.zeitraum.aktiv`;
const BEFORE = PRUEFMOMENT - 60_000;

/** The reported states: each value with its `ts` and `lc`. */
const reported = (states: Readonly<Record<string, unknown>>, at = BEFORE): Record<string, unknown> =>
    Object.fromEntries(
        Object.entries(states).flatMap(([id, val]) => [
            [`${id}.val`, val],
            [`${id}.ts`, at],
            [`${id}.lc`, at],
        ]),
    );

/** The data of a Zeitraum with Von, Bis and Aktiv bound and writable. */
const bound = (
    art: string,
    form: string,
    type: string,
    extra: Record<string, unknown> = {},
): Record<string, unknown> => ({
    art,
    von: VON,
    vonObject: { _id: VON, type, write: true },
    vonForm: form,
    bis: BIS,
    bisObject: { _id: BIS, type, write: true },
    bisForm: form,
    aktiv: AKTIV,
    aktivObject: { _id: AKTIV, type: 'boolean', write: true },
    ...extra,
});

const DAYS = bound('kalendertage', 'YYYY-MM-DD', 'string');

const mount = (scene: DateTimeScene): Promise<MountedDateTimeWidget> =>
    mountDateTimeWidget(DateTimePeriodCollectionWidget, { lang: 'en', ...scene });

const switchOf = (widget: MountedDateTimeWidget): HTMLElement | null =>
    widget.container.querySelector('[role="switch"]');
const pillOf = (widget: MountedDateTimeWidget, key: string): HTMLButtonElement | null =>
    widget.container.querySelector(`[data-widget-family-pill="${key}"]`);
const pillsOf = (widget: MountedDateTimeWidget): string[] =>
    [...widget.container.querySelectorAll('[data-widget-family-pill]')].map(
        pill => pill.getAttribute('data-widget-family-pill') ?? '',
    );
const secondOf = (widget: MountedDateTimeWidget): string =>
    seenText(widget.container.querySelector('[data-period-lage]')?.children[1]);
const writesOf = (widget: MountedDateTimeWidget): unknown[][] =>
    widget.writes.map(({ id, value, ack }) => [id, value, ack]);

/** Clicks an element, as a user does. */
const click = (element: Element | null): Promise<void> =>
    act(async () => {
        (element as HTMLElement).click();
        await Promise.resolve();
    });

/** Lets the test's clock run, with what it brings. */
const pass = (ms: number): Promise<void> =>
    act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
    });

beforeEach(() => {
    setDeviceClock();
    speak('en');
});

afterEach(() => {
    document.body.innerHTML = '';
});

describe('the switch', () => {
    it('switches a valid Zeitraum on at once', async () => {
        const widget = await mount({
            data: DAYS,
            values: reported({ [VON]: '2026-09-03', [BIS]: '2026-09-05', [AKTIV]: false }),
        });

        expect(switchOf(widget)?.getAttribute('aria-checked')).toBe('false');
        await click(switchOf(widget));
        expect(writesOf(widget)).toEqual([[AKTIV, true, false]]);
    });

    it('is locked for switching on while the Zeitraum is ungültig or nicht gesetzt', async () => {
        for (const values of [
            { [VON]: '2026-09-05', [BIS]: '2026-09-03', [AKTIV]: false },
            { [VON]: '2026-09-05', [BIS]: null, [AKTIV]: false },
        ]) {
            const widget = await mount({ data: DAYS, values: reported(values) });

            expect(switchOf(widget)?.getAttribute('aria-disabled')).toBe('true');
            expect(switchOf(widget)?.hasAttribute('disabled')).toBe(false);
            await click(switchOf(widget));
            await pass(6000);
            expect(widget.writes).toEqual([]);
            document.body.innerHTML = '';
        }
    });

    it('switches off always, also while ungültig, and never clears Von or Bis', async () => {
        const widget = await mount({
            data: DAYS,
            values: reported({ [VON]: '2026-09-05', [BIS]: '2026-09-03', [AKTIV]: true }),
        });

        expect(switchOf(widget)?.getAttribute('aria-disabled')).toBe('false');
        await click(switchOf(widget));
        await pass(10);
        expect(writesOf(widget)).toEqual([[AKTIV, false, false]]);
    });

    it('shows the reported value again and says „Not saved“ when the write is rejected', async () => {
        const widget = await mount({
            data: DAYS,
            values: reported({ [VON]: '2026-09-03', [BIS]: '2026-09-05', [AKTIV]: false }),
            answers: { [AKTIV]: 'rejected' },
        });

        await click(switchOf(widget));
        await pass(10);
        expect(switchOf(widget)?.getAttribute('aria-checked')).toBe('false');
        expect(secondOf(widget)).toBe('Not saved');
    });

    it('is left out for an Aktiv that cannot be written, and without Aktiv', async () => {
        const locked = await mount({
            data: { ...DAYS, aktivObject: { _id: AKTIV, type: 'boolean', write: false } },
            values: reported({ [VON]: '2026-09-03', [BIS]: '2026-09-05', [AKTIV]: false }),
        });
        expect(switchOf(locked)).toBeNull();

        const without = await mount({ data: { ...DAYS, aktiv: '' }, values: reported({ [VON]: '2026-09-03' }) });
        expect(switchOf(without)).toBeNull();
    });
});

describe('nothing is written without a user action', () => {
    it('writes nothing while loading, for an empty or invalid state, nor for a Fremdänderung', async () => {
        const loading = await mount({ data: DAYS, values: {} });
        await pass(6000);
        expect(loading.writes).toEqual([]);

        const empty = await mount({ data: DAYS, values: reported({ [VON]: null, [BIS]: '', [AKTIV]: null }) });
        await pass(6000);
        expect(empty.writes).toEqual([]);

        const invalid = await mount({
            data: DAYS,
            values: reported({ [VON]: 'bald', [BIS]: '2026-09-03', [AKTIV]: 'vielleicht' }),
        });
        await invalid.update({
            values: reported({ [VON]: '2026-09-01', [BIS]: '2026-09-02', [AKTIV]: true }, PRUEFMOMENT),
        });
        await pass(6000);
        expect(invalid.writes).toEqual([]);
        expect(switchOf(invalid)?.getAttribute('aria-checked')).toBe('true');
    });
});

describe('while a Stellwert loads', () => {
    it('locks switch and pills for a while, and the start value holds after five seconds', async () => {
        const widget = await mount({ data: DAYS, values: reported({ [VON]: '2026-09-03' }) });

        expect(switchOf(widget)?.getAttribute('aria-disabled')).toBe('true');
        expect(pillOf(widget, '1week')?.getAttribute('aria-disabled')).toBe('true');
        await click(pillOf(widget, '1week'));
        expect(widget.writes).toEqual([]);

        await pass(5000);
        expect(switchOf(widget)?.getAttribute('aria-checked')).toBe('false');
        expect(pillOf(widget, '1week')?.getAttribute('aria-disabled')).not.toBe('true');
        await click(pillOf(widget, '1week'));
        expect(writesOf(widget)).toEqual([[BIS, '2026-09-09', false]]);
    });
});

describe('the Dauer-Pillen', () => {
    it('set Bis of Kalendertage from Von: 1 day is Bis on Von, 1 week Von + 6 days', async () => {
        const widget = await mount({
            data: DAYS,
            values: reported({ [VON]: '2026-09-03', [BIS]: '2026-09-05', [AKTIV]: true }),
        });

        expect(pillsOf(widget)).toEqual(['1day', '1week', '2week']);
        await click(pillOf(widget, '1day'));
        await pass(10);
        await click(pillOf(widget, '1week'));
        await pass(10);
        expect(writesOf(widget)).toEqual([
            [BIS, '2026-09-03', false],
            [BIS, '2026-09-09', false],
        ]);
    });

    it('light the pill whose duration matches', async () => {
        const widget = await mount({
            data: DAYS,
            values: reported({ [VON]: '2026-09-03', [BIS]: '2026-09-16', [AKTIV]: true }),
        });

        expect(pillOf(widget, '2week')?.getAttribute('aria-pressed')).toBe('true');
        expect(pillOf(widget, '1week')?.getAttribute('aria-pressed')).toBe('false');
    });

    it('set Bis of Tageszeiten from Von over midnight, in the form of Bis', async () => {
        const widget = await mount({
            data: bound('tageszeiten', 'HH:mm', 'string', {
                bisForm: 'minuten',
                bisObject: { _id: BIS, type: 'number', write: true },
            }),
            values: reported({ [VON]: '22:00', [BIS]: 360, [AKTIV]: true }),
        });

        expect(pillsOf(widget)).toEqual(['30minute', '1hour', '8hour']);
        expect(pillOf(widget, '8hour')?.getAttribute('aria-pressed')).toBe('true');
        await click(pillOf(widget, '30minute'));
        expect(writesOf(widget)).toEqual([[BIS, 1350, false]]);
    });

    it('set Bis of Zeitpunkte from Von: an hour later, a day later on the clock', async () => {
        const von = Date.parse('2026-10-24T10:00:00Z');
        const widget = await mount({
            data: bound('zeitpunkte', 'timestamp', 'number'),
            values: reported({ [VON]: von, [BIS]: von + 7_200_000, [AKTIV]: true }),
        });

        expect(pillsOf(widget)).toEqual(['1hour', '1day', '1week']);
        await click(pillOf(widget, '1hour'));
        await pass(10);
        // Across the night the clocks fall back: the same time on the clock the next day, 25 hours on.
        await click(pillOf(widget, '1day'));
        await pass(10);
        expect(writesOf(widget)).toEqual([
            [BIS, von + 3_600_000, false],
            [BIS, Date.parse('2026-10-25T11:00:00Z'), false],
        ]);
    });

    it('are inactive without a readable Von', async () => {
        for (const value of [null, 'bald']) {
            const widget = await mount({ data: DAYS, values: reported({ [VON]: value, [BIS]: '2026-09-05' }) });

            expect(pillOf(widget, '1week')?.disabled).toBe(true);
            await click(pillOf(widget, '1week'));
            expect(widget.writes).toEqual([]);
            document.body.innerHTML = '';
        }
    });

    it('are left out when switched off, and without a writable Bis', async () => {
        const off = await mount({
            data: { ...DAYS, dauerPillenZeigen: false },
            values: reported({ [VON]: '2026-09-03' }),
        });
        expect(pillsOf(off)).toEqual([]);

        const locked = await mount({
            data: { ...DAYS, bisObject: { _id: BIS, type: 'string', write: false } },
            values: reported({ [VON]: '2026-09-03', [BIS]: '2026-09-05' }),
        });
        expect(pillsOf(locked)).toEqual([]);
    });

    it('switch Aktiv on as the last step with „Beim Ändern einschalten“ while it is off', async () => {
        const widget = await mount({
            data: { ...DAYS, beimAendernEinschalten: true },
            values: reported({ [VON]: '2026-09-03', [BIS]: '2026-09-05', [AKTIV]: false }),
        });

        await click(pillOf(widget, '1week'));
        await pass(10);
        expect(writesOf(widget)).toEqual([
            [BIS, '2026-09-09', false],
            [AKTIV, true, false],
        ]);
    });

    it('say „Not saved“ in the second part of the Lagezeile when Bis is not saved', async () => {
        const widget = await mount({
            data: DAYS,
            values: reported({ [VON]: '2026-09-03', [BIS]: '2026-09-05', [AKTIV]: true }),
            answers: { [BIS]: 'taken' },
        });

        await click(pillOf(widget, '1week'));
        await pass(5100);
        expect(secondOf(widget)).toBe('Not saved');
    });
});
