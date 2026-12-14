/**
 * How an entry of the Zeitpunkte shows its Abstand by its settings: the resolution (`aufloesung`), what it does once
 * it is over (`nachAblauf`), when a „seit …“ row shows (`bedingung`), the colours of its states, and the order of
 * the rows (`reihenfolge`) — each at the beat it needs (ADR-0129, ADR-0131).
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/pointDisplay.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { mountPoints } from '@/testing/pointsScene';
import { PRUEFMOMENT, setDeviceClock } from '@/testing/deviceClock';
import { reportedState } from '@/testing/reportedState';

/** Lets time pass; the Prüfmoment is on the minute. */
const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

const SECOND = 1_000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Every shown row as it stands: name and value; the value empty while its room stays empty. */
const rowsOf = (container: HTMLElement): [string, string][] =>
    [...container.querySelectorAll<HTMLElement>('[data-datetime-entry]')].map(row => {
        const value = row.querySelector<HTMLElement>('[data-datetime-value]');
        return [
            row.querySelector('[data-datetime-name]')?.textContent ?? '',
            value?.style.visibility === 'hidden' ? '' : (value?.textContent ?? ''),
        ];
    });

/** Every shown value. */
const valuesOf = (container: HTMLElement): string[] => rowsOf(container).map(([, value]) => value);

/** One entry reading the moment of the state `p.1` as a number, with more settings. */
const moment = (more: Record<string, unknown> = {}): Record<string, unknown> => ({
    eintragAnzahl: 1,
    bezeichnung1: 'Abfahrt',
    datenpunkt1: 'p.1',
    form1: 'timestamp',
    ...more,
});

/** The state `p.1` at a distance from the Prüfmoment. */
const at = (distance: number): Record<string, unknown> => reportedState('p.1', { val: PRUEFMOMENT + distance });

beforeEach(() => setDeviceClock());

describe('the resolution sekunden', () => {
    const seconds = moment({ aufloesung1: 'sekunden' });

    it.each([
        ['under an hour as m:ss', 4 * MINUTE + 5 * SECOND, '4:05'],
        ['under a minute as 0:ss', 42 * SECOND, '0:42'],
        ['from an hour on as h:mm:ss', HOUR + 5 * MINUTE + 13 * SECOND, '1:05:13'],
        ['rounded up to the second', 4 * MINUTE + 4_300, '4:05'],
        ['from 24 hours on as auto: the word of the day', 25 * HOUR, 'morgen'],
    ])('shows a moment ahead %s', async (_case, distance, shown) => {
        const { container } = await mountPoints({ data: seconds, values: at(distance) });

        expect(valuesOf(container)).toEqual([shown]);
    });

    it.each([
        ['with seconds under an hour', -(3 * MINUTE + 20 * SECOND), 'datetime_abstand_vor(3 Min. 20 Sek.)'],
        ['rounded down', -(3 * MINUTE + 20_700), 'datetime_abstand_vor(3 Min. 20 Sek.)'],
        ['without seconds from an hour on', -(HOUR + 5 * MINUTE + 20 * SECOND), 'datetime_abstand_vor(1 Std. 5 Min.)'],
        ['as „gerade eben“ under a minute', -30 * SECOND, 'datetime_gerade_eben'],
    ])('shows a moment behind %s', async (_case, distance, shown) => {
        const { container } = await mountPoints({ data: seconds, values: at(distance) });

        expect(valuesOf(container)).toEqual([shown]);
    });

    it('counts down by the second: the clock form only ahead', async () => {
        const { container } = await mountPoints({ data: seconds, values: at(2 * SECOND) });
        expect(valuesOf(container)).toEqual(['0:02']);

        pass(SECOND);
        expect(valuesOf(container)).toEqual(['0:01']);

        pass(SECOND);
        expect(valuesOf(container)).toEqual(['datetime_gerade_eben']);

        pass(MINUTE + 5 * SECOND);
        expect(valuesOf(container)).toEqual(['datetime_abstand_vor(1 Min. 5 Sek.)']);
    });

    it('words „seit …“ and „fertig seit …“ with their seconds', async () => {
        const { container } = await mountPoints({
            data: {
                eintragAnzahl: 2,
                datenpunkt1: 's.1',
                deutung1: 'aenderung',
                aufloesung1: 'sekunden',
                datenpunkt2: 'r.1',
                deutung2: 'restdauer',
                einheit2: 'min',
                aufloesung2: 'sekunden',
            },
            values: {
                ...reportedState('s.1', { val: true, lc: PRUEFMOMENT - 3 * MINUTE - 20 * SECOND }),
                ...reportedState('r.1', { val: 0, lc: PRUEFMOMENT - 12 * MINUTE - 7 * SECOND }),
            },
        });

        expect(valuesOf(container)).toEqual([
            'datetime_abstand_seit(3 Min. 20 Sek.)',
            'datetime_fertig_seit(12 Min. 7 Sek.)',
        ]);
    });

    it('leaves a calendar day in days', async () => {
        const { container } = await mountPoints({
            data: moment({ form1: 'iso', aufloesung1: 'sekunden' }),
            values: reportedState('p.1', { val: '2026-09-07' }),
        });

        expect(valuesOf(container)).toEqual(['3 Tage']);
    });
});

