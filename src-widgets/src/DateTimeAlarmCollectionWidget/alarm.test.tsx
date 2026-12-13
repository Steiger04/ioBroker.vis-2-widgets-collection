/**
 * The Wecker shows and sets its Tageszeit (ADR-0136, ADR-0133, ADR-0134, ADR-0143): „––:––“ while nothing is set, the
 * time in Ziffernplätze by the Stundenformat, set with the Uhrzeit-Steller and written once after the rest, in the form
 * of its data point; never written without a user action. At the widget seam.
 *
 * @module DateTimeAlarmCollectionWidget/alarm.test
 */
import { mountAlarm } from '../lib/testing/alarmScene';

import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { DateTimeScene, MountedDateTimeWidget } from '../lib/testing/dateTimeScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { NARROW_ALARM_WIDTHS } from '../lib/testing/alarmTextWidths';
import { speak } from '../lib/testing/hostLanguage';
import { setterText } from '../lib/testing/setterText';

const P = '0_userdata.0.collection-test-states.zeit-datum';
const TAGESZEIT = `${P}.wecker.tageszeit`;
const MINUTEN = `${P}.wecker.minuten`;
const BEFORE = PRUEFMOMENT - 60_000;

/** The reported states: each value with its `ts` and `lc`. */
export function reportedAt(at: number, states: Readonly<Record<string, unknown>>): Record<string, unknown> {
    return Object.fromEntries(
        Object.entries(states).flatMap(([id, val]) => [
            [`${id}.val`, val],
            [`${id}.ts`, at],
            [`${id}.lc`, at],
        ]),
    );
}

/** A Tageszeit bound as text `HH:mm`, writable, reporting a value. */
const textTime = (value: unknown, data: Record<string, unknown> = {}): DateTimeScene => ({
    data: {
        tageszeit: TAGESZEIT,
        tageszeitObject: { _id: TAGESZEIT, type: 'string', write: true },
        tageszeitForm: 'HH:mm',
        ...data,
    },
    values: reportedAt(BEFORE, { [TAGESZEIT]: value }),
});

/** Lets the test's clock run, with what it brings. */
const pass = (ms: number): Promise<void> =>
    act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
    });

/** A neighbour on a wheel of the Steller. */
const keyOf = (widget: MountedDateTimeWidget, field: 'hour' | 'minute', direction: 'up' | 'down'): HTMLButtonElement =>
    widget.container.querySelector<HTMLButtonElement>(`[data-datetime-step-${field}="${direction}"]`)!;

/** Taps a neighbour, as a finger does. */
const tap = (button: HTMLButtonElement): Promise<void> =>
    act(async () => {
        button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
        button.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));
        button.click();
        await Promise.resolve();
    });

/** What the Hauptanzeige shows: the digits of the Steller, or of the time without one. */
const shownTime = (widget: MountedDateTimeWidget): string =>
    setterText(widget.container) || (widget.container.querySelector('[data-datetime-alarm-time]')?.textContent ?? '');

const nextLine = (widget: MountedDateTimeWidget): string =>
    widget.container.querySelector('[data-datetime-alarm-next]')?.textContent ?? '';

const writesOf = (widget: MountedDateTimeWidget): unknown[][] =>
    widget.writes.map(({ id, value, ack }) => [id, value, ack]);

beforeEach(() => {
    setDeviceClock();
    speak('en');
});

afterEach(() => {
    document.body.innerHTML = '';
});

describe('a freshly placed Wecker', () => {
    it('shows „––:––“ quietly, without controls, and writes nothing', async () => {
        const widget = await mountAlarm();
        await pass(6000);

        expect(shownTime(widget)).toBe('––:––');
        expect(nextLine(widget)).toBe('');
        expect(widget.container.querySelector('[role="spinbutton"]')).toBeNull();
        expect(widget.writes).toEqual([]);
    });

    it('opens no MUI picker surface and loads none', async () => {
        const widget = await mountAlarm(textTime('06:30'));
        await pass(6000);

        expect(document.body.innerHTML).not.toMatch(/MuiPicker|MuiDateCalendar|MuiClock|MuiTimeClock/);
        expect(widget.container.querySelectorAll('[role="spinbutton"]')).toHaveLength(2);
    });
});

