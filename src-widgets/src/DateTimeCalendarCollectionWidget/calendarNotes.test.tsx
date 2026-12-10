/**
 * The Kalender's panel note under its date (ADR-0142 no. 9, ADR-0143): a form that does not fit a Kalendertag or the
 * data point at once, an unreadable value after the five seconds, a missing data point mildly; empty and „nicht
 * gespeichert“ say nothing, nor does a multi-selection. The help texts of `ansicht` — the Kalender's sheet stays
 * operable in „Einfach“ — and of `onlyDisplay`.
 *
 * @module DateTimeCalendarCollectionWidget/calendarNotes.test
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { mountCalendar } from '../lib/testing/calendarScene';
import type { DateTimeScene } from '../lib/testing/dateTimeScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { panelNote } from '../lib/testing/panelNote';
import { SIMULATED_STELLWERT_IDS } from '../lib/testing/simulatedStellwerte';
import DateTimeCalendarCollectionWidget from './DateTimeCalendarCollectionWidget';

const { datum: DATUM } = SIMULATED_STELLWERT_IDS.kalender;
const BEFORE = PRUEFMOMENT - 60_000;

beforeEach(() => setDeviceClock());

afterEach(() => {
    document.body.innerHTML = '';
});

const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

/** A Kalender on the canvas of the editor, its date in a form and type; a value left out reports nothing. */
const bound = (form: string, type: string, ...value: unknown[]): DateTimeScene => ({
    editMode: true,
    data: { datum: DATUM, datumObject: { _id: DATUM, type, write: true }, datumForm: form },
    values: value.length ? { [`${DATUM}.val`]: value[0], [`${DATUM}.ts`]: BEFORE, [`${DATUM}.lc`]: BEFORE } : {},
});

const noteOf = (selected?: string[]): (() => string | undefined) =>
    panelNote(DateTimeCalendarCollectionWidget, 'datum', selected);

const line = (why: string): string => `datetime_ausfall_zeile(datetime_stellwert_datum|${why})`;

describe('the note under the date', () => {
    it.each<[string, string, string, string]>([
        [
            'a form of a Tageszeit',
            'HH:mm',
            'string',
            'datetime_ausfall_form_passt_nicht(HH:mm|datetime_stellwert_datum)',
        ],
        ['the form tag on a text state', 'tag', 'string', 'datetime_ausfall_form_typ(tag|string)'],
        ['a pattern on a number state', 'YYYY-MM-DD', 'number', 'datetime_ausfall_form_typ(YYYY-MM-DD|number)'],
        ['a form this version does not know', 'Datum', 'string', 'datetime_ausfall_eintrag_unbekannt(Datum)'],
    ])('says at once that %s does not fit, and that nothing is written', async (_case, form, type, why) => {
        const note = noteOf();
        await mountCalendar(bound(form, type, '2026-09-06'));

        expect(note()).toBe(line(why));
    });

    it('names an unreadable value after the five seconds', async () => {
        const note = noteOf();
        await mountCalendar(bound('YYYY-MM-DD', 'string', 'bald'));
        await pass(4_900);
        expect(note()).toBeUndefined();
        await pass(100);

        expect(note()).toBe(line('datetime_ausfall_eintrag_form(bald|YYYY-MM-DD)'));
    });

    it('names a missing data point mildly, and nothing for an empty one or a value that reads', async () => {
        const missing = noteOf();
        await mountCalendar(bound('YYYY-MM-DD', 'string'));
        await pass(5_000);
        expect(missing()).toBe(line('datetime_ausfall_stellwert_fehlt'));
        document.body.innerHTML = '';

        for (const value of [null, '2026-09-06']) {
            const quiet = noteOf();
            await mountCalendar(bound('YYYY-MM-DD', 'string', value));
            await pass(6_000);
            expect(quiet()).toBeUndefined();
            document.body.innerHTML = '';
        }
    });

    it('says nothing under a multi-selection', async () => {
        const note = noteOf(['w000001', 'w000002']);
        await mountCalendar(bound('HH:mm', 'string', '2026-09-06'));

        expect(note()).toBeUndefined();
    });
});

describe('the help texts of the Kalender', () => {
    const fieldOf = (name: string): { tooltip?: unknown } | undefined =>
        DateTimeCalendarCollectionWidget.getWidgetInfo()
            .visAttrs.flatMap(group => group.fields)
            .find(field => field.name === name) as { tooltip?: unknown } | undefined;

    it('tell that the sheet stays operable in „Einfach“, the rest in the Mini-Dialog, and that „Nur anzeigen“ locks there too', () => {
        expect(fieldOf('ansicht')?.tooltip).toBe('datetime_ansicht_tooltip_kalender');
        expect(fieldOf('onlyDisplay')?.tooltip).toBe('datetime_nur_anzeigen_tooltip');
    });
});