describe('the resolution tage', () => {
    it.each([
        ['ahead today', 3 * HOUR, 'heute'],
        ['behind today', -3 * HOUR, 'heute'],
        ['ahead tomorrow', 12 * HOUR, 'morgen'],
        ['behind yesterday', -15 * HOUR, 'gestern'],
        ['ahead in days', 3 * DAY, '3 Tage'],
    ])('always shows the word of the day: %s', async (_case, distance, shown) => {
        const { container } = await mountPoints({ data: moment({ aufloesung1: 'tage' }), values: at(distance) });

        expect(valuesOf(container)).toEqual([shown]);
    });

    it('reads an unknown stored resolution as auto', async () => {
        const { container } = await mountPoints({ data: moment({ aufloesung1: 'wochen' }), values: at(3 * HOUR) });

        expect(valuesOf(container)).toEqual(['3 Std.']);
    });
});

/** Every shown row's value and whether it stands in the Neutralstufe. */
const tonesOf = (container: HTMLElement): [string, boolean][] =>
    [...container.querySelectorAll<HTMLElement>('[data-datetime-value]')].map(value => [
        value.style.visibility === 'hidden' ? '' : (value.textContent ?? ''),
        value.hasAttribute('data-datetime-quiet'),
    ]);

/** The Ruhetext, if one stands. */
const restOf = (container: HTMLElement): string | undefined =>
    container.querySelector('[data-datetime-rest]')?.textContent ?? undefined;

