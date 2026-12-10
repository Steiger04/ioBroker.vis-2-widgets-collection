/**
 * The Zeitraum in every box (spec „Größe und Anordnung“, ADR-0122 Nachtrag „the types one operates“, ADR-0138 with
 * its Nachtrag): controls only in Voll, the whole surface opening the Mini-Dialog elsewhere, a display-only Zeitraum
 * without a dialog while everything shows, tile → Mini-Dialog → Stellfläche with Escape closing only the top, the
 * Stellfläche and its Offene Eingabe over a stage change, the Stellmeldung in every stage, and the Platzhinweis.
 *
 * @module DateTimePeriodCollectionWidget/periodStages.test
 */
import { mountDateTimeWidget, type DateTimeScene, type MountedDateTimeWidget } from '../lib/testing/dateTimeScene';

import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { installDialogBoxObserver } from '../lib/testing/dialogBoxObserver';
import { panelNote } from '../lib/testing/panelNote';
import { PERIOD_TEXT_WIDTHS } from '../lib/testing/periodTextWidths';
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
const VON = `${P}.zeitraum.punkte.von`;
const BIS = `${P}.zeitraum.punkte.bis`;
const AKTIV = `${P}.zeitraum.tage.aktiv`;
const BEFORE = PRUEFMOMENT - 60_000;

const reported = (states: Readonly<Record<string, unknown>>): Record<string, unknown> =>
    Object.fromEntries(
        Object.entries(states).flatMap(([id, val]) => [
            [`${id}.val`, val],
            [`${id}.ts`, BEFORE],
            [`${id}.lc`, BEFORE],
        ]),
    );

/** The Start-Anordnung's content: Zeitpunkte with a Bezeichnung, a writable Aktiv and the pills. */
const points = (write = true): Record<string, unknown> => ({
    art: 'zeitpunkte',
    bezeichnung: 'Besuch',
    von: VON,
    vonObject: { _id: VON, type: 'number', write },
    vonForm: 'timestamp',
    bis: BIS,
    bisObject: { _id: BIS, type: 'number', write },
    bisForm: 'timestamp',
    aktiv: AKTIV,
    aktivObject: { _id: AKTIV, type: 'boolean', write },
});
const VALUES = reported({
    [VON]: Date.parse('2026-09-05T08:00:00Z'),
    [BIS]: Date.parse('2026-09-06T08:00:00Z'),
    [AKTIV]: true,
});

/** The box of the scene for a content of a size: the standard Inhaltsabstand (12 px a side) around it. */
const around = (width: number, height: number): { width: number; height: number } => ({
    width: width + 24,
    height: height + 24,
});

/** The content area every dialog reports. */
let dialogBox = { width: 348, height: 600 };
installDialogBoxObserver({ box: () => dialogBox });

const mount = (scene: DateTimeScene): Promise<MountedDateTimeWidget> =>
    mountDateTimeWidget(DateTimePeriodCollectionWidget, { textWidths: PERIOD_TEXT_WIDTHS, ...scene });

const stageOf = (widget: MountedDateTimeWidget): string | null | undefined =>
    widget.container.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage');
const dialogs = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('[role="dialog"]')];
const click = (element: Element | null | undefined): Promise<void> =>
    act(async () => {
        if (!element) {
            throw new Error('nothing to click');
        }
        (element as HTMLElement).click();
        await Promise.resolve();
    });
/** Presses Escape in a dialog and lets its exit transition run out. */
const escapeIn = async (dialog: HTMLElement): Promise<void> => {
    await act(async () => {
        dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
        await vi.advanceTimersByTimeAsync(400);
    });
};
const tapSurface = (widget: MountedDateTimeWidget): HTMLElement | null =>
    widget.container.querySelector('[aria-haspopup="dialog"]');

beforeEach(() => {
    setDeviceClock();
    dialogBox = { width: 348, height: 600 };
});

describe('Voll', () => {
    it('reaches the 320-px grid section (272 px inside) with the fields stacked', async () => {
        const widget = await mount({ data: points(), values: VALUES, box: around(272, 600) });

        expect(stageOf(widget)).toBe('voll');
        expect(widget.container.querySelector('[data-period-fields]')?.getAttribute('data-period-fields')).toBe(
            'stacked',
        );
        expect(widget.container.querySelector('[role="switch"]')).not.toBeNull();
    });

    it('carries the controls and has no dialog: no open button, no tap surface', async () => {
        const widget = await mount({ data: points(), values: VALUES });

        expect(stageOf(widget)).toBe('voll');
        expect(widget.container.querySelectorAll('button[data-period-field]')).toHaveLength(2);
        expect(tapSurface(widget)).toBeNull();
    });
});

