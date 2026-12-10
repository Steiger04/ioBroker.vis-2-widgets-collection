/**
 * The Ausfallhinweise of the Zeitpunkte: what the attribute panel says, under the list, about an entry the widget on
 * the canvas cannot read, and what it says about the zone and the server — the widget tells it, the panel works
 * nothing out.
 *
 * @module DateTimePointsCollectionWidget/pointsOutageNotes.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { panelNote } from '../lib/testing/panelNote';
import { reportedState } from '../lib/testing/reportedState';
import { setWebServer } from '../lib/testing/webServer';

import type DateTimePointsCollectionWidget from './DateTimePointsCollectionWidget';
import type { DateTimeScene, mountDateTimeWidget as mountDateTimeWidgetOf } from '../lib/testing/dateTimeScene';

const MINUTE = 60_000;

let mountDateTimeWidget: typeof mountDateTimeWidgetOf;
let widgetType: typeof DateTimePointsCollectionWidget;

beforeEach(async () => {
    // A page just opened: nothing is known of the server yet.
    vi.resetModules();
    ({ mountDateTimeWidget } = await import('../lib/testing/dateTimeScene'));
    ({ default: widgetType } = await import('./DateTimePointsCollectionWidget'));
    setDeviceClock();
});

const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

/** A Zeitpunkte widget on the canvas of the editor. */
const mountEdited = (scene: DateTimeScene): ReturnType<typeof mountDateTimeWidgetOf> =>
    mountDateTimeWidget(widgetType, { ...scene, editMode: true });

/** What the panel says under the list of entries. */
const entriesNote = (selectedWidgets?: string[]): (() => string | undefined) =>
    panelNote(widgetType, 'eintraege', selectedWidgets);

/** The line of entry n without a name of its own. */
const line = (n: number, why: string): string => `datetime_ausfall_zeile(datetime_eintrag_n(${n})|${why})`;

/** Entry 1, reading the state `p.1`, with the given settings. */
const entry = (settings: Record<string, unknown>): Record<string, unknown> => ({
    eintragAnzahl: 1,
    datenpunkt1: 'p.1',
    ...settings,
});

const FORTY_FIVE = `${'abcdefghij'.repeat(4)}klmno`;

