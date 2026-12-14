/**
 * An entry that reads a list of Termine, rendered from raw data: the next one whose title holds the Suchwort, what it
 * shows while that one runs, between two of them and once none is to come, and the name it takes from it (ADR-0131).
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/pointAppointments.test
 * @remarks
 * The Prüfmoment is Friday, 4 September 2026, 14:05 in Berlin.
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PRUEFMOMENT, setDeviceClock } from '@/testing/deviceClock';
import { panelNote } from '@/testing/panelNote';
import { mountPoints } from '@/testing/pointsScene';
import { readAloud } from '@/testing/readAloud';
import { reportedState } from '@/testing/reportedState';
import DateTimePointsCollectionWidget from './DateTimePointsCollectionWidget';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Lets time pass; the Prüfmoment is on the minute. */
const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

/** An entry of the list: from and to so far from now, without an end if none is given. */
const timed = (event: string, from: number, to?: number): object => ({
    event,
    _date: new Date(PRUEFMOMENT + from).toISOString(),
    ...(to === undefined ? {} : { _end: new Date(PRUEFMOMENT + to).toISOString() }),
    _allDay: false,
});

/** One that lasts all day, from a day to the day after its last one, in UTC as ical writes it there. */
const allDay = (event: string, from: string, after: string): object => ({
    event,
    _date: `${from}T00:00:00.000Z`,
    _end: `${after}T00:00:00.000Z`,
    _allDay: true,
});

/** One entry that reads the list on `t.1`. */
const listed = (settings: Record<string, unknown> = {}): Record<string, unknown> => ({
    eintragAnzahl: 1,
    datenpunkt1: 't.1',
    deutung1: 'termin',
    ...settings,
});

/** The list on `t.1`, written now unless it says otherwise. */
const list = (entries: readonly object[], ts = PRUEFMOMENT): Record<string, unknown> =>
    reportedState('t.1', { val: JSON.stringify(entries), ts });

/** What the parts of one kind show; what only a screen reader reads left out, a kept place empty. */
const texts = (container: HTMLElement, part: string): string[] =>
    [...container.querySelectorAll<HTMLElement>(`[data-datetime-${part}]`)].map(element =>
        element.style.visibility === 'hidden'
            ? ''
            : ((element.querySelector('[aria-hidden="true"]') ?? element).textContent ?? ''),
    );

/** Name, value and Unterzeile of the one row. */
const rowOf = (container: HTMLElement): string[] =>
    ['name', 'value', 'subline'].map(part => texts(container, part).join(' / '));

beforeEach(() => setDeviceClock());