describe('Einfach and the tile', () => {
    it('only show; the whole surface opens the Mini-Dialog, which shows Voll', async () => {
        const widget = await mount({ data: { ...points(), ansicht: 'einfach' }, values: VALUES });

        expect(stageOf(widget)).toBe('einfach');
        expect(widget.container.querySelector('button[data-period-field]')).toBeNull();
        expect(widget.container.querySelector('[role="switch"]')).toBeNull();
        expect(widget.container.querySelector('[data-widget-family-pill]')).toBeNull();
        expect(tapSurface(widget)?.getAttribute('aria-label')).toBe('datetime_zeitraum_oeffnen');

        await click(tapSurface(widget));
        expect(dialogs()[0].querySelectorAll('button[data-period-field]')).toHaveLength(2);
    });

    it('have no dialog when nothing can be written, while everything shows', async () => {
        const all = await mount({ data: { ...points(false), ansicht: 'einfach' }, values: VALUES });
        const less = await mount({ data: points(false), values: VALUES, box: around(200, 70) });

        expect(stageOf(all)).toBe('einfach');
        expect(tapSurface(all)).toBeNull();
        expect(tapSurface(less)).not.toBeNull();
    });

    it('open tile → Mini-Dialog → Stellfläche; Escape closes only the top', async () => {
        const widget = await mount({ data: points(), values: VALUES, box: { width: 140, height: 50 } });
        expect(stageOf(widget)).toBe('mini');

        await click(tapSurface(widget));
        expect(dialogs()).toHaveLength(1);
        await click(dialogs()[0].querySelector('[data-period-field="von"]'));
        expect(dialogs()).toHaveLength(2);
        expect(dialogs()[1].querySelector('[data-period-head]')).not.toBeNull();

        await escapeIn(dialogs()[1]);
        expect(dialogs()).toHaveLength(1);
        expect(dialogs()[0].querySelector('[data-period-field="von"]')).not.toBeNull();
    });
});

describe('over a stage change', () => {
    it('keeps the Stellfläche and its Offene Eingabe; the focus goes to the tap surface when the field is gone', async () => {
        const widget = await mount({ data: points(), values: VALUES });
        await click(widget.container.querySelector('[data-period-field="bis"]'));
        // A day before Von with Bis pressed: a new Von past nothing — make Bis lie before Von instead.
        await click(dialogs()[0].querySelector('[data-period-head="von"]'));
        await click(dialogs()[0].querySelector('[data-sheet-day="2026-09-20"]'));
        expect(dialogs()[0].querySelector('[data-period-head="von"]')?.getAttribute('data-period-head-state')).toBe(
            'open',
        );

        await widget.update({ box: { width: 140, height: 50 } });
        expect(stageOf(widget)).toBe('mini');
        expect(dialogs()).toHaveLength(1);
        expect(dialogs()[0].querySelector('[data-period-head="von"]')?.getAttribute('data-period-head-state')).toBe(
            'open',
        );
        expect(widget.writes).toEqual([]);

        await escapeIn(dialogs()[0]);
        expect(dialogs()).toHaveLength(0);
        expect(document.activeElement).toBe(tapSurface(widget));
    });
});

describe('the Stellmeldung', () => {
    it('takes the place of the Von–Bis text in Einfach without the second part, and the size stays', async () => {
        const box = around(400, 80);
        const readable = await mount({ data: points(), values: VALUES, box });
        const unreadable = await mount({
            data: points(),
            values: { ...VALUES, ...reported({ [VON]: 'bald' }) },
            box,
        });

        expect(stageOf(unreadable)).toBe('einfach');
        expect(seenText(unreadable.container.querySelector('[data-period-span]'))).toBe(
            'datetime_ursache_von_unlesbar',
        );
        const font = (widget: MountedDateTimeWidget): string =>
            getComputedStyle(widget.container.querySelector('[data-period-lage] > *')!).fontSize;
        expect(font(unreadable)).toBe(font(readable));
    });
});

describe('the Platzhinweis', () => {
    it('names the fields and the switch the Ansicht leaves out, never bar and pills', async () => {
        const note = panelNote(DateTimePeriodCollectionWidget, 'platzZeitraum');
        await mount({ data: { ...points(), ansicht: 'einfach' }, values: VALUES, editMode: true });

        expect(note()).toBe(
            'datetime_platz_ansicht(widget_family_ansicht_einfach|datetime_stellwert_aktiv, datetime_platz_felder)',
        );
    });

    it('names what the size leaves out', async () => {
        const note = panelNote(DateTimePeriodCollectionWidget, 'platzZeitraum');
        await mount({ data: points(), values: VALUES, box: { width: 140, height: 50 }, editMode: true });

        expect(note()).toBe(
            'datetime_platz_groesse(datetime_bezeichnung, datetime_stellwert_aktiv, datetime_platz_felder, datetime_platz_lage_zweiter_teil)',
        );
    });

    it('names the Stellwerte that cannot be written, not those chosen to be only shown', async () => {
        const note = panelNote(DateTimePeriodCollectionWidget, 'platzZeitraum');
        await mount({ data: points(false), values: VALUES, editMode: true });
        expect(note()).toBe(
            'datetime_platz_nur_angezeigt(datetime_stellwert_von, datetime_stellwert_bis, datetime_stellwert_aktiv)',
        );

        const chosen = panelNote(DateTimePeriodCollectionWidget, 'platzZeitraum');
        await mount({ data: { ...points(), onlyDisplay: true }, values: VALUES, editMode: true });
        expect(chosen()).toBeUndefined();
    });

    it.each<[string, unknown, Record<string, unknown>]>([
        ['set', true, {}],
        ['bound, as the text the host hands', 'true', { onlyDisplay: '{0_userdata.0.anzeige}' }],
    ])(
        'names no Stellwert that cannot be written while „Nur anzeigen“ is %s (ADR-0143 no. 3)',
        async (_case, onlyDisplay, stored) => {
            const note = panelNote(DateTimePeriodCollectionWidget, 'platzZeitraum');
            await mount({ data: { ...points(false), onlyDisplay }, stored, values: VALUES, editMode: true });

            expect(note()).toBeUndefined();
        },
    );
});