describe('the note on the entries', () => {
    it.each<[string, Record<string, unknown>, Record<string, unknown>, string]>([
        [
            'its value does not fit its form',
            { form1: 'iso' },
            { val: 'gestern' },
            'datetime_ausfall_eintrag_form(gestern|iso)',
        ],
        [
            'its value does not fit its pattern',
            { form1: 'HH:mm' },
            { val: '25:99' },
            'datetime_ausfall_eintrag_form(25:99|HH:mm)',
        ],
        [
            'a long value does not fit',
            { form1: 'timestamp' },
            { val: FORTY_FIVE },
            `datetime_ausfall_eintrag_form(${FORTY_FIVE.slice(0, 40)}…|timestamp)`,
        ],
        ['no form is chosen', {}, { val: '2026-09-04' }, 'datetime_ausfall_eintrag_ohne_form'],
        ['a Restdauer has no unit', { deutung1: 'restdauer' }, { val: 30 }, 'datetime_ausfall_eintrag_ohne_einheit'],
        [
            'a Restdauer does not read in its unit',
            { deutung1: 'restdauer', einheit1: 'min' },
            { val: 'bald' },
            'datetime_ausfall_eintrag_form(bald|min)',
        ],
        [
            'this version does not know the unit',
            { deutung1: 'restdauer', einheit1: 'tage' },
            { val: 3 },
            'datetime_ausfall_eintrag_unbekannt(tage)',
        ],
        [
            'this version does not know the form',
            { form1: 'unix' },
            { val: PRUEFMOMENT },
            'datetime_ausfall_eintrag_unbekannt(unix)',
        ],
        [
            'this version does not know the Deutung',
            { deutung1: 'dauer', form1: 'timestamp' },
            { val: PRUEFMOMENT },
            'datetime_ausfall_eintrag_unbekannt(dauer)',
        ],
        ['the comment is missing', { ausKommentar1: true }, { val: 1 }, 'datetime_ausfall_eintrag_kommentar'],
        [
            'the comment holds no point in time',
            { ausKommentar1: true },
            { val: 1, c: 'Sonnenaufgang' },
            'datetime_ausfall_eintrag_kommentar',
        ],
        [
            '„seit Änderung“ has no lc',
            { deutung1: 'aenderung' },
            { val: true, lc: undefined },
            'datetime_ausfall_eintrag_lc',
        ],
        [
            '„Aktualisierung“ has no ts',
            { deutung1: 'aktualisierung' },
            { val: true, ts: undefined },
            'datetime_ausfall_eintrag_ts',
        ],
        [
            'a Restdauer has no ts',
            { deutung1: 'restdauer', einheit1: 'min' },
            { val: 30, ts: undefined },
            'datetime_ausfall_eintrag_ts',
        ],
    ])('says so once %s for 5 s', async (_case, settings, state, why) => {
        const note = entriesNote();
        await mountEdited({ data: entry(settings), values: reportedState('p.1', state) });
        await pass(4999);
        expect(note()).toBeUndefined();

        await pass(1);
        expect(note()).toBe(line(1, why));
    });

    it('says that the data point is missing once the widget counts it as missing', async () => {
        const note = entriesNote();
        await mountEdited({ data: entry({ form1: 'timestamp' }) });
        await pass(4999);
        expect(note()).toBeUndefined();

        await pass(1);
        expect(note()).toBe(line(1, 'datetime_ausfall_eintrag_fehlt'));
    });

    it.each<[string, unknown]>([
        ['missing', undefined],
        ['negative', -5],
        ['unreadable', 'lang'],
    ])('says that the Gesamtdauer is %s, while the entry itself reads', async (_case, total) => {
        const note = entriesNote();
        await mountEdited({
            data: entry({ deutung1: 'restdauer', einheit1: 'min', gesamtdauer1: 'g.1' }),
            values: {
                ...reportedState('p.1', { val: 30 }),
                ...(total === undefined ? {} : reportedState('g.1', { val: total })),
            },
        });
        await pass(5000);

        expect(note()).toBe(line(1, 'datetime_ausfall_eintrag_gesamtdauer'));
    });

    it('names an entry by its number and its effective name, in the order of the list', async () => {
        const note = entriesNote();
        await mountEdited({
            data: {
                eintragAnzahl: 3,
                bezeichnung1: 'Abfahrt',
                datenpunkt1: 'p.1',
                form1: 'timestamp',
                bezeichnung2: 'Waschmaschine',
                datenpunkt2: 'p.2',
                deutung2: 'restdauer',
                datenpunkt3: 'p.3',
            },
            values: {
                ...reportedState('p.1', { val: PRUEFMOMENT + MINUTE }),
                ...reportedState('p.2', { val: 30 }),
                ...reportedState('p.3', { val: 'x' }),
            },
        });
        await pass(5000);

        expect(note()).toBe(
            [
                'datetime_ausfall_zeile(datetime_eintrag_benannt(2|Waschmaschine)|datetime_ausfall_eintrag_ohne_einheit)',
                line(3, 'datetime_ausfall_eintrag_ohne_form'),
            ].join('\n'),
        );
    });

    it('names at most five entries, then how many more', async () => {
        const note = entriesNote();
        await mountEdited({
            data: {
                eintragAnzahl: 7,
                ...Object.fromEntries(Array.from({ length: 7 }, (_one, index) => [`datenpunkt${index + 1}`, 'p.1'])),
            },
            values: reportedState('p.1', { val: 'x' }),
        });
        await pass(5000);

        expect(note()?.split('\n')).toEqual([
            ...[1, 2, 3, 4, 5].map(n => line(n, 'datetime_ausfall_eintrag_ohne_form')),
            'datetime_und_weitere(2)',
        ]);
    });

    it('waits while one types: 5 s after the last change of the form', async () => {
        const note = entriesNote();
        const values = reportedState('p.1', { val: '04.09.2026' });
        const { update } = await mountEdited({ data: entry({ form1: 'D' }), values });
        await pass(3000);
        await update({ data: entry({ form1: 'DD' }) });
        await pass(3000);
        await update({ data: entry({ form1: 'DD.' }) });
        await pass(4999);
        expect(note()).toBeUndefined();

        await pass(1);
        expect(note()).toBe(line(1, 'datetime_ausfall_eintrag_form(04.09.2026|DD.)'));
    });

    it('keeps counting while the value of an unreadable entry changes', async () => {
        const note = entriesNote();
        const { update } = await mountEdited({
            data: entry({ form1: 'iso' }),
            values: reportedState('p.1', { val: 'a' }),
        });
        await pass(3000);
        await update({ values: reportedState('p.1', { val: 'b' }) });
        await pass(2000);

        expect(note()).toBe(line(1, 'datetime_ausfall_eintrag_form(b|iso)'));
    });

    it('goes once the entry reads', async () => {
        const note = entriesNote();
        const { update } = await mountEdited({
            data: entry({ form1: 'iso' }),
            values: reportedState('p.1', { val: 'a' }),
        });
        await pass(5000);
        expect(note()).toBeDefined();

        await update({ data: entry({ form1: 'timestamp' }), values: reportedState('p.1', { val: PRUEFMOMENT }) });
        expect(note()).toBeUndefined();
    });

    it.each<[string, Record<string, unknown>, Record<string, unknown> | undefined]>([
        ['an empty entry', { form1: 'timestamp' }, { val: null }],
        ['a Restdauer run out without lc', { deutung1: 'restdauer', einheit1: 'min' }, { val: 0, lc: undefined }],
        ['a moment that is over', { form1: 'timestamp', nachAblauf1: 'fertig' }, { val: PRUEFMOMENT - MINUTE }],
        ['an entry without a data point', { datenpunkt1: '' }, undefined],
        ['an entry its condition hides', { deutung1: 'aenderung', bedingung1: 'wahr' }, { val: false, lc: undefined }],
        [
            'an entry with a Gesamtdauer whose Restdauer is empty',
            { deutung1: 'restdauer', einheit1: 'min', gesamtdauer1: 'g.1' },
            { val: null },
        ],
    ])('says nothing about %s', async (_case, settings, state) => {
        const note = entriesNote();
        await mountEdited({ data: entry(settings), values: state ? reportedState('p.1', state) : {} });
        await pass(10_000);

        expect(note()).toBeUndefined();
    });

    it('is silent while several widgets are selected', async () => {
        const note = entriesNote(['w000001', 'w000002']);
        await mountEdited({ data: entry({}), values: reportedState('p.1', { val: 'x' }) });
        await pass(5000);

        expect(note()).toBeUndefined();
    });
});

describe('the notes on the zone and the server of the Zeitpunkte', () => {
    it('says on an unknown zone what is missing', async () => {
        const note = panelNote(widgetType, 'zeitzone');
        await mountEdited({ data: { zeitzone: 'Europe/Berln' } });
        await pass(5000);

        expect(note()).toBe('datetime_ausfall_zone_zeitpunkte(Europe/Berln)');
    });

    it('says while the server has not answered that there are no distances', async () => {
        setWebServer({ reachable: false });
        const note = panelNote(widgetType, 'zeitquelle');
        await mountEdited({ data: { zeitquelle: 'server' } });
        await pass(5000);

        expect(note()).toBe('datetime_ausfall_server_ohne_zeit_zeitpunkte');
    });

    it('says what every type says once the server goes silent later', async () => {
        const server = setWebServer({ ahead: 60 * MINUTE });
        const note = panelNote(widgetType, 'zeitquelle');
        await mountEdited({ data: { zeitquelle: 'server' } });
        await pass(MINUTE);
        server.reachable = false;
        await pass(61 * MINUTE);

        expect(note()).toBe('datetime_ausfall_server');
    });
});
