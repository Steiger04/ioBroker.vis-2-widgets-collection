/**
 * The Stellfläche of the Zeitraum for Zeitpunkte and Tageszeiten (ADR-0138 Nr. 3, 4, 6; ADR-0137 „Vergangenheit
 * sperren“): Zeitpunkte as Kalendertage with the time of the pressed end by steps, a tapped day keeping the time of its
 * end; Tageszeiten without sheet and heads, Von and Bis by steps side by side, the Wochentag keys below; the
 * Dauer-Pillen of each Art. At the widget seam with `writes` and the server's answers.
 *
 * @module DateTimePeriodCollectionWidget/periodStellflaecheArten.test
 */
import { mountDateTimeWidget, type DateTimeScene, type MountedDateTimeWidget } from '../lib/testing/dateTimeScene';

import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { installDialogBoxObserver } from '../lib/testing/dialogBoxObserver';
import { speak } from '../lib/testing/hostLanguage';
import { PERIOD_TEXT_WIDTHS } from '../lib/testing/periodTextWidths';
import { setterText } from '../lib/testing/setterText';
import DateTimePeriodCollectionWidget from './DateTimePeriodCollectionWidget';

const P = '0_userdata.0.collection-test-states.zeit-datum';
const VON = `${P}.zeitraum.punkte.von`;
const BIS = `${P}.zeitraum.punkte.bis`;
const T_VON = `${P}.zeitraum.nacht.von`;
const T_BIS = `${P}.zeitraum.nacht.bis`;
const TAGE = `${P}.zeitraum.nacht.wochentage`;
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

/** A Zeitraum of Zeitpunkte, stored as timestamps. */
const POINTS: Record<string, unknown> = {
    art: 'zeitpunkte',
    von: VON,
    vonObject: { _id: VON, type: 'number', write: true },
    vonForm: 'timestamp',
    bis: BIS,
    bisObject: { _id: BIS, type: 'number', write: true },
    bisForm: 'timestamp',
    stundenformat: 'h24',
};

/** A Zeitraum of Tageszeiten with Wochentage. */
const TIMES: Record<string, unknown> = {
    art: 'tageszeiten',
    von: T_VON,
    vonObject: { _id: T_VON, type: 'string', write: true },
    vonForm: 'HH:mm',
    bis: T_BIS,
    bisObject: { _id: T_BIS, type: 'string', write: true },
    bisForm: 'HH:mm',
};

/** A moment on the clock of Berlin in summer (UTC + 2). */
const berlin = (iso: string): number => Date.parse(`${iso}:00+02:00`);

/** The content area every dialog reports. */
let dialogBox = { width: 348, height: 600 };
installDialogBoxObserver({ box: () => dialogBox });

const mount = (scene: DateTimeScene): Promise<MountedDateTimeWidget> =>
    mountDateTimeWidget(DateTimePeriodCollectionWidget, { lang: 'en', ...scene });

const writesOf = (widget: MountedDateTimeWidget): unknown[][] => widget.writes.map(({ id, value }) => [id, value]);
const fieldOf = (widget: MountedDateTimeWidget, key: 'von' | 'bis'): HTMLElement | null =>
    widget.container.querySelector(`[data-period-field="${key}"]`);
const stellflaeche = (): HTMLElement | null => document.querySelector('[role="dialog"]');
const dayOf = (iso: string): HTMLElement | null => stellflaeche()?.querySelector(`[data-sheet-day="${iso}"]`) ?? null;
const hintOf = (): string => stellflaeche()?.querySelector('[data-period-hint-text]')?.textContent ?? '';

const click = (element: Element | null | undefined): Promise<void> =>
    act(async () => {
        if (!element) {
            throw new Error('nothing to click');
        }
        (element as HTMLElement).click();
        await Promise.resolve();
    });
const pass = (ms: number): Promise<void> =>
    act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
    });

beforeEach(() => {
    setDeviceClock();
    speak('en');
    dialogBox = { width: 348, height: 600 };
});