describe('after the end: nachAblauf', () => {
    it('goes on counting by default (weiter), in the Neutralstufe once it is over', async () => {
        const { container } = await mountPoints({ data: moment(), values: at(MINUTE) });
        expect(tonesOf(container)).toEqual([['1 Min.', false]]);

        pass(4 * MINUTE);
        expect(tonesOf(container)).toEqual([['datetime_abstand_vor(3 Min.)', true]]);
    });

    it('shows only the word with fertig, and it no longer counts', async () => {
        const { container } = await mountPoints({ data: moment({ nachAblauf1: 'fertig' }), values: at(MINUTE) });
        expect(tonesOf(container)).toEqual([['1 Min.', false]]);

        pass(MINUTE);
        expect(tonesOf(container)).toEqual([['datetime_vorbei', true]]);

        pass(30 * MINUTE);
        expect(tonesOf(container)).toEqual([['datetime_vorbei', true]]);
    });

    it('words a Restdauer run out „fertig“ and a calendar day after its end „vorbei“ with fertig', async () => {
        const { container } = await mountPoints({
            data: {
                eintragAnzahl: 3,
                datenpunkt1: 'r.1',
                deutung1: 'restdauer',
                einheit1: 'min',
                nachAblauf1: 'fertig',
                datenpunkt2: 'd.1',
                form2: 'iso',
                nachAblauf2: 'fertig',
                datenpunkt3: 'd.2',
                form3: 'iso',
                nachAblauf3: 'fertig',
            },
            values: {
                ...reportedState('r.1', { val: 0, lc: PRUEFMOMENT - 12 * MINUTE }),
                ...reportedState('d.1', { val: '2026-09-03' }),
                ...reportedState('d.2', { val: '2026-09-04' }),
            },
        });

        expect(tonesOf(container)).toEqual([
            ['datetime_fertig', true],
            ['datetime_vorbei', true],
            ['heute', false],
        ]);
    });

    it('hides a row once it is over with ausblenden: the others move up, its place stays at the end', async () => {
        const data = {
            eintragAnzahl: 3,
            bezeichnung1: 'Bus',
            datenpunkt1: 'p.1',
            form1: 'timestamp',
            nachAblauf1: 'ausblenden',
            bezeichnung2: 'Zug',
            datenpunkt2: 'p.2',
            form2: 'timestamp',
            bezeichnung3: 'Fähre',
            datenpunkt3: 'p.3',
            form3: 'timestamp',
        };
        const values = {
            ...at(MINUTE),
            ...reportedState('p.2', { val: PRUEFMOMENT + 10 * MINUTE }),
            ...reportedState('p.3', { val: PRUEFMOMENT + 20 * MINUTE }),
        };
        const box = { width: 320, height: 400 };
        const shown = await mountPoints({ data, values, box });
        const layout = (container: HTMLElement): string =>
            getComputedStyle(container.querySelector<HTMLElement>('[data-datetime-points]')!).gridAutoRows;
        const before = layout(shown.container);
        expect(rowsOf(shown.container).map(([name]) => name)).toEqual(['Bus', 'Zug', 'Fähre']);

        pass(MINUTE);

        expect(rowsOf(shown.container)).toEqual([
            ['Zug', '9 Min.'],
            ['Fähre', '19 Min.'],
        ]);
        expect(layout(shown.container)).toBe(before);
    });

    it.each([
        ['empty', reportedState('p.1', { val: null })],
        ['a Restdauer run out without a moment', {}],
    ])('hides a row with ausblenden while it is %s', async (_case, values) => {
        const { container } = await mountPoints({
            data: {
                ...moment({ nachAblauf1: 'ausblenden' }),
                eintragAnzahl: 2,
                datenpunkt2: 'r.1',
                deutung2: 'restdauer',
                einheit2: 'min',
                nachAblauf2: 'ausblenden',
            },
            values: {
                ...reportedState('r.1', { val: 0, lc: undefined }),
                ...reportedState('p.1', { val: null }),
                ...values,
            },
        });

        expect(rowsOf(container)).toEqual([]);
        expect(restOf(container)).toBe('datetime_zurzeit_nichts');
    });

    it('never hides a time of day, nor „seit …“: they have no end', async () => {
        const { container } = await mountPoints({
            data: {
                ...moment({ form1: 'HH:mm', nachAblauf1: 'ausblenden' }),
                eintragAnzahl: 2,
                datenpunkt2: 's.1',
                deutung2: 'aenderung',
                nachAblauf2: 'ausblenden',
            },
            values: {
                ...reportedState('p.1', { val: '13:00' }),
                ...reportedState('s.1', { val: true, lc: PRUEFMOMENT - 12 * MINUTE }),
            },
        });

        expect(valuesOf(container)).toEqual(['22 Std. 55 Min.', 'datetime_abstand_seit(12 Min.)']);
    });

    it('reads an unknown stored value as weiter', async () => {
        const { container } = await mountPoints({ data: moment({ nachAblauf1: 'weg' }), values: at(-3 * MINUTE) });

        expect(valuesOf(container)).toEqual(['datetime_abstand_vor(3 Min.)']);
    });
});

