/**
 * The Wecker in every box (ADR-0122 Nachtrag „the types one operates“, ADR-0136, ADR-0143 Nr. 4): its controls only in
 * Voll, the whole surface opening the Mini-Dialog where they are missing, no dialog for a Wecker that only shows while
 * everything is seen, a hold ended by a stage change without losing its value, the Stellmeldung in the last line a
 * stage shows and its Platzhinweis. At the widget seam, with narrow letters.
 *
 * @module DateTimeAlarmCollectionWidget/alarmStages.test
 */
import { mountAlarm } from '../lib/testing/alarmScene';

import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NARROW_ALARM_WIDTHS } from '../lib/testing/alarmTextWidths';
import type { DateTimeScene, MountedDateTimeWidget } from '../lib/testing/dateTimeScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { installDialogBoxObserver } from '../lib/testing/dialogBoxObserver';
import { speak } from '../lib/testing/hostLanguage';
import { panelNote } from '../lib/testing/panelNote';
import DateTimeAlarmCollectionWidget from './DateTimeAlarmCollectionWidget';

installDialogBoxObserver({ box: () => ({ width: 400, height: 440 }) });

/** The host's stub as it says texts: each key with its arguments in brackets; `speak` replaces it. */
const SAYS_KEYS = (window.visRxWidget as unknown as { t: unknown }).t;

const P = '0_userdata.0.collection-test-states.zeit-datum';
const TAGESZEIT = `${P}.wecker.tageszeit`;
const WOCHENTAGE = `${P}.wochentage.werktags`;
const AKTIV = `${P}.wecker.aktiv`;
const BEFORE = PRUEFMOMENT - 60_000;

/** The boxes the plan test pins: Voll upright with the keys in a row, Einfach in full, a tile. */
const VOLL = { width: 380, height: 320 };
const EINFACH = { width: 190, height: 400 };
const TILE = { width: 60, height: 60 };
/** Einfach without the Nächste-Zeile, and with the Bezeichnung alone. */
const WITHOUT_NEXT = { width: 134, height: 86 };
const NAME_ONLY = { width: 134, height: 65 };
/** A tile with the Bezeichnung and the line under the Tageszeit, where the digits are as wide as in most fonts. */
const TILE_WITH_LINES = { width: 100, height: 80 };
const WIDE_DIGITS = { ...NARROW_ALARM_WIDTHS, digit: 0.6, colon: 0.3 };

const reportedAt = (at: number, states: Readonly<Record<string, unknown>>): Record<string, unknown> =>
    Object.fromEntries(
        Object.entries(states).flatMap(([id, val]) => [
            [`${id}.val`, val],
            [`${id}.ts`, at],
            [`${id}.lc`, at],
        ]),
    );

/** A Wecker with everything bound — Bezeichnung, Tageszeit, Wochentage, Aktiv —, writable unless said otherwise. */
const alarm = (box: DateTimeScene['box'], { write = true, time = '06:30', data = {} } = {}): DateTimeScene => ({
    box,
    textWidths: NARROW_ALARM_WIDTHS,
    data: {
        inhaltsabstand: 0,
        stundenformat: 'h24',
        bezeichnung: 'Bedroom',
        tageszeit: TAGESZEIT,
        tageszeitObject: { _id: TAGESZEIT, type: 'string', write },
        tageszeitForm: 'HH:mm',
        wochentage: WOCHENTAGE,
        wochentageObject: { _id: WOCHENTAGE, type: 'string', write },
        aktiv: AKTIV,
        aktivObject: { _id: AKTIV, type: 'boolean', write },
        ...data,
    },
    values: reportedAt(BEFORE, {
        ...(time !== undefined && { [TAGESZEIT]: time }),
        [WOCHENTAGE]: '[1,2,3,4,5]',
        [AKTIV]: true,
    }),
});

const pass = (ms: number): Promise<void> =>
    act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
    });

const writesOf = (widget: MountedDateTimeWidget): unknown[][] =>
    widget.writes.map(({ id, value, ack }) => [id, value, ack]);