describe('the Tageszeit shown', () => {
    it('shows a bound Tageszeit in its Ziffernplätze by the Stundenformat, without seconds', async () => {
        const widget = await mountAlarm(textTime('6:30', { stundenformat: 'h24' }));

        expect(shownTime(widget)).toBe('06:30');
        const [hour, minute] = widget.container.querySelectorAll('[role="spinbutton"]');
        expect(hour.getAttribute('aria-valuenow')).toBe('6');
        expect(minute.getAttribute('aria-valuenow')).toBe('30');
    });

    it('shows AM and PM under h12 and writes 24 hours', async () => {
        const widget = await mountAlarm(textTime('11:55', { stundenformat: 'h12', minutenschritt: '5' }));
        expect(shownTime(widget)).toContain('AM');

        await tap(keyOf(widget, 'minute', 'up'));
        expect(shownTime(widget)).toContain('PM');
        await pass(310);

        expect(writesOf(widget)).toEqual([[TAGESZEIT, '12:00', false]]);
    });

    it('keeps its digits whatever the zone of the device or the widget', async () => {
        setDeviceClock(PRUEFMOMENT, 'Pacific/Auckland');
        const widget = await mountAlarm(textTime('06:30', { zeitzone: 'America/New_York' }));
        expect(shownTime(widget)).toBe('06:30');

        await tap(keyOf(widget, 'minute', 'up'));
        await pass(310);

        expect(writesOf(widget)).toEqual([[TAGESZEIT, '06:35', false]]);
    });

    it('writes the digits unchanged across the gap of 29 March', async () => {
        setDeviceClock(Date.parse('2026-03-29T00:30:00Z'));
        const widget = await mountAlarm(textTime('02:00', { minutenschritt: '30' }));

        await tap(keyOf(widget, 'minute', 'up'));
        await pass(310);

        expect(writesOf(widget)).toEqual([[TAGESZEIT, '02:30', false]]);
    });

    it('writes minutes as a number into a number state', async () => {
        const widget = await mountAlarm({
            data: {
                tageszeit: MINUTEN,
                tageszeitObject: { _id: MINUTEN, type: 'number', write: true },
                tageszeitForm: 'minuten',
            },
            values: reportedAt(BEFORE, { [MINUTEN]: 390 }),
        });
        expect(shownTime(widget)).toBe('06:30');

        await tap(keyOf(widget, 'hour', 'down'));
        await pass(310);

        expect(writesOf(widget)).toEqual([[MINUTEN, 330, false]]);
    });
});