describe('a Termin from a list', () => {
    it.each<[string, object, string[]]>([
        ['later today', timed('Zahnarzt', 42 * MINUTE, 2 * HOUR), ['Zahnarzt', '42 Min.', '14:47']],
        ['in some days', timed('Zahnarzt', 3 * DAY, 3 * DAY + HOUR), ['Zahnarzt', '3 Tage', 'Mo., 7. Sept., 14:05']],
        ['lasting all of a day', allDay('Urlaub', '2026-09-21', '2026-10-03'), ['Urlaub', '17 Tage', 'Mo., 21. Sept.']],
        [
            'lasting all of today',
            allDay('Feiertag', '2026-09-04', '2026-09-05'),
            ['Feiertag', 'heute', 'Fr., 4. Sept.'],
        ],
        [
            'running until later',
            timed('Handwerker', -HOUR, HOUR),
            ['Handwerker', 'datetime_laeuft', 'datetime_bis(15:05)'],
        ],
        [
            'running until another day',
            timed('Messe', -HOUR, 2 * DAY),
            ['Messe', 'datetime_laeuft', 'datetime_bis(So., 6. Sept., 14:05)'],
        ],
        [
            'running for days',
            allDay('Urlaub', '2026-09-01', '2026-09-11'),
            ['Urlaub', 'datetime_laeuft', 'datetime_bis(Do., 10. Sept.)'],
        ],
        ['beginning now without an end', timed('Müll raus', 0), ['Müll raus', 'datetime_laeuft', '14:05']],
        ['without a title', timed('', 42 * MINUTE, HOUR), ['datetime_termin', '42 Min.', '14:47']],
    ])('that is %s', async (_case, appointment, row) => {
        const { container } = await mountPoints({ lang: 'de', data: listed(), values: list([appointment]) });

        expect(rowOf(container)).toEqual(row);
    });

    it('has the name of its entry in place of its title, once it is set', async () => {
        const { container } = await mountPoints({
            lang: 'de',
            data: listed({ bezeichnung1: 'Arzt' }),
            values: list([timed('Zahnarzt', 42 * MINUTE, HOUR)]),
        });

        expect(rowOf(container)).toEqual(['Arzt', '42 Min.', '14:47']);
    });

    it('is the next whose title holds the Suchwort, in any case and with its blanks cut', async () => {
        const values = list([
            timed('Zahnarzt', HOUR, 2 * HOUR),
            timed('Sommerurlaub Dänemark', 5 * DAY, 9 * DAY),
            timed('Urlaub Anna', 8 * DAY, 9 * DAY),
        ]);
        const { container } = await mountPoints({ lang: 'de', data: listed({ suchwort1: ' URLAUB ' }), values });

        expect(rowOf(container).slice(0, 2)).toEqual(['Sommerurlaub Dänemark', '5 Tage']);
    });

    it('goes on by itself: ahead, running, then the next one with its title', async () => {
        const { container } = await mountPoints({
            lang: 'de',
            data: listed(),
            values: list([timed('Zahnarzt', MINUTE, 3 * MINUTE), timed('Sport', 2 * DAY, 3 * DAY)]),
        });
        expect(rowOf(container)).toEqual(['Zahnarzt', '1 Min.', '14:06']);

        await pass(MINUTE);
        expect(rowOf(container)).toEqual(['Zahnarzt', 'datetime_laeuft', 'datetime_bis(14:08)']);

        await pass(2 * MINUTE);
        expect(rowOf(container)).toEqual(['Sport', '2 Tage', 'So., 6. Sept., 14:05']);
    });

    it('is what is still to come today before what runs, as in the Tagesblick', async () => {
        const { container } = await mountPoints({
            lang: 'de',
            data: listed(),
            values: list([timed('Handwerker', -HOUR, 4 * HOUR), timed('Sport', HOUR, 2 * HOUR)]),
        });

        expect(rowOf(container).slice(0, 2)).toEqual(['Sport', '1 Std.']);
    });

    it('is read with its day spelled out', async () => {
        const { container } = await mountPoints({
            lang: 'de',
            data: listed(),
            values: list([allDay('Urlaub', '2026-09-01', '2026-09-11')]),
        });
        const item = container.querySelector<HTMLElement>('[role="listitem"]')!;

        expect(readAloud(item)).toEqual(['Urlaub', 'datetime_laeuft', 'datetime_vorlesen_bis_tag(10. September)']);
    });

    it('warns once at most the Warnschwelle is left, and not while it runs', async () => {
        const { container } = await mountPoints({
            lang: 'de',
            data: listed({ warnschwelle1: 30 }),
            values: list([timed('Zahnarzt', 31 * MINUTE, HOUR)]),
        });
        const warns = (): boolean => !!container.querySelector('[data-datetime-warning]');
        expect(warns()).toBe(false);

        await pass(MINUTE);
        expect(warns()).toBe(true);

        await pass(30 * MINUTE);
        expect(warns()).toBe(false);
    });

    it('stands by its beginning in the order by time: running ones with what is over, the next with what is ahead', async () => {
        const entries = [1, 2, 3].flatMap(n => [
            [`datenpunkt${n}`, `t.${n}`],
            [`deutung${n}`, 'termin'],
        ]);
        const { container } = await mountPoints({
            lang: 'de',
            data: { eintragAnzahl: 3, reihenfolge: 'zeit', ...Object.fromEntries(entries) },
            values: {
                ...reportedState('t.1', { val: '[]' }),
                ...reportedState('t.2', { val: JSON.stringify([timed('Läuft', -HOUR, HOUR)]) }),
                ...reportedState('t.3', { val: JSON.stringify([timed('Kommt', HOUR, 2 * HOUR)]) }),
            },
        });

        expect(texts(container, 'name')).toEqual(['Kommt', 'Läuft', 'datetime_termin']);
    });
});