/** The button that opens the Mini-Dialog, wherever it lies. */
const opener = (widget: MountedDateTimeWidget): HTMLElement | null =>
    widget.container.querySelector<HTMLElement>('button[aria-haspopup="dialog"]');

const stageOf = (widget: MountedDateTimeWidget): string | null | undefined =>
    widget.container.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage');

const controlsIn = (root: ParentNode): { steps: number; switches: number; keys: number } => ({
    steps: root.querySelectorAll('[role="spinbutton"]').length,
    switches: root.querySelectorAll('[role="switch"]').length,
    keys: root.querySelectorAll('[data-datetime-weekday-key], [aria-pressed]').length,
});

const lineText = (widget: MountedDateTimeWidget, marker: string): string | undefined =>
    widget.container.querySelector(`[${marker}]`)?.textContent ?? undefined;

/** How the Wecker lies: its stage, arrangement and lines. */
const layoutOf = (widget: MountedDateTimeWidget): (string | null | undefined)[] => {
    const face = widget.container.querySelector('[data-datetime-alarm-arrangement]');
    return [
        stageOf(widget),
        face?.getAttribute('data-datetime-alarm-arrangement'),
        face?.getAttribute('data-datetime-alarm-lines'),
    ];
};

beforeEach(() => {
    setDeviceClock();
    speak('en');
});

describe('the controls stand only in Voll', () => {
    it('Voll carries wheels, switch and keys and offers no dialog: there is nothing more to see', async () => {
        const widget = await mountAlarm(alarm(VOLL));

        expect(stageOf(widget)).toBe('voll');
        expect(controlsIn(widget.container)).toMatchObject({ steps: 2, switches: 1 });
        expect(controlsIn(widget.container).keys).toBeGreaterThanOrEqual(7);
        expect(opener(widget)).toBeNull();
    });

    it('Einfach only shows, and the whole surface opens the Mini-Dialog with the controls', async () => {
        const widget = await mountAlarm(alarm(EINFACH));

        expect(stageOf(widget)).toBe('einfach');
        expect(controlsIn(widget.container)).toEqual({ steps: 0, switches: 0, keys: 0 });
        const open = opener(widget)!;
        expect(open.getAttribute('aria-label')).toBe('Open the alarm clock');

        await act(async () => {
            open.click();
            await Promise.resolve();
        });
        const dialog = document.querySelector('[role="dialog"]')!;
        expect(controlsIn(dialog)).toMatchObject({ steps: 2, switches: 1 });
    });

    it('the tile opens the Mini-Dialog while a Stellwert can be written', async () => {
        const widget = await mountAlarm(alarm(TILE));

        expect(stageOf(widget)).toBe('mini');
        expect(opener(widget)?.getAttribute('aria-label')).toBe('Open the alarm clock');
    });

    it('a Wecker that only shows has no dialog while everything is seen, and one once a line is missing', async () => {
        const widget = await mountAlarm(alarm(EINFACH, { write: false }));
        expect(stageOf(widget)).not.toBe('mini');
        expect(opener(widget)).toBeNull();

        await widget.update({ box: WITHOUT_NEXT });

        expect(opener(widget)).not.toBeNull();
    });

    it('in Einfach by its Ansicht it only shows and opens the controls', async () => {
        const widget = await mountAlarm(alarm(VOLL, { data: { ansicht: 'einfach' } }));

        expect(stageOf(widget)).toBe('einfach');
        expect(controlsIn(widget.container).steps).toBe(0);
        expect(opener(widget)).not.toBeNull();
    });
});

