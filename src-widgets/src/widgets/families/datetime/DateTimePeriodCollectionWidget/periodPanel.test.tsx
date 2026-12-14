/**
 * The Zeitraum's panel notes per Stellwert (ADR-0142 no. 9, ADR-0143): Von and Bis by the Art — a form that does not
 * fit the Art or the data point at once, an Art this version does not know, an unreadable value after the five
 * seconds, a missing data point mildly —, the Wochentage of Tageszeiten and Aktiv as in the Wecker, with „Beim Ändern
 * einschalten“. At most one statement per line; the help texts of `ansicht` and `onlyDisplay`.
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/periodPanel.test
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { mountDateTimeWidget, type DateTimeScene } from '@/testing/dateTimeScene';
import { PRUEFMOMENT, setDeviceClock } from '@/testing/deviceClock';
import { panelNote } from '@/testing/panelNote';
import DateTimePeriodCollectionWidget from './DateTimePeriodCollectionWidget';

const P = '0_userdata.0.collection-test-states.zeit-datum';
const VON = `${P}.zeitraum.von`;
const BIS = `${P}.zeitraum.bis`;
const TAGE = `${P}.zeitraum.wochentage`;
const AKTIV = `${P}.zeitraum.aktiv`;
const BEFORE = PRUEFMOMENT - 60_000;

beforeEach(() => setDeviceClock());

afterEach(() => {
    document.body.innerHTML = '';
});

const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

/** The reported states: each value with its `ts` and `lc`; a state left out reports nothing. */
const reported = (states: Readonly<Record<string, unknown>>): Record<string, unknown> =>
    Object.fromEntries(
        Object.entries(states).flatMap(([id, val]) => [
            [`${id}.val`, val],
            [`${id}.ts`, BEFORE],
            [`${id}.lc`, BEFORE],
        ]),
    );

/** A Zeitraum on the canvas of the editor: Von and Bis of an Art in a form and type, reporting these values. */
const period = (
    art: string,
    [vonForm, bisForm]: readonly [string, string],
    type: string,
    values: Readonly<Record<string, unknown>>,
    data: Record<string, unknown> = {},
): DateTimeScene => ({
    editMode: true,
    data: {
        art,
        von: VON,
        vonObject: { _id: VON, type, write: true },
        vonForm,
        bis: BIS,
        bisObject: { _id: BIS, type, write: true },
        bisForm,
        ...data,
    },
    values: reported(values),
});

const mount = (scene: DateTimeScene): ReturnType<typeof mountDateTimeWidget> =>
    mountDateTimeWidget(DateTimePeriodCollectionWidget, scene);

/** What the panel says under a Stellwert. */
const noteOf = (about: string, selected?: string[]): (() => string | undefined) =>
    panelNote(DateTimePeriodCollectionWidget, about, selected);

/** A line of a note: the Stellwert, then why. */
const line = (name: string, why: string): string => `datetime_ausfall_zeile(datetime_stellwert_${name}|${why})`;