describe('writing the Tageszeit', () => {
    it('writes a step once after the rest of the Schreibkette', async () => {
        const widget = await mountAlarm(textTime('06:30'));
        await tap(keyOf(widget, 'minute', 'up'));
        await tap(keyOf(widget, 'minute', 'up'));
        await pass(299);
        expect(widget.writes).toEqual([]);

        await pass(1);

        expect(writesOf(widget)).toEqual([[TAGESZEIT, '06:40', false]]);
        expect(shownTime(widget)).toBe('06:40');
    });

    it('writes a hold once, after it is let go', async () => {
        const widget = await mountAlarm(textTime('06:30'));
        const plus = keyOf(widget, 'minute', 'up');
        await act(async () => {
            plus.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
            await Promise.resolve();
        });
        // The press steps at once, then at 500 ms and every 150 ms after.
        await pass(800);
        expect(widget.writes).toEqual([]);
        await act(async () => {
            plus.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));
            plus.click();
            await Promise.resolve();
        });
        await pass(2000);

        expect(writesOf(widget)).toEqual([[TAGESZEIT, '06:50', false]]);
    });

    it('shows a held neighbour in the Nächste-Zeile at once, as if it were set, before it is let go', async () => {
        // What the Nächste-Zeile says for 16:30 set, from a second Wecker that reports it.
        const set = await mountAlarm(textTime('16:30'));
        const expected = nextLine(set);
        expect(expected).not.toBe('');

        const widget = await mountAlarm(textTime('14:30'));
        const before = nextLine(widget);
        const plus = keyOf(widget, 'hour', 'up');
        await act(async () => {
            plus.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
            await Promise.resolve();
        });
        // The press steps to 15:30 at once, the first repeat to 16:30 at 500 ms.
        await pass(600);

        expect(shownTime(widget)).toBe('16:30');
        expect(nextLine(widget)).toBe(expected);
        expect(nextLine(widget)).not.toBe(before);
        expect(widget.writes).toEqual([]);
        await act(async () => {
            plus.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));
            plus.click();
            await Promise.resolve();
        });
        await pass(2000);
        expect(writesOf(widget)).toEqual([[TAGESZEIT, '16:30', false]]);
    });

    it('starts the first step of an empty state from now, rounded down to the step, and writes nothing before it', async () => {
        const widget = await mountAlarm(textTime(null, { minutenschritt: '15' }));
        await pass(6000);
        expect(widget.writes).toEqual([]);
        expect(shownTime(widget)).toBe('––:––');

        // Now is 14:05 in Berlin: the first step starts from 14:00.
        await tap(keyOf(widget, 'minute', 'up'));
        await pass(310);

        expect(writesOf(widget)).toEqual([[TAGESZEIT, '14:15', false]]);
    });

    it('starts from 00:00 without a now', async () => {
        const widget = await mountAlarm(textTime('', { zeitzone: 'Mars/Olympus' }));
        await pass(6000);

        await tap(keyOf(widget, 'hour', 'up'));
        await pass(310);

        expect(writesOf(widget)).toEqual([[TAGESZEIT, '01:00', false]]);
    });
});

describe('nothing is written without a user action', () => {
    it.each<[string, DateTimeScene]>([
        ['while loading and after it counts as missing', { ...textTime(undefined), values: {} }],
        ['for an empty state', textTime(null)],
        ['for an unreadable state', textTime('6.30 Uhr')],
        ['in the editor', { ...textTime('06:30'), editMode: true }],
    ])('writes nothing %s', async (_case, scene) => {
        const widget = await mountAlarm(scene);
        await pass(6000);

        expect(widget.writes).toEqual([]);
    });

    it('shows a Fremdänderung at once and writes nothing for it', async () => {
        const widget = await mountAlarm(textTime('06:30'));
        await widget.update({ values: reportedAt(PRUEFMOMENT, { [TAGESZEIT]: '07:15' }) });
        await pass(6000);

        expect(shownTime(widget)).toBe('07:15');
        expect(widget.writes).toEqual([]);
    });
});

describe('a Tageszeit that cannot be written', () => {
    it.each<[string, DateTimeScene]>([
        [
            'a data point that is not writable',
            textTime('06:30', { tageszeitObject: { _id: TAGESZEIT, type: 'string', write: false } }),
        ],
        ['„Nur anzeigen“', textTime('06:30', { onlyDisplay: true })],
        ['a form that does not fit the data point', textTime('06:30', { tageszeitForm: 'minuten' })],
    ])('has no wheels with %s, and shows its digits', async (_case, scene) => {
        const widget = await mountAlarm(scene);

        expect(widget.container.querySelector('[data-datetime-step-minute]')).toBeNull();
        expect(widget.container.querySelector('[role="spinbutton"]')).toBeNull();
        expect(shownTime(widget)).toBe(_case.startsWith('a form') ? '––:––' : '06:30');
    });
});