describe('a change of size', () => {
    it('ends a hold, and the value it stepped to goes out once', async () => {
        const widget = await mountAlarm(alarm(VOLL));
        const plus = widget.container.querySelector<HTMLButtonElement>('[data-datetime-step-minute="up"]')!;
        await act(async () => {
            plus.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
            await Promise.resolve();
        });
        // The press steps at once, then at 500 ms and every 150 ms after: 06:50 at 800 ms.
        await pass(800);
        expect(widget.writes).toEqual([]);

        await widget.update({ box: EINFACH });
        await pass(2000);

        expect(writesOf(widget)).toEqual([[TAGESZEIT, '06:50', false]]);
    });

    it('writes nothing by itself', async () => {
        const widget = await mountAlarm(alarm(VOLL));
        for (const box of [EINFACH, TILE, WITHOUT_NEXT, NAME_ONLY, VOLL]) {
            await widget.update({ box });
            await pass(1000);
        }

        expect(widget.writes).toEqual([]);
    });
});

describe('the Stellmeldung in a stage without its place', () => {
    it('takes the short text where the Nächste-Zeile is gone', async () => {
        const widget = await mountAlarm(alarm(WITHOUT_NEXT, { time: '6.30 Uhr' }));

        expect(lineText(widget, 'data-datetime-alarm-next')).toBeUndefined();
        expect(lineText(widget, 'data-datetime-alarm-days')).toBe('Time unreadable');
    });

    it('takes the Bezeichnung where it is the last line', async () => {
        const widget = await mountAlarm(alarm(NAME_ONLY, { time: '6.30 Uhr' }));

        expect(lineText(widget, 'data-datetime-alarm-days')).toBeUndefined();
        expect(lineText(widget, 'data-datetime-alarm-name')).toBe('Time unreadable');
    });

    it('shows the Bezeichnung again where there is nothing to say', async () => {
        const widget = await mountAlarm(alarm(NAME_ONLY));

        expect(lineText(widget, 'data-datetime-alarm-name')).toBe('Bedroom');
    });

    it('takes the line under the Tageszeit on the tile', async () => {
        const widget = await mountAlarm({
            ...alarm(TILE_WITH_LINES, { time: '6.30 Uhr' }),
            textWidths: WIDE_DIGITS,
        });

        expect(stageOf(widget)).toBe('mini');
        expect(lineText(widget, 'data-datetime-alarm-days')).toBe('Time unreadable');
    });

    /** What the surface that opens the Mini-Dialog says after its name. */
    const surfaceSays = (widget: MountedDateTimeWidget): string => {
        const id = opener(widget)?.getAttribute('aria-describedby');
        return id ? (document.getElementById(id)?.textContent ?? '') : '';
    };

    it('is said by the surface only where no line carries it: never twice', async () => {
        const shown = await mountAlarm(alarm(WITHOUT_NEXT, { time: '6.30 Uhr' }));
        expect(lineText(shown, 'data-datetime-alarm-days')).toBe('Time unreadable');
        expect(surfaceSays(shown)).toBe('');
        document.body.innerHTML = '';

        const tile = await mountAlarm(alarm(TILE, { time: '6.30 Uhr' }));
        expect(stageOf(tile)).toBe('mini');
        expect(tile.container.querySelector('[data-datetime-alarm-days], [data-datetime-alarm-next]')).toBeNull();
        expect(surfaceSays(tile)).toBe('Time unreadable');
    });

    it.each([VOLL, EINFACH, WITHOUT_NEXT, NAME_ONLY, TILE, TILE_WITH_LINES])(
        'keeps the same layout set, not set, unreadable and loading in %o',
        async box => {
            const layouts = [];
            for (const time of ['06:30', '', '6.30 Uhr']) {
                layouts.push(layoutOf(await mountAlarm(alarm(box, { time }))));
            }
            const loading = await mountAlarm(alarm(box, { time: undefined }));
            layouts.push(layoutOf(loading));
            await pass(6000);
            layouts.push(layoutOf(loading));

            expect(new Set(layouts.map(layout => JSON.stringify(layout))).size).toBe(1);
        },
    );
});