describe('the notes under Von and Bis', () => {
    it('say at once that a form does not fit the Art, nothing is written', async () => {
        const von = noteOf('von');
        const bis = noteOf('bis');
        await mount(period('kalendertage', ['HH:mm', 'YYYY-MM-DD'], 'string', { [VON]: '10:00', [BIS]: '2026-09-05' }));

        expect(von()).toBe(line('von', 'datetime_ausfall_form_passt_nicht(HH:mm|datetime_zeitraum_art_kalendertage)'));
        expect(bis()).toBeUndefined();
    });

    it('say at once that a form does not fit the data point', async () => {
        const bis = noteOf('bis');
        await mount(
            period('kalendertage', ['YYYY-MM-DD', 'tag'], 'string', { [VON]: '2026-09-03', [BIS]: '2026-09-05' }),
        );

        expect(bis()).toBe(line('bis', 'datetime_ausfall_form_typ(tag|string)'));
    });

    it('say at once that this version does not know the stored Art', async () => {
        const von = noteOf('von');
        const bis = noteOf('bis');
        await mount(
            period('jahre', ['YYYY-MM-DD', 'YYYY-MM-DD'], 'string', { [VON]: '2026-09-03', [BIS]: '2026-09-05' }),
        );

        expect(von()).toBe(line('von', 'datetime_ausfall_eintrag_unbekannt(jahre)'));
        expect(bis()).toBe(line('bis', 'datetime_ausfall_eintrag_unbekannt(jahre)'));
    });

    it('name an unreadable value after the five seconds', async () => {
        const von = noteOf('von');
        await mount(
            period('zeitpunkte', ['iso', 'iso'], 'string', { [VON]: 'gestern', [BIS]: '2026-09-04T15:00:00Z' }),
        );
        await pass(4_900);
        expect(von()).toBeUndefined();
        await pass(100);

        expect(von()).toBe(line('von', 'datetime_ausfall_eintrag_form(gestern|iso)'));
    });

    it('name a missing data point mildly, and nothing for an empty one', async () => {
        const von = noteOf('von');
        const bis = noteOf('bis');
        await mount(period('tageszeiten', ['HH:mm', 'HH:mm'], 'string', { [BIS]: null }));
        await pass(5_000);

        expect(von()).toBe(line('von', 'datetime_ausfall_stellwert_fehlt'));
        expect(bis()).toBeUndefined();
    });

    it('say nothing under a multi-selection', async () => {
        const von = noteOf('von', ['w000001', 'w000002']);
        await mount(period('jahre', ['YYYY-MM-DD', 'YYYY-MM-DD'], 'string', {}));

        expect(von()).toBeUndefined();
    });
});

describe('the notes under the Wochentage and Aktiv', () => {
    const times = (more: Record<string, unknown>, values: Record<string, unknown>, data = {}): DateTimeScene =>
        period(
            'tageszeiten',
            ['HH:mm', 'HH:mm'],
            'string',
            { [VON]: '22:00', [BIS]: '06:00', ...values },
            {
                ...more,
                ...data,
            },
        );

    it('name Wochentage on a number state at once, and ones that are no list after the five seconds', async () => {
        const typed = noteOf('wochentage');
        await mount(
            times({ wochentage: TAGE, wochentageObject: { _id: TAGE, type: 'number', write: true } }, { [TAGE]: 31 }),
        );
        expect(typed()).toBe(line('wochentage', 'datetime_ausfall_typ_wochentage(number)'));
        document.body.innerHTML = '';

        const unreadable = noteOf('wochentage');
        await mount(
            times(
                { wochentage: TAGE, wochentageObject: { _id: TAGE, type: 'string', write: true } },
                { [TAGE]: 'Mo-Fr' },
            ),
        );
        await pass(5_000);
        expect(unreadable()).toBe(line('wochentage', 'datetime_ausfall_wochentage_unlesbar(Mo-Fr)'));
    });

    it('name an Aktiv that takes no truth value, and „Beim Ändern einschalten“ without one that can be written', async () => {
        const typed = noteOf('aktiv');
        await mount(
            times({ aktiv: AKTIV, aktivObject: { _id: AKTIV, type: 'string', write: true } }, { [AKTIV]: 'an' }),
        );
        expect(typed()).toBe(line('aktiv', 'datetime_ausfall_typ_aktiv(string)'));
        document.body.innerHTML = '';

        const switching = noteOf('aktiv');
        await mount(
            times(
                { aktiv: AKTIV, aktivObject: { _id: AKTIV, type: 'boolean', write: false } },
                { [AKTIV]: false },
                {
                    beimAendernEinschalten: true,
                },
            ),
        );
        expect(switching()).toBe('datetime_ausfall_einschalten');
    });
});

describe('the help texts of the Zeitraum', () => {
    const fieldOf = (name: string): { tooltip?: unknown } | undefined =>
        DateTimePeriodCollectionWidget.getWidgetInfo()
            .visAttrs.flatMap(group => group.fields)
            .find(field => field.name === name) as { tooltip?: unknown } | undefined;

    it('tell that „Einfach“ only shows and is set in the Mini-Dialog, and that „Nur anzeigen“ locks there too', () => {
        expect(fieldOf('ansicht')?.tooltip).toBe('datetime_ansicht_tooltip');
        expect(fieldOf('onlyDisplay')?.tooltip).toBe('datetime_nur_anzeigen_tooltip');
    });
});
