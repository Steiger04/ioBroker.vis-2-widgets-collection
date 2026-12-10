/**
 * The Platzhinweis of the Weltzeit: what the attribute panel says at the end of the group of Orte about what is set up
 * but not to be seen, and why — its size, its Ansicht, a zone without a principal place.
 *
 * @module DateTimeWorldClockCollectionWidget/worldClockPlaceNotes.test
 */
import { beforeEach, describe, expect, it } from 'vitest';

import type { DateTimeScene, MountedDateTimeWidget } from '../lib/testing/dateTimeScene';
import { setDeviceClock } from '../lib/testing/deviceClock';
import { installDialogBoxObserver } from '../lib/testing/dialogBoxObserver';
import { panelNote } from '../lib/testing/panelNote';
import { NARROW_WORLD_CLOCK_WIDTHS } from '../lib/testing/worldClockTextWidths';
import { mountWorldClock } from '../lib/testing/worldClockScene';
import DateTimeWorldClockCollectionWidget from './DateTimeWorldClockCollectionWidget';

installDialogBoxObserver({ box: () => ({ width: 280, height: 312 }) });

beforeEach(() => setDeviceClock());

/** Four Orte: the own time, Tokio, New York, Kathmandu; without an Inhaltsabstand. */
const FOUR = {
    ortAnzahl: 4,
    zeitzone2: 'Asia/Tokyo',
    zeitzone3: 'America/New_York',
    zeitzone4: 'Asia/Kathmandu',
    inhaltsabstand: 0,
};

const LARGE = { width: 640, height: 700 };

const noteOn = (): (() => string | undefined) => panelNote(DateTimeWorldClockCollectionWidget, 'platzOrte');

/** A Weltzeit on the canvas of the editor, with narrow letters. */
const mountEdited = (scene: DateTimeScene): Promise<MountedDateTimeWidget> =>
    mountWorldClock({ data: FOUR, textWidths: NARROW_WORLD_CLOCK_WIDTHS, ...scene, editMode: true });

describe('the note on the Orte', () => {
    it.each<[string, DateTimeScene, string]>([
        [
            'names the Tagesleiste in the canvas strip',
            { box: { width: 436, height: 96 } },
            'datetime_platz_groesse(datetime_tagesleiste)',
        ],
        [
            'names Unterzeile and Tagesleiste where every Ort keeps its Kernzeile',
            { box: { width: 110, height: 110 } },
            'datetime_platz_groesse(datetime_unterzeile, datetime_tagesleiste)',
        ],
        [
            'counts the Orte the tile leaves out',
            { box: { width: 40, height: 30 } },
            'datetime_platz_groesse(datetime_platz_orte(3|4), datetime_unterzeile, datetime_tagesleiste)',
        ],
        [
            'names what `ansicht` `einfach` leaves out by the Ansicht',
            { data: { ...FOUR, ansicht: 'einfach' }, box: { width: 900, height: 1200 } },
            'datetime_platz_ansicht(widget_family_ansicht_einfach|datetime_unterzeile, datetime_tagesleiste)',
        ],
    ])('%s', async (_case, scene, text) => {
        const note = noteOn();
        await mountEdited(scene);

        expect(note()).toBe(text);
    });

    it('says nothing where everything stands, nor without Orte', async () => {
        const note = noteOn();
        const { update } = await mountEdited({ box: LARGE });
        expect(note()).toBeUndefined();

        await update({ data: { ...FOUR, ortAnzahl: 0 }, box: { width: 40, height: 30 } });
        expect(note()).toBeUndefined();
    });
});

describe('the note on a zone without a principal place', () => {
    const WITHOUT = { ...FOUR, zeitzone2: 'UTC', zeitzone3: 'Etc/GMT+5', bezeichnung3: 'Bauer' };

    it('names the Orte that have no day and no night, by number and name', async () => {
        const note = noteOn();
        await mountEdited({ data: WITHOUT, box: LARGE });

        expect(note()).toBe('datetime_platz_ohne_hauptort(datetime_ort_benannt(2|UTC), datetime_ort_benannt(3|Bauer))');
    });

    it('says it after what the box leaves out', async () => {
        const note = noteOn();
        await mountEdited({ data: WITHOUT, box: { width: 436, height: 96 } });

        expect(note()).toBe(
            'datetime_platz_groesse(datetime_tagesleiste) datetime_platz_ohne_hauptort(datetime_ort_benannt(2|UTC), datetime_ort_benannt(3|Bauer))',
        );
    });

    it('says it while only `nachtsAbdunkeln` is on, and not while both are off', async () => {
        const note = noteOn();
        const { update } = await mountEdited({ data: { ...WITHOUT, tagesleisteZeigen: false }, box: LARGE });
        expect(note()).toBe('datetime_platz_ohne_hauptort(datetime_ort_benannt(2|UTC), datetime_ort_benannt(3|Bauer))');

        await update({ data: { ...WITHOUT, tagesleisteZeigen: false, nachtsAbdunkeln: false } });
        expect(note()).toBeUndefined();
    });

    it('names an Ort without a zone of its own by the widget’s zone, as its line does', async () => {
        const note = noteOn();
        const { container } = await mountEdited({ data: { ...FOUR, zeitzone: 'Etc/UTC' }, box: LARGE });

        expect(container.querySelector('[data-datetime-place="1"] [data-datetime-place-name]')?.textContent).toBe(
            'UTC',
        );
        expect(note()).toBe('datetime_platz_ohne_hauptort(datetime_ort_benannt(1|UTC))');
    });

    it('says nothing of a zone the browser does not know, nor while the widget’s zone loads', async () => {
        const note = noteOn();
        const { update } = await mountEdited({ data: { ...FOUR, zeitzone2: 'Mars/Olympus_Mons' }, box: LARGE });
        expect(note()).toBeUndefined();

        await update({ data: { ...FOUR, zeitzone: '' }, stored: { zeitzone: '{zeit-datum.zone}' } });
        expect(note()).toBeUndefined();
    });
});