describe('the Platzhinweis', () => {
    const noteOn = (): (() => string | undefined) => panelNote(DateTimeAlarmCollectionWidget, 'platzWecker');
    const mountEdited = (scene: DateTimeScene): Promise<MountedDateTimeWidget> =>
        mountAlarm({ ...scene, editMode: true });

    // The keys, as the stub of the host says them: what each sentence names stays readable.
    beforeEach(() => void Object.assign(window.visRxWidget, { t: SAYS_KEYS }));

    it('says nothing where everything stands', async () => {
        const note = noteOn();
        await mountEdited(alarm(VOLL));

        expect(note()).toBeUndefined();
    });

    it('names the controls Einfach leaves out at its size', async () => {
        const note = noteOn();
        await mountEdited(alarm(EINFACH));

        expect(note()).toBe(
            'datetime_platz_groesse(datetime_wecker_teil_schalter, datetime_wecker_teil_steller, datetime_wecker_teil_knopfreihe)',
        );
    });

    it('names the lines a smaller box leaves out as well', async () => {
        const note = noteOn();
        await mountEdited(alarm(NAME_ONLY));

        expect(note()).toBe(
            'datetime_platz_groesse(datetime_wecker_teil_schalter, datetime_wecker_teil_steller, datetime_wecker_teil_knopfreihe, datetime_wecker_teil_kurztext, datetime_wecker_teil_naechste)',
        );
    });

    it('never blames the tile on the Ansicht, where the tile has more room than the box its stage is found in', async () => {
        const note = noteOn();
        // Inside the standard Inhaltsabstand the box holds only the tile; inside the tile's half of it, Einfach with
        // the Bezeichnung and the short text.
        const widget = await mountEdited(alarm({ width: 200, height: 54 }, { data: { inhaltsabstand: 1.5 } }));

        expect(stageOf(widget)).toBe('mini');
        expect(note()).toBe(
            'datetime_platz_groesse(datetime_wecker_teil_schalter, datetime_wecker_teil_steller, datetime_wecker_teil_knopfreihe, datetime_bezeichnung, datetime_wecker_teil_kurztext, datetime_wecker_teil_naechste)',
        );
    });

    it('names the controls its Ansicht leaves out', async () => {
        const note = noteOn();
        await mountEdited(alarm(VOLL, { data: { ansicht: 'einfach' } }));

        expect(note()).toBe(
            'datetime_platz_ansicht(widget_family_ansicht_einfach|datetime_wecker_teil_schalter, datetime_wecker_teil_steller, datetime_wecker_teil_knopfreihe)',
        );
    });

    it('names what cannot be written, not what the user chose only to show', async () => {
        const note = noteOn();
        const { update } = await mountEdited(alarm(VOLL, { write: false }));

        expect(note()).toBe(
            'datetime_platz_nur_angezeigt(datetime_stellwert_tageszeit, datetime_stellwert_wochentage, datetime_stellwert_aktiv)',
        );

        await update({ ...alarm(VOLL, { data: { onlyDisplay: true } }), editMode: true });
        expect(note()).toBeUndefined();
    });

    it('names nothing while „Nur anzeigen“ is bound and the host hands its text, as the Sperre reads it', async () => {
        const note = noteOn();
        await mountEdited({
            ...alarm(VOLL, { data: { onlyDisplay: 'true' } }),
            stored: { onlyDisplay: '{0_userdata.0.anzeige}' },
        });

        expect(note()).toBeUndefined();
    });
});

describe('in the Mini-Dialog', () => {
    /** What a screen reader hears of the live regions: none that lies under `aria-hidden`. */
    const heard = (): string[] =>
        [...document.querySelectorAll('[aria-live]')]
            .filter(region => !region.closest('[aria-hidden="true"]'))
            .map(region => region.textContent ?? '');

    it('says „Not saved“ where a screen reader hears it: the dialog hides the rest of the page', async () => {
        const widget = await mountAlarm({ ...alarm(EINFACH), answers: { [AKTIV]: 'rejected' } });
        await act(async () => {
            opener(widget)!.click();
            await Promise.resolve();
        });
        const dialog = document.querySelector('[role="dialog"]')!;
        await act(async () => {
            dialog.querySelector<HTMLElement>('[role="switch"]')!.click();
            await Promise.resolve();
        });
        await pass(10);

        expect(heard()).toContain('Not saved');
    });
});
