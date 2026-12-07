/**
 * The Platzhinweis of the Zeitpunkte: what the attribute panel says at the end of the group of entries about what is
 * set up but not to be seen, and why — its size or its Ansicht. Not told: the Symbol, hidden entries, an empty list.
 *
 * @module DateTimePointsCollectionWidget/pointsPlaceNotes.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import type { DateTimeScene, MountedDateTimeWidget } from '../lib/testing/dateTimeScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { installDialogBoxObserver } from '../lib/testing/dialogBoxObserver';
import { panelNote } from '../lib/testing/panelNote';
import { mountPoints } from '../lib/testing/pointsScene';
import { NARROW_POINTS_WIDTHS } from '../lib/testing/pointsTextWidths';
import { reportedState } from '../lib/testing/reportedState';
import DateTimePointsCollectionWidget from './DateTimePointsCollectionWidget';

installDialogBoxObserver({ box: () => ({ width: 456, height: 600 }) });

beforeEach(() => setDeviceClock());

const MINUTE = 60_000;
const SYMBOL = `data:image/svg+xml;base64,${btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"/>')}`;

/** Five entries with Symbol, the third a Restdauer with Gesamtdauer; without an Inhaltsabstand. */
const FIVE: Record<string, unknown> = {
    eintragAnzahl: 5,
    inhaltsabstand: 0,
    ...Object.fromEntries(
        [1, 2, 3, 4, 5].flatMap(entry => [
            [`bezeichnung${entry}`, `Eintrag ${entry}`],
            [`datenpunkt${entry}`, `p.${entry}`],
            [`form${entry}`, 'timestamp'],
            [`symbol${entry}`, SYMBOL],
        ]),
    ),
    deutung3: 'restdauer',
    einheit3: 'min',
    gesamtdauer3: 'p.total',
};

const VALUES = {
    ...Object.fromEntries(
        [1, 2, 4, 5].flatMap(entry =>
            Object.entries(reportedState(`p.${entry}`, { val: PRUEFMOMENT + entry * 7 * MINUTE })),
        ),
    ),
    ...reportedState('p.3', { val: 30 }),
    ...reportedState('p.total', { val: 60 }),
};

const noteOn = (): (() => string | undefined) => panelNote(DateTimePointsCollectionWidget, 'platzEintraege');

/** Zeitpunkte on the canvas of the editor, with narrow letters. */
const mountEdited = (scene: DateTimeScene): Promise<MountedDateTimeWidget> =>
    mountPoints({ data: FIVE, values: VALUES, textWidths: NARROW_POINTS_WIDTHS, ...scene, editMode: true });

const rowsIn = (container: HTMLElement): number => container.querySelectorAll('[data-datetime-entry]').length;

describe('the note on the entries', () => {
    it('counts the entries gone from the end and names the Unterzeile and the Fortschritt the box has no room for', async () => {
        const note = noteOn();
        const { container } = await mountEdited({ box: { width: 272, height: 90 } });
        const shown = rowsIn(container);

        expect(shown).toBeLessThan(5);
        expect(container.querySelector('[data-datetime-subline], [data-datetime-progress]')).toBeNull();
        expect(note()).toBe(
            `datetime_platz_groesse(datetime_platz_eintraege(${5 - shown}|5), datetime_unterzeile, datetime_fortschritt)`,
        );
    });

    it('says the same of the tile, which shows one entry', async () => {
        const note = noteOn();
        await mountEdited({ box: { width: 110, height: 110 } });

        expect(note()).toBe(
            'datetime_platz_groesse(datetime_platz_eintraege(4|5), datetime_unterzeile, datetime_fortschritt)',
        );
    });

    it('names what `ansicht` `einfach` leaves out by the Ansicht', async () => {
        const note = noteOn();
        await mountEdited({ data: { ...FIVE, ansicht: 'einfach' }, box: { width: 1280, height: 900 } });

        expect(note()).toBe(
            'datetime_platz_ansicht(widget_family_ansicht_einfach|datetime_unterzeile, datetime_fortschritt)',
        );
    });

    it('says nothing where everything stands', async () => {
        const note = noteOn();
        await mountEdited({ box: { width: 640, height: 900 } });

        expect(note()).toBeUndefined();
    });

    it('says nothing of the Symbol', async () => {
        const note = noteOn();
        const widget = await mountEdited({ box: { width: 272, height: 900 } });
        // From high to low: the first box that is Voll without the Symbol.
        let height = 900;
        while (widget.container.querySelector('[data-datetime-symbol-room]') && height > 100) {
            height -= 4;
            await widget.update({ box: { width: 272, height } });
        }

        expect(
            widget.container.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage'),
        ).toBe('voll');
        expect(widget.container.querySelector('[data-datetime-symbol-room]')).toBeNull();
        expect(note()).toBeUndefined();
    });

    it('says nothing of an entry that hides', async () => {
        const note = noteOn();
        const { container } = await mountEdited({
            data: { ...FIVE, eintragAnzahl: 2, unterzeileZeigen: false, nachAblauf1: 'ausblenden' },
            values: { ...VALUES, ...reportedState('p.1', { val: PRUEFMOMENT - 5 * MINUTE }) },
            box: { width: 640, height: 400 },
        });

        expect(rowsIn(container)).toBe(1);
        expect(note()).toBeUndefined();
    });

    it('says nothing without entries, not even of the tile', async () => {
        const note = noteOn();
        const { update } = await mountEdited({ data: { ...FIVE, eintragAnzahl: 0 }, box: { width: 640, height: 400 } });
        expect(note()).toBeUndefined();

        await update({ box: { width: 40, height: 30 } });
        expect(note()).toBeUndefined();
    });

    it('is told by the widget alone: its opened Mini-Dialog, which shows everything, says nothing over it', async () => {
        const note = noteOn();
        const { container } = await mountEdited({ box: { width: 110, height: 110 } });
        const told = note();
        expect(told).toMatch(/^datetime_platz_groesse/);

        act(() => container.querySelector('button')?.click());
        expect(document.querySelectorAll('[role="dialog"] [data-datetime-entry]')).toHaveLength(5);
        expect(note()).toBe(told);
    });
});