describe('Zeitpunkte: a tapped day', () => {
    it('keeps the time of its end', async () => {
        const widget = await mount({
            data: POINTS,
            values: reported({ [VON]: berlin('2026-09-03T10:00'), [BIS]: berlin('2026-09-05T18:30') }),
        });

        await click(fieldOf(widget, 'bis'));
        await click(dayOf('2026-09-08'));
        await pass(10);
        expect(writesOf(widget)).toEqual([[BIS, berlin('2026-09-08T18:30')]]);
    });

    it('takes the start value without one: now in the zone, down to the Minutenschritt', async () => {
        const widget = await mount({
            data: { ...POINTS, minutenschritt: '15' },
            values: reported({ [VON]: berlin('2026-09-03T10:00'), [BIS]: null }),
        });

        await click(fieldOf(widget, 'bis'));
        await click(dayOf('2026-09-08'));
        await pass(10);
        // The Prüfmoment is 14:05 in Berlin.
        expect(writesOf(widget)).toEqual([[BIS, berlin('2026-09-08T14:00')]]);
    });
});

/** A neighbour on a wheel of the Steller in the Stellfläche. */
const keyOf = (
    field: 'hour' | 'minute',
    direction: 'up' | 'down',
    within: ParentNode | null = stellflaeche(),
): HTMLButtonElement | null =>
    within?.querySelector<HTMLButtonElement>(`[data-datetime-step-${field}="${direction}"]`) ?? null;

/** Taps a neighbour, as a finger does. */
const tap = (button: HTMLButtonElement | null): Promise<void> =>
    act(async () => {
        if (!button) {
            throw new Error('no key');
        }
        button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
        button.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));
        button.click();
        await Promise.resolve();
    });

const shownTime = (within: ParentNode | null = stellflaeche()): string => setterText(within);

describe('Zeitpunkte: the time of the pressed end by steps', () => {
    it('steps the pressed end and writes it after the rest', async () => {
        const widget = await mount({
            data: POINTS,
            values: reported({ [VON]: berlin('2026-09-05T10:00'), [BIS]: berlin('2026-09-06T18:30') }),
        });

        await click(fieldOf(widget, 'bis'));
        expect(shownTime()).toBe('18:30');
        await click(stellflaeche()?.querySelector('[data-period-head="von"]'));
        expect(shownTime()).toBe('10:00');
        await tap(keyOf('hour', 'up'));
        expect(shownTime()).toBe('11:00');
        expect(widget.writes).toEqual([]);
        await pass(1000);
        expect(writesOf(widget)).toEqual([[VON, berlin('2026-09-05T11:00')]]);
    });

    it('shows a held neighbour in the head of the pressed end at once and writes it once it is let go', async () => {
        const widget = await mount({
            data: POINTS,
            values: reported({ [VON]: berlin('2026-09-05T10:00'), [BIS]: berlin('2026-09-06T18:30') }),
        });

        await click(fieldOf(widget, 'von'));
        const head = (): string => stellflaeche()?.querySelector('[data-period-head="von"]')?.textContent ?? '';
        expect(head()).toContain('10:00');
        const plus = keyOf('hour', 'up')!;
        await act(async () => {
            plus.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
            await Promise.resolve();
        });
        // The press steps to 11:00 at once, the first repeat to 12:00 at 500 ms.
        await pass(600);
        expect(shownTime()).toBe('12:00');
        expect(head()).toContain('12:00');
        expect(widget.writes).toEqual([]);

        await act(async () => {
            plus.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));
            plus.click();
            await Promise.resolve();
        });
        await pass(1000);
        expect(writesOf(widget)).toEqual([[VON, berlin('2026-09-05T12:00')]]);
    });

    it('with „Vergangenheit sperren“ refuses a step below now', async () => {
        const widget = await mount({
            data: { ...POINTS, vergangenheitSperren: true },
            values: reported({ [VON]: berlin('2026-09-04T14:10'), [BIS]: berlin('2026-09-05T10:00') }),
        });

        await click(fieldOf(widget, 'von'));
        expect(keyOf('hour', 'down')?.disabled).toBe(true);
        await tap(keyOf('minute', 'down'));
        expect(shownTime()).toBe('14:05');
        expect(keyOf('minute', 'down')?.disabled).toBe(true);
        await pass(1000);
        expect(writesOf(widget)).toEqual([[VON, berlin('2026-09-04T14:05')]]);
    });

    it('holds a step that makes Bis lie before Von as an Offene Eingabe, unwritten', async () => {
        const widget = await mount({
            data: POINTS,
            values: reported({ [VON]: berlin('2026-09-05T10:00'), [BIS]: berlin('2026-09-05T10:30') }),
        });

        await click(fieldOf(widget, 'bis'));
        await tap(keyOf('hour', 'down'));
        await pass(6000);
        expect(widget.writes).toEqual([]);
        expect(stellflaeche()?.querySelector('[data-period-head="bis"]')?.getAttribute('data-period-head-state')).toBe(
            'open',
        );
        expect(hintOf()).toContain('Until lies before From');
    });

    it('locks the wheels for a while without a known zone', async () => {
        const widget = await mount({
            data: { ...POINTS, zeitzone: 'Mars/Olympus_Mons' },
            values: reported({ [VON]: berlin('2026-09-05T10:00'), [BIS]: berlin('2026-09-06T18:30') }),
        });

        await click(fieldOf(widget, 'von'));
        expect(keyOf('minute', 'up')?.getAttribute('aria-disabled')).toBe('true');
        // The zone counts as awaited for the family's five seconds, then as unknown.
        expect(hintOf()).toBe('');
        await pass(5000);
        expect(hintOf()).toBe('Time zone unknown');
        await tap(keyOf('minute', 'up'));
        await pass(1000);
        expect(widget.writes).toEqual([]);
    });
});

