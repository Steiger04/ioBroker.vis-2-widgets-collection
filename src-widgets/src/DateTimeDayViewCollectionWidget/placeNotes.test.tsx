/**
 * The Platzhinweise: what the attribute panel says about what is switched on but not to be seen.
 *
 * @module DateTimeDayViewCollectionWidget/placeNotes.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';

import { APPOINTMENTS_ID, HOLIDAY_IDS } from '../lib/testing/calendarSource';
import { setDeviceClock } from '../lib/testing/deviceClock';
import { installDialogBoxObserver } from '../lib/testing/dialogBoxObserver';
import { mountDayView, type DayViewScene, type MountedDayView } from '../lib/testing/dayViewScene';
import { panelNote } from '../lib/testing/panelNote';
import { I18N_PREFIX } from '../lib/translate';
import DateTimeDayViewCollectionWidget from './DateTimeDayViewCollectionWidget';

installDialogBoxObserver({ box: () => ({ width: 352, height: 380 }) });

beforeEach(() => setDeviceClock());

const noteOn = (about: string): (() => string | undefined) => panelNote(DateTimeDayViewCollectionWidget, about);

/** A Tagesblick on the canvas of the editor. */
const mountEdited = (scene: DayViewScene): Promise<MountedDayView> => mountDayView({ ...scene, editMode: true });

describe('the note on the sky', () => {
    const himmel = { sonnendarstellung: 'himmel' };

    it.each<[string, DayViewScene['data'], string | undefined]>([
        ['on a background of its own', { background: '#00aa00' }, 'datetime_platz_hintergrund'],
        ['in a frame of its own colour', { frameBackground: '#00aa00' }, 'datetime_platz_hintergrund'],
        ['without the card', { noCard: true }, 'datetime_platz_karte'],
        ['on the card', {}, undefined],
    ])('%s says: %s', async (_case, data, text) => {
        const note = noteOn('platzSonne');
        await mountEdited({ data: { ...himmel, ...data } });

        expect(note()).toBe(text);
    });
});

describe('the note on the sun without a Standort', () => {
    it.each([
        [undefined, 'datetime_sonnendarstellung_tageskurve'],
        ['himmelsband', 'datetime_sonnendarstellung_himmelsband'],
        ['himmel', 'datetime_sonnendarstellung_himmel'],
    ])('names what %s would show, but not while one types', async (sonnendarstellung, name) => {
        const note = noteOn('platzSonne');
        const { update } = await mountEdited({ system: {}, data: { sonnendarstellung } });
        expect(note()).toBeUndefined();

        act(() => void vi.advanceTimersByTime(5000));
        expect(note()).toBe(`datetime_platz_standort(${name}, datetime_sonnenzeiten)`);

        await update({ data: { sonnendarstellung, standortBreite: '52.5', standortLaenge: '13.4' } });
        expect(note()).toBeUndefined();
    });

    it('names it by the text of the choice, whose key the host prefixes in place', async () => {
        const { options } = DateTimeDayViewCollectionWidget.getWidgetInfo()
            .visAttrs.flatMap(group => group.fields as unknown as { name: string; options: { label: string }[] }[])
            .find(({ name }) => name === 'sonnendarstellung')!;
        const own = options[0].label;
        options[0].label = I18N_PREFIX + own;
        onTestFinished(() => void (options[0].label = own));
        const note = noteOn('platzSonne');
        await mountEdited({ system: {} });
        act(() => void vi.advanceTimersByTime(5000));

        expect(note()).toBe('datetime_platz_standort(datetime_sonnendarstellung_tageskurve, datetime_sonnenzeiten)');
    });

    it('is not there where no sun is wanted', async () => {
        const note = noteOn('platzSonne');
        await mountEdited({ system: {}, data: { sonnendarstellung: 'keine' } });
        act(() => void vi.advanceTimersByTime(5000));

        expect(note()).toBeUndefined();
    });
});