describe('not set, unreadable, loading', () => {
    it('shows „––:––“ and keeps the Nächste-Zeile empty while loading, then says „Not set“', async () => {
        const widget = await mountAlarm({ ...textTime(undefined), values: {} });
        expect(shownTime(widget)).toBe('––:––');
        expect(nextLine(widget)).toBe('');
        expect(keyOf(widget, 'minute', 'up').getAttribute('aria-disabled')).toBe('true');

        await pass(5000);

        expect(nextLine(widget)).toBe('Not set');
        expect(keyOf(widget, 'minute', 'up').getAttribute('aria-disabled')).not.toBe('true');
    });

    it.each<[string, DateTimeScene]>([
        ['an empty text', textTime('')],
        ['null', textTime(null)],
        // The Leer-Regel trims a text (ADR-0131): blank is as empty as ''.
        ['a text of spaces', textTime('  ')],
        // A placeholder text (ADR-0131 Nachtrag 2026-12-11).
        ['a placeholder', textTime('--:--')],
    ])('says „Not set“ in the Nächste-Zeile for %s', async (_case, scene) => {
        const widget = await mountAlarm(scene);

        expect(shownTime(widget)).toBe('––:––');
        expect(nextLine(widget)).toBe('Not set');
    });

    it.each<[string, DateTimeScene]>([
        ['a text that is no time', textTime('6.30 Uhr')],
        ['seconds under HH:mm', textTime('06:30:15')],
        ['24:00', textTime('24:00')],
        [
            'a fraction of minutes',
            {
                data: {
                    tageszeit: MINUTEN,
                    tageszeitObject: { _id: MINUTEN, type: 'number', write: true },
                    tageszeitForm: 'minuten',
                },
                values: reportedAt(BEFORE, { [MINUTEN]: 390.5 }),
            },
        ],
        ['an unknown stored form', textTime('06:30', { tageszeitForm: 'Uhr' })],
    ])('says „Time unreadable“ for %s, with „––:––“', async (_case, scene) => {
        const widget = await mountAlarm(scene);

        expect(shownTime(widget)).toBe('––:––');
        expect(nextLine(widget)).toBe('Time unreadable');
    });

    it('ranks unreadable above off', async () => {
        const AKTIV = `${P}.wecker.aktiv`;
        const scene = textTime('6.30', { aktiv: AKTIV, aktivObject: { _id: AKTIV, type: 'boolean', write: true } });
        const widget = await mountAlarm({
            ...scene,
            values: { ...scene.values, ...reportedAt(BEFORE, { [AKTIV]: false }) },
        });

        expect(nextLine(widget)).toBe('Time unreadable');
    });
});

describe('the tile', () => {
    it('shows the Bezeichnung, the Tageszeit and the short text, no Nächste-Zeile and no control', async () => {
        // A tile with room for the Bezeichnung and a line, the digits as wide as in most fonts.
        const widget = await mountAlarm({
            ...textTime('06:30', { bezeichnung: 'Weekdays', inhaltsabstand: 0 }),
            box: { width: 100, height: 80 },
            textWidths: { ...NARROW_ALARM_WIDTHS, digit: 0.6, colon: 0.3 },
        });

        expect(widget.container.querySelector('[data-widget-family-tile]')).not.toBeNull();
        expect(widget.container.querySelector('[data-datetime-alarm-name]')?.textContent).toBe('Weekdays');
        expect(shownTime(widget)).toBe('06:30');
        expect(widget.container.querySelector('[data-datetime-alarm-days]')?.textContent).toBe('every day');
        expect(widget.container.querySelector('[data-datetime-alarm-next]')).toBeNull();
        expect(widget.container.querySelector('[data-datetime-step-minute]')).toBeNull();
    });
});

describe('the Bezeichnung', () => {
    it('stands as the top content line, and the frame draws no header', async () => {
        const widget = await mountAlarm(textTime('06:30', { bezeichnung: 'Weekdays' }));
        const name = widget.container.querySelector('[data-datetime-alarm-name]')!;
        const group = widget.container.querySelector('[role="group"]')!;

        expect(name.textContent).toBe('Weekdays');
        expect(group.getAttribute('aria-label')).toBe('Weekdays');
        expect(group.firstElementChild?.contains(name)).toBe(true);
    });

    it('names the group after the type without a Bezeichnung', async () => {
        const widget = await mountAlarm(textTime('06:30'));

        expect(widget.container.querySelector('[role="group"]')?.getAttribute('aria-label')).toBe('Alarm clock');
        expect(widget.container.querySelector('[data-datetime-alarm-name]')).toBeNull();
    });
});