const setterOf = (key: 'von' | 'bis'): HTMLElement | null =>
    stellflaeche()?.querySelector(`[data-period-setter="${key}"]`) ?? null;
const pillsIn = (): string[] =>
    [...(stellflaeche()?.querySelectorAll('[data-widget-family-pill]') ?? [])].map(pill => pill.textContent);

/** Presses a neighbour and keeps it pressed for a while. */
const holdKey = async (button: HTMLButtonElement | null, ms: number): Promise<void> => {
    await act(async () => {
        button!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
        await Promise.resolve();
    });
    await pass(ms);
};

/** Lets a pressed neighbour go. */
const releaseKey = (button: HTMLButtonElement | null): Promise<void> =>
    act(async () => {
        button!.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));
        button!.click();
        await Promise.resolve();
    });

describe('Tageszeiten: Von and Bis by steps side by side', () => {
    it('show no sheet and no heads, two Steller with their captions, and the pills of the Art', async () => {
        const widget = await mount({
            data: { ...TIMES, stundenformat: 'h24' },
            values: reported({ [T_VON]: '22:00', [T_BIS]: '06:00' }),
        });

        await click(fieldOf(widget, 'von'));
        expect(stellflaeche()?.querySelector('[data-month-sheet]')).toBeNull();
        expect(stellflaeche()?.querySelector('[data-period-head]')).toBeNull();
        expect(shownTime(setterOf('von'))).toBe('22:00');
        expect(shownTime(setterOf('bis'))).toBe('06:00');
        expect(setterOf('von')?.getAttribute('aria-label')).toBe('From');
        expect(pillsIn()).toEqual(['30 min', '1 hr', '8 hr']);
    });

    it('stay an Offene Eingabe while Von and Bis are the same, and write after the rest once they differ', async () => {
        const widget = await mount({
            data: { ...TIMES, stundenformat: 'h24' },
            values: reported({ [T_VON]: '09:55', [T_BIS]: '10:00' }),
        });

        await click(fieldOf(widget, 'von'));
        await tap(keyOf('minute', 'up', setterOf('von')));
        await pass(6000);
        expect(widget.writes).toEqual([]);
        expect(setterOf('von')?.getAttribute('data-period-setter-state')).toBe('open');
        expect(hintOf()).toContain('From and Until are the same');

        await tap(keyOf('minute', 'up', setterOf('von')));
        expect(widget.writes).toEqual([]);
        await pass(1000);
        expect(writesOf(widget)).toEqual([[T_VON, '10:05']]);
    });

    it('mark a held neighbour as not saved only where Von and Bis do not fit, as a step by key does', async () => {
        const widget = await mount({
            data: { ...TIMES, stundenformat: 'h24' },
            values: reported({ [T_VON]: '22:00', [T_BIS]: '06:00' }),
        });

        await click(fieldOf(widget, 'von'));
        const plus = keyOf('minute', 'up', setterOf('von'));
        // 22:05 at once, 22:10 at 500 ms: Von and Bis fit, so nothing is an Offene Eingabe.
        await holdKey(plus, 600);
        expect(shownTime(setterOf('von'))).toBe('22:10');
        expect(setterOf('von')?.getAttribute('data-period-setter-state')).toBeNull();
        expect(hintOf()).toBe('');
        await releaseKey(plus);
        await pass(1000);
        expect(writesOf(widget)).toEqual([[T_VON, '22:10']]);
    });

    it('mark a held neighbour that makes Bis equal Von as not saved, while held and after', async () => {
        const widget = await mount({
            data: { ...TIMES, stundenformat: 'h24' },
            values: reported({ [T_VON]: '10:00', [T_BIS]: '09:55' }),
        });

        await click(fieldOf(widget, 'bis'));
        const plus = keyOf('minute', 'up', setterOf('bis'));
        await holdKey(plus, 100);
        expect(setterOf('bis')?.getAttribute('data-period-setter-state')).toBe('open');
        expect(hintOf()).toContain('From and Until are the same');
        await releaseKey(plus);
        await pass(6000);
        expect(widget.writes).toEqual([]);
        expect(setterOf('bis')?.getAttribute('data-period-setter-state')).toBe('open');
    });

    it('write both held ends as one sequence, Von before Bis', async () => {
        const widget = await mount({
            data: { ...TIMES, stundenformat: 'h24' },
            values: reported({ [T_VON]: '10:00', [T_BIS]: '10:05' }),
        });

        await click(fieldOf(widget, 'bis'));
        await tap(keyOf('minute', 'down', setterOf('bis')));
        await pass(1000);
        expect(widget.writes).toEqual([]);
        await tap(keyOf('hour', 'down', setterOf('von')));
        await pass(2000);
        expect(writesOf(widget)).toEqual([
            [T_VON, '09:00'],
            [T_BIS, '10:00'],
        ]);
    });

    it('show the Wochentag keys with a bound Wochentage state; a toggle writes after the rest', async () => {
        const widget = await mount({
            data: { ...TIMES, wochentage: TAGE, wochentageObject: { _id: TAGE, type: 'string', write: true } },
            values: reported({ [T_VON]: '22:00', [T_BIS]: '06:00', [TAGE]: '[1,2,3,4,5]' }),
        });

        await click(fieldOf(widget, 'von'));
        const keys = [
            ...(stellflaeche()?.querySelectorAll<HTMLButtonElement>('[data-datetime-weekday-keys] button') ?? []),
        ];
        expect(keys.map(key => key.getAttribute('aria-pressed'))).toEqual([
            'false',
            'true',
            'true',
            'true',
            'true',
            'true',
            'false',
        ]);
        await click(keys[6]);
        expect(widget.writes).toEqual([]);
        await pass(1000);
        expect(writesOf(widget)).toEqual([[TAGE, '[1,2,3,4,5,6]']]);
    });
});