describe('the notes on what has no room', () => {
    /** A font as in `dayViewPlan.test`, whose thresholds these boxes lie beside. */
    const textWidths = {
        ...{ digit: 0.5, digitLeft: 0, digitRight: 0, colon: 0.2, period: 1.5 },
        ...{ date: 12, dateShort: 8, week: 3, sunTime: 3, polarDay: 5, whenDay: 6, whenTime: 6 },
    };
    /** The box that leaves the content so much room inside the Inhaltsabstand. */
    const around = (width: number, height: number): DayViewScene['box'] => ({ width: width + 24, height: height + 24 });
    const LISTS = { termine: APPOINTMENTS_ID, feiertagName: HOLIDAY_IDS.name, feiertagDatum: HOLIDAY_IDS.date };

    const notes = (): (() => (string | undefined)[]) => {
        const all = ['platzUhr', 'platzSonne', 'platzTermine'].map(noteOn);
        return () => all.map(note => note());
    };

    it('name in each group what its size costs, and follow the size', async () => {
        const said = notes();
        const { update } = await mountEdited({ data: LISTS, textWidths, box: around(272, 294) });
        expect(said()).toEqual([undefined, undefined, undefined]);

        // The open symbol takes the place of the moon.
        await update({ box: around(272, 270) });
        expect(said()).toEqual([
            'datetime_platz_groesse(datetime_mondphase)',
            undefined,
            'datetime_platz_groesse(datetime_platz_termine(1|3), datetime_feiertag)',
        ]);

        await update({ box: around(272, 147) });
        expect(said()).toEqual([
            'datetime_platz_groesse(datetime_kalenderwoche, datetime_mondphase)',
            'datetime_platz_groesse(datetime_sonnendarstellung_tageskurve, datetime_sonnenzeiten)',
            'datetime_platz_groesse(datetime_platz_termine(2|3), datetime_feiertag)',
        ]);

        // The tile keeps half the Inhaltsabstand.
        await update({ data: { ...LISTS, sekundenZeigen: true }, box: { width: 102, height: 35 } });
        expect(said()[0]).toBe(
            'datetime_platz_groesse(datetime_sekunden, datetime_datum, datetime_kalenderwoche, datetime_mondphase)',
        );
    });

    it('name the Ansicht where that is the reason, and the size for the rest', async () => {
        const said = notes();
        const data = { ...LISTS, ansicht: 'einfach' };
        const { update } = await mountEdited({ data, textWidths, box: around(1200, 900) });
        const inView = (names: string): string => `datetime_platz_ansicht(widget_family_ansicht_einfach|${names})`;
        expect(said()).toEqual([
            inView('datetime_kalenderwoche, datetime_mondphase'),
            undefined,
            inView('datetime_platz_termine(2|3), datetime_feiertag'),
        ]);

        // Its size alone would cost one appointment and the holiday.
        await update({ box: around(272, 270) });
        expect(said()[2]).toBe(
            `${inView('datetime_platz_termine(1|3)')} datetime_platz_groesse(datetime_platz_termine(1|3), datetime_feiertag)`,
        );
    });

    it('name the pattern where a shorter one had room', async () => {
        const note = noteOn('platzUhr');
        const data = { datumsformat: 'muster', datumsmuster: 'dddd, [den] D. MMMM YYYY' };
        const box = around(272, 400);
        const { update } = await mountEdited({ data, textWidths: { ...textWidths, date: 22 }, box });
        expect(note()).toBe('datetime_platz_muster(datetime_datum, datetime_kalenderwoche, datetime_mondphase)');

        // No date has room here.
        await update({ box: around(60, 20) });
        expect(note()).toBe('datetime_platz_groesse(datetime_datum, datetime_kalenderwoche, datetime_mondphase)');
    });
});

it('the Mini-Dialog, which shows everything, leaves the notes as they are', async () => {
    const note = noteOn('platzUhr');
    const { container } = await mountEdited({ box: { width: 100, height: 40 } });
    const said = note();
    expect(said).toContain('datetime_platz_groesse');

    act(() => container.querySelector('button')?.click());
    expect(document.querySelector('[role="dialog"] [data-datetime-date]')).not.toBeNull();
    expect(note()).toBe(said);
});