describe('a list without a Termin to come', () => {
    it.each<[string, object[]]>([
        ['an empty one', []],
        ['one whose Termine are over', [timed('Zahnarzt', -2 * HOUR, -HOUR)]],
        ['one without the Suchwort', [timed('Zahnarzt', HOUR, 2 * HOUR)]],
    ])('reads the quiet word: %s', async (_case, entries) => {
        const { container } = await mountPoints({
            lang: 'de',
            data: listed({ suchwort1: 'Urlaub' }),
            values: list(entries),
        });

        expect(rowOf(container)).toEqual(['Urlaub', 'datetime_leer', '']);
        expect(container.querySelector('[data-datetime-quiet]')).not.toBeNull();
    });

    it('hides its row with `ausblenden`, and shows it again with the next Termin', async () => {
        const data = {
            ...listed({ nachAblauf1: 'ausblenden' }),
            eintragAnzahl: 2,
            bezeichnung2: 'Fenster',
            datenpunkt2: 'f.1',
            deutung2: 'aenderung',
        };
        const others = reportedState('f.1', { val: 1 });
        const { container, update } = await mountPoints({ lang: 'de', data, values: { ...list([]), ...others } });
        expect(texts(container, 'name')).toEqual(['Fenster']);

        await update({ values: { ...list([timed('Zahnarzt', HOUR, 2 * HOUR)]), ...others } });
        expect(texts(container, 'name')).toEqual(['Zahnarzt', 'Fenster']);
    });

    it('is unknown once nobody has written it for a day, and the panel says so', async () => {
        const note = panelNote(DateTimePointsCollectionWidget, 'eintraege');
        const { container } = await mountPoints({
            lang: 'de',
            editMode: true,
            data: listed(),
            values: list([timed('Zahnarzt', -3 * DAY, -2 * DAY)], PRUEFMOMENT - 2 * DAY),
        });
        expect(rowOf(container)).toEqual(['datetime_termin', '–', '']);

        await pass(5000);
        expect(note()).toBe(
            'datetime_ausfall_zeile(datetime_eintrag_benannt(1|datetime_termin)|datetime_ausfall_termine_veraltet(Mi., 2. Sept.))',
        );
    });

    it('still shows what is to come, however old it is', async () => {
        const { container } = await mountPoints({
            lang: 'de',
            data: listed(),
            values: list([timed('Zahnarzt', HOUR, 2 * HOUR)], PRUEFMOMENT - 9 * DAY),
        });

        expect(rowOf(container).slice(0, 2)).toEqual(['Zahnarzt', '1 Std.']);
    });
});

describe('a data point without a list', () => {
    it.each<[string, unknown, string]>([
        ['no value', '', 'datetime_ausfall_eintrag_fehlt'],
        ['another text', 'Zahnarzt', 'datetime_ausfall_termine_keine_liste'],
        ['a number', 7, 'datetime_ausfall_termine_keine_liste'],
        [
            'an entry that does not read',
            JSON.stringify([timed('Zahnarzt', HOUR, 2 * HOUR), { event: 'Ohne Datum' }]),
            'datetime_ausfall_termine_unlesbar(1)',
        ],
    ])('is named in the panel: %s', async (_case, val, why) => {
        const note = panelNote(DateTimePointsCollectionWidget, 'eintraege');
        await mountPoints({
            lang: 'de',
            editMode: true,
            data: listed({ bezeichnung1: 'Arzt' }),
            values: reportedState('t.1', { val }),
        });
        await pass(5000);

        expect(note()).toBe(`datetime_ausfall_zeile(datetime_eintrag_benannt(1|Arzt)|${why})`);
    });
});