describe('the size of the Stellfläche', () => {
    it('of Tageszeiten counts the Wochentag keys in the rows it draws them in (4 + 3 at 348 px)', async () => {
        const T = `${P}.zeitraum.nacht`;
        const widget = await mount({
            data: {
                art: 'tageszeiten',
                von: `${T}.von`,
                vonObject: { _id: `${T}.von`, type: 'string', write: true },
                vonForm: 'HH:mm',
                bis: `${T}.bis`,
                bisObject: { _id: `${T}.bis`, type: 'string', write: true },
                bisForm: 'HH:mm',
                wochentage: `${T}.wochentage`,
                wochentageObject: { _id: `${T}.wochentage`, type: 'string', write: true },
            },
            values: reported({ [`${T}.von`]: '22:00', [`${T}.bis`]: '06:00', [`${T}.wochentage`]: '[1,2,3,4,5]' }),
        });
        await click(widget.container.querySelector('[data-period-field="von"]'));

        // The content: a Steller with its caption 151.2, the keys in two rows 96, the pills 44, the hint line 40 and
        // three gaps of 8 px — 355.2 px, and the Inhaltsabstand of 12 px below.
        expect(getComputedStyle(dialogs()[0].querySelector('[data-widget-family-dialog-box]')!).height).toBe('367.2px');
    });

    const openVon = async (): Promise<HTMLElement> => {
        const widget = await mount({ data: points(), values: VALUES });
        await click(widget.container.querySelector('[data-period-field="von"]'));
        return dialogs()[0];
    };

    it('stands the sheet left of heads, Steller, pills and hint line in an area wider than tall', async () => {
        dialogBox = { width: 620, height: 300 };
        const setting = await openVon();

        expect(setting.querySelector('[data-period-setting]')?.getAttribute('data-period-setting')).toBe('beside');
        expect(setting.querySelector('[data-month-sheet]')).not.toBeNull();
        expect(setting.querySelector('[data-widget-family-scroll]')).toBeNull();
    });

    it('stays below each other in an area wider than tall that holds no sheet beside the column', async () => {
        dialogBox = { width: 520, height: 300 };
        const setting = await openVon();

        expect(setting.querySelector('[data-period-setting]')?.getAttribute('data-period-setting')).toBe('stacked');
    });

    it('stands everything below each other otherwise, and scrolls below the sheet’s lower bound', async () => {
        dialogBox = { width: 348, height: 400 };
        const setting = await openVon();

        expect(setting.querySelector('[data-period-setting]')?.getAttribute('data-period-setting')).toBe('stacked');
        expect(setting.querySelector('[data-widget-family-scroll]')).not.toBeNull();
    });

    it('opens with the sheet left on a phone held sideways, below each other on a tall screen', async () => {
        const { innerWidth, innerHeight } = window;
        try {
            Object.assign(window, { innerWidth: 844, innerHeight: 390 });
            const wide = await openVon();
            // The sheet 280, a gap of 8, the column 340 with both heads side by side, the Inhaltsabstand on both sides.
            expect(getComputedStyle(wide).width).toBe('652px');
            await escapeIn(wide);

            Object.assign(window, { innerWidth: 390, innerHeight: 844 });
            const tall = await openVon();
            expect(getComputedStyle(tall).width).toBe('372px');
        } finally {
            Object.assign(window, { innerWidth, innerHeight });
        }
    });
});

describe('in the Mini-Dialog', () => {
    /** What a screen reader hears of the live regions: none that lies under `aria-hidden`. */
    const heard = (): string =>
        [...document.querySelectorAll('[aria-live]')]
            .filter(region => !region.closest('[aria-hidden="true"]'))
            .map(region => region.textContent ?? '')
            .join(' | ');

    it('says „Not saved“ where a screen reader hears it: the dialog hides the rest of the page', async () => {
        const widget = await mount({
            data: points(),
            values: VALUES,
            box: { width: 140, height: 50 },
            answers: { [AKTIV]: 'rejected' },
        });
        await click(tapSurface(widget));
        await click(dialogs()[0]?.querySelector('[role="switch"]'));
        await act(async () => {
            await vi.advanceTimersByTimeAsync(10);
        });

        expect(heard()).toContain('datetime_stellmeldung_nicht_gespeichert');
    });
});
