/**
 * The Platzhinweise of the Tagesring: what the attribute panel says about what is switched on but not to be seen,
 * and why — its size, its Ansicht, a long own pattern, a missing Standort.
 *
 * @module DateTimeDayRingCollectionWidget/ringPlaceNotes.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { APPOINTMENTS_ID } from '../lib/testing/calendarSource';
import { mountDayRing } from '../lib/testing/dayRingScene';
import type { DateTimeScene, MountedDateTimeWidget } from '../lib/testing/dateTimeScene';
import { setDeviceClock } from '../lib/testing/deviceClock';
import { installDialogBoxObserver } from '../lib/testing/dialogBoxObserver';
import { NARROW_RING_WIDTHS } from '../lib/testing/dayRingTextWidths';
import { panelNote } from '../lib/testing/panelNote';
import DateTimeDayRingCollectionWidget from './DateTimeDayRingCollectionWidget';

installDialogBoxObserver({ box: () => ({ width: 304, height: 436 }) });

beforeEach(() => setDeviceClock());

const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

const noteOn = (about: string): (() => string | undefined) => panelNote(DateTimeDayRingCollectionWidget, about);

/** Without an Inhaltsabstand: the box is what the plan reads. */
const BARE = { inhaltsabstand: 0 };
const SOURCE = { ...BARE, termine: APPOINTMENTS_ID };
const DIAL = { ...BARE, darstellung: 'zifferblatt' };

/** A Tagesring on the canvas of the editor, with narrow letters. */
const mountEdited = (scene: DateTimeScene): Promise<MountedDateTimeWidget> =>
    mountDayRing({ textWidths: NARROW_RING_WIDTHS, ...scene, editMode: true });

describe('the note on time and date', () => {
    it.each<[string, DateTimeScene, string]>([
        [
            'names the date of a tile',
            { data: { ...SOURCE, sekundenZeigen: true }, box: { width: 110, height: 110 } },
            'datetime_platz_groesse(datetime_datum)',
        ],
        [
            'names date and seconds of the least tile',
            { data: { ...SOURCE, sekundenZeigen: true }, box: { width: 90, height: 90 } },
            'datetime_platz_groesse(datetime_sekunden, datetime_datum)',
        ],
        [
            'names the date of a clock face in Einfach by its Ansicht',
            { data: { ...DIAL, ansicht: 'einfach' }, box: { width: 400, height: 400 } },
            'datetime_platz_ansicht(widget_family_ansicht_einfach|datetime_datum)',
        ],
        [
            'names the date of a clock face too small for it',
            { data: DIAL, box: { width: 110, height: 110 } },
            'datetime_platz_groesse(datetime_datum)',
        ],
        [
            'names a date that is too long by its own pattern',
            {
                data: { ...BARE, datumsformat: 'muster', datumsmuster: '[Heute ist] dddd, D. MMMM YYYY' },
                box: { width: 400, height: 400 },
                textWidths: { ...NARROW_RING_WIDTHS, date: 40, dateShort: 40 },
            },
            'datetime_platz_muster(datetime_datum)',
        ],
    ])('%s', async (_case, scene, text) => {
        const note = noteOn('platzUhr');
        await mountEdited(scene);

        expect(note()).toBe(text);
    });

    it('says nothing where everything stands, nor of the hours, the numerals and the minute ticks', async () => {
        const note = noteOn('platzUhr');
        const { update } = await mountEdited({ data: SOURCE, box: { width: 400, height: 560 } });
        expect(note()).toBeUndefined();

        // A clock face of 84 px has neither numerals nor minute ticks.
        await update({ data: { ...DIAL, datumZeigen: false }, box: { width: 84, height: 84 } });
        expect(note()).toBeUndefined();
    });
});

it('is told by the widget alone: its opened Mini-Dialog, which shows everything, says nothing over it', async () => {
    const note = noteOn('platzUhr');
    const { container } = await mountEdited({ data: SOURCE, box: { width: 110, height: 110 } });
    expect(note()).toBe('datetime_platz_groesse(datetime_datum)');

    act(() => container.querySelector('button')?.click());
    expect(document.querySelector('[role="dialog"] [data-datetime-date]')).not.toBeNull();
    expect(note()).toBe('datetime_platz_groesse(datetime_datum)');
});

describe('the note on the sun', () => {
    const DAY_AND_NIGHT = 'datetime_tag_und_nacht_am_ring';

    it.each<[string, DateTimeScene, string]>([
        ['without a Standort in ioBroker', { data: BARE, system: {} }, `${DAY_AND_NIGHT}, datetime_sonnenzeiten`],
        [
            'without one, sunrise and sunset switched off',
            { data: { ...BARE, sonnenzeitenZeigen: false }, system: {} },
            DAY_AND_NIGHT,
        ],
        [
            'with one at the widget that cannot be used',
            { data: { ...BARE, standortBreite: '95', standortLaenge: '13' } },
            `${DAY_AND_NIGHT}, datetime_sonnenzeiten`,
        ],
    ])('names day and night on the ring %s, but not while one types', async (_case, scene, names) => {
        const note = noteOn('platzSonne');
        await mountEdited({ box: { width: 400, height: 400 }, ...scene });
        expect(note()).toBeUndefined();

        pass(5000);
        expect(note()).toBe(`datetime_platz_standort(${names})`);
    });

    it('names sunrise and sunset where the box has no room for them', async () => {
        const note = noteOn('platzSonne');
        await mountEdited({ data: BARE, box: { width: 160, height: 160 } });

        expect(note()).toBe('datetime_platz_groesse(datetime_sonnenzeiten)');
    });

    it('says nothing with a Standort where everything stands, nor for the clock face', async () => {
        const note = noteOn('platzSonne');
        const { update } = await mountEdited({ data: BARE, box: { width: 400, height: 400 } });
        pass(5000);
        expect(note()).toBeUndefined();

        await update({ data: DIAL, system: {}, box: { width: 110, height: 110 } });
        pass(5000);
        expect(note()).toBeUndefined();
    });
});

describe('the note on the appointments', () => {
    it.each<[string, DateTimeScene, string]>([
        [
            'counts the lines of the legend that have no room',
            { data: SOURCE, box: { width: 243, height: 243 } },
            'datetime_platz_groesse(datetime_platz_termine(1|3))',
        ],
        [
            'names the Terminbögen of a tile',
            { data: SOURCE, box: { width: 110, height: 110 } },
            'datetime_platz_groesse(datetime_platz_termine(3|3), datetime_terminboegen)',
        ],
        [
            'names the lines `ansicht` `einfach` cuts',
            { data: { ...SOURCE, ansicht: 'einfach' }, box: { width: 900, height: 1200 } },
            'datetime_platz_ansicht(widget_family_ansicht_einfach|datetime_platz_termine(2|3))',
        ],
    ])('%s', async (_case, scene, text) => {
        const note = noteOn('platzTermine');
        await mountEdited(scene);

        expect(note()).toBe(text);
    });

    it('says nothing without a legend of the lines, nor for the clock face', async () => {
        const note = noteOn('platzTermine');
        const { update } = await mountEdited({
            data: { ...SOURCE, legendeZeigen: false },
            box: { width: 243, height: 243 },
        });
        expect(note()).toBeUndefined();

        await update({ data: { ...SOURCE, darstellung: 'zifferblatt' }, box: { width: 110, height: 110 } });
        expect(note()).toBeUndefined();
    });
});