describe('the condition of „seit …“: bedingung', () => {
    /** Two rows „seit …“ on the state `s.1`, the first with a condition. */
    const since = (bedingung: string, deutung = 'aenderung'): Record<string, unknown> => ({
        eintragAnzahl: 2,
        bezeichnung1: 'Fenster',
        datenpunkt1: 's.1',
        deutung1: deutung,
        bedingung1: bedingung,
        bezeichnung2: 'Immer',
        datenpunkt2: 's.1',
        deutung2: 'aktualisierung',
    });

    it.each([
        ['wahr', true, true],
        ['wahr', 'true', true],
        ['wahr', 1, true],
        ['wahr', -2.5, true],
        ['wahr', false, false],
        ['wahr', 'false', false],
        ['wahr', 0, false],
        ['wahr', '1', false],
        ['wahr', null, false],
        ['unwahr', false, true],
        ['unwahr', 0, true],
        ['unwahr', null, true],
        ['unwahr', true, false],
        ['unwahr', 'true', false],
        ['immer', false, true],
        ['bald', false, true],
    ])('with %s and the value %j shows the row: %s', async (bedingung, val, shows) => {
        const { container } = await mountPoints({
            data: since(bedingung),
            values: reportedState('s.1', { val, lc: PRUEFMOMENT - 12 * MINUTE }),
        });

        expect(rowsOf(container).map(([name]) => name)).toEqual(shows ? ['Fenster', 'Immer'] : ['Immer']);
    });

    it('holds for aktualisierung as well', async () => {
        const { container } = await mountPoints({
            data: since('wahr', 'aktualisierung'),
            values: reportedState('s.1', { val: false }),
        });

        expect(rowsOf(container).map(([name]) => name)).toEqual(['Immer']);
    });

    it('acts only for „seit …“', async () => {
        const { container } = await mountPoints({
            data: moment({ bedingung1: 'wahr' }),
            values: at(3 * MINUTE),
        });

        expect(valuesOf(container)).toEqual(['3 Min.']);
    });

    it('shows the Ruhetext once no row is left, every place kept', async () => {
        const { container } = await mountPoints({
            data: { ...since('wahr'), eintragAnzahl: 1 },
            values: reportedState('s.1', { val: false }),
        });

        expect(rowsOf(container)).toEqual([]);
        expect(restOf(container)).toBe('datetime_zurzeit_nichts');
    });
});

describe('the colours of the states', () => {
    it('stands in the Werttext ahead and „seit …“, in the Neutralstufe over, run out and empty; „–“ in the Werttext', async () => {
        const { container } = await mountPoints({
            data: {
                eintragAnzahl: 8,
                datenpunkt1: 'p.1',
                form1: 'timestamp',
                datenpunkt2: 's.1',
                deutung2: 'aenderung',
                datenpunkt3: 'p.2',
                form3: 'timestamp',
                datenpunkt4: 'r.1',
                deutung4: 'restdauer',
                einheit4: 'min',
                datenpunkt5: 'r.2',
                deutung5: 'restdauer',
                einheit5: 'min',
                datenpunkt6: 'p.3',
                form6: 'timestamp',
                datenpunkt7: 'p.4',
                form7: 'timestamp',
                datenpunkt8: 'p.5',
                form8: 'timestamp',
            },
            values: {
                ...at(5 * MINUTE),
                ...reportedState('s.1', { val: true, lc: PRUEFMOMENT - 12 * MINUTE }),
                ...reportedState('p.2', { val: PRUEFMOMENT - 3 * MINUTE }),
                ...reportedState('r.1', { val: 0, lc: PRUEFMOMENT - 12 * MINUTE }),
                ...reportedState('r.2', { val: 0, lc: undefined }),
                ...reportedState('p.3', { val: null }),
                ...reportedState('p.4', { val: 'bald' }),
            },
        });
        pass(6_000);

        expect(tonesOf(container)).toEqual([
            ['5 Min.', false],
            ['datetime_abstand_seit(12 Min.)', false],
            ['datetime_abstand_vor(3 Min.)', true],
            ['datetime_fertig_seit(12 Min.)', true],
            ['datetime_fertig', true],
            ['datetime_leer', true],
            ['–', false],
            ['–', false],
        ]);
    });
});