describe('the Dauer-Pillen of Zeitpunkte in the Stellfläche', () => {
    it('are one hour, one day and one week', async () => {
        const widget = await mount({
            data: POINTS,
            values: reported({ [VON]: berlin('2026-09-05T10:00'), [BIS]: berlin('2026-09-06T18:30') }),
        });

        await click(fieldOf(widget, 'von'));
        expect(pillsIn()).toEqual(['1 hr', '1 day', '1 week']);
    });
});

describe('Tageszeiten: the Wochentag keys', () => {
    it('count the longest short name of the language: in one row only where each key has room for it', async () => {
        // Seven round keys of 44 px fit in 362 px; with a name of 3 em of the pill's font they do not.
        dialogBox = { width: 362, height: 600 };
        const widget = await mount({
            data: { ...TIMES, wochentage: TAGE, wochentageObject: { _id: TAGE, type: 'string', write: true } },
            values: reported({ [T_VON]: '22:00', [T_BIS]: '06:00', [TAGE]: '[1,2,3,4,5]' }),
            textWidths: { ...PERIOD_TEXT_WIDTHS, key: 3 },
        });

        await click(fieldOf(widget, 'von'));
        expect(
            stellflaeche()?.querySelector('[data-datetime-weekday-keys]')?.getAttribute('data-datetime-weekday-keys'),
        ).toBe('split');
    });
});