describe('the order of the rows: reihenfolge', () => {
    /** Entries by name, each a timestamp on its own state unless said otherwise. */
    const entries = (
        list: [string, Record<string, unknown>][],
        more: Record<string, unknown> = {},
    ): Record<string, unknown> => ({
        eintragAnzahl: list.length,
        ...more,
        ...Object.fromEntries(
            list.flatMap(([name, fields], index) =>
                Object.entries({ bezeichnung: name, datenpunkt: `p.${name}`, form: 'timestamp', ...fields }).map(
                    ([key, value]) => [`${key}${index + 1}`, value],
                ),
            ),
        ),
    });
    const namesOf = (container: HTMLElement): string[] => rowsOf(container).map(([name]) => name);
    const LIST: [string, Record<string, unknown>][] = [
        ['A', {}],
        ['B', {}],
        ['C', {}],
        ['D', {}],
        ['E', {}],
        ['F', { deutung: 'aenderung' }],
        ['G', { form: 'iso' }],
        ['H', { deutung: 'restdauer', einheit: 'min' }],
        ['I', { datenpunkt: '' }],
    ];
    const VALUES = {
        ...reportedState('p.A', { val: PRUEFMOMENT - 5 * MINUTE }),
        ...reportedState('p.B', { val: PRUEFMOMENT + 10 * MINUTE }),
        ...reportedState('p.C', { val: PRUEFMOMENT + 2 * MINUTE }),
        ...reportedState('p.D', { val: null }),
        ...reportedState('p.E', { val: 'bald' }),
        ...reportedState('p.F', { val: true, lc: PRUEFMOMENT - MINUTE }),
        ...reportedState('p.G', { val: '2026-09-04' }),
        ...reportedState('p.H', { val: 0, lc: undefined }),
    };

    it('keeps the order of the list by default (fest)', async () => {
        const { container } = await mountPoints({
            data: entries(LIST),
            values: VALUES,
            box: { width: 480, height: 900 },
        });

        expect(namesOf(container)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I']);
    });

    it('orders by time (zeit): ahead the next first, a calendar day at the start of its day; then behind the latest first; last empty, unreadable and missing in the order of the list', async () => {
        const { container } = await mountPoints({
            data: entries(LIST, { reihenfolge: 'zeit' }),
            values: VALUES,
            box: { width: 480, height: 900 },
        });

        expect(namesOf(container)).toEqual(['G', 'C', 'B', 'F', 'A', 'H', 'D', 'E', 'I']);
    });

    it('keeps „Eintrag n“ by the number in the editor', async () => {
        const { container } = await mountPoints({
            data: {
                ...entries(
                    [
                        ['', {}],
                        ['', {}],
                    ],
                    { reihenfolge: 'zeit' },
                ),
                datenpunkt1: 'p.1',
                datenpunkt2: 'p.2',
            },
            values: { ...at(10 * MINUTE), ...reportedState('p.2', { val: PRUEFMOMENT + 2 * MINUTE }) },
        });

        expect(namesOf(container)).toEqual(['datetime_eintrag_n(2)', 'datetime_eintrag_n(1)']);
    });

    it('moves a row behind now once it is over, and a calendar day only after its end', async () => {
        const { container } = await mountPoints({
            data: entries(
                [
                    ['A', {}],
                    ['B', {}],
                    ['C', {}],
                    ['G', { form: 'iso' }],
                ],
                { reihenfolge: 'zeit' },
            ),
            values: {
                ...reportedState('p.A', { val: PRUEFMOMENT - 5 * MINUTE }),
                ...reportedState('p.B', { val: PRUEFMOMENT + 10 * MINUTE }),
                ...reportedState('p.C', { val: PRUEFMOMENT + 2 * MINUTE }),
                ...reportedState('p.G', { val: '2026-09-04' }),
            },
        });
        expect(namesOf(container)).toEqual(['G', 'C', 'B', 'A']);

        pass(3 * MINUTE);
        expect(namesOf(container)).toEqual(['G', 'B', 'C', 'A']);

        // 23:59 on the same day, then the next day: the clock jumps (a page that slept), right within a second.
        act(() => void vi.setSystemTime(Date.parse('2026-09-04T21:59:00Z')));
        pass(SECOND);
        expect(namesOf(container)).toEqual(['G', 'B', 'C', 'A']);
        pass(MINUTE);
        expect(namesOf(container)).toEqual(['B', 'C', 'A', 'G']);
    });

    it('reads „now“ by the minute: a row counting seconds moves only on the change of the minute', async () => {
        const { container } = await mountPoints({
            data: entries(
                [
                    ['A', {}],
                    ['B', {}],
                    ['C', { aufloesung: 'sekunden' }],
                ],
                { reihenfolge: 'zeit' },
            ),
            values: {
                ...reportedState('p.A', { val: PRUEFMOMENT - 5 * MINUTE }),
                ...reportedState('p.B', { val: PRUEFMOMENT + 10 * MINUTE }),
                ...reportedState('p.C', { val: PRUEFMOMENT + 30 * SECOND }),
            },
        });
        expect(namesOf(container)).toEqual(['C', 'B', 'A']);

        pass(40 * SECOND);
        expect(rowsOf(container)[0]).toEqual(['C', 'datetime_gerade_eben']);

        pass(20 * SECOND);
        expect(namesOf(container)).toEqual(['B', 'C', 'A']);
    });

    it('keeps the order of the list on a tie', async () => {
        const { container } = await mountPoints({
            data: entries(
                [
                    ['A', {}],
                    ['B', {}],
                ],
                { reihenfolge: 'zeit' },
            ),
            values: {
                ...reportedState('p.A', { val: PRUEFMOMENT + 5 * MINUTE }),
                ...reportedState('p.B', { val: PRUEFMOMENT + 5 * MINUTE }),
            },
        });

        expect(namesOf(container)).toEqual(['A', 'B']);
    });

    it('reads an unknown stored order as fest', async () => {
        const { container } = await mountPoints({
            data: entries(
                [
                    ['A', {}],
                    ['B', {}],
                ],
                { reihenfolge: 'zufall' },
            ),
            values: {
                ...reportedState('p.A', { val: PRUEFMOMENT + 10 * MINUTE }),
                ...reportedState('p.B', { val: PRUEFMOMENT + 5 * MINUTE }),
            },
        });

        expect(namesOf(container)).toEqual(['A', 'B']);
    });

    it('leaves out a hidden row and shows the first row left on the tile', async () => {
        const { container } = await mountPoints({
            data: entries(
                [
                    ['A', { nachAblauf: 'ausblenden' }],
                    ['B', {}],
                ],
                { reihenfolge: 'zeit' },
            ),
            values: {
                ...reportedState('p.A', { val: PRUEFMOMENT - 5 * MINUTE }),
                ...reportedState('p.B', { val: PRUEFMOMENT + 5 * MINUTE }),
            },
            box: { width: 90, height: 60 },
        });

        // The tile has no room for a name here: the row is B, entry 2.
        expect(
            [...container.querySelectorAll<HTMLElement>('[data-datetime-entry]')].map(row => row.dataset.datetimeEntry),
        ).toEqual(['2']);
    });
});
