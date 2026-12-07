/**
 * What a screen reader gets of the Zeitpunkte, rendered from raw data: one list „Zeitpunkte“, a row per entry that
 * shows, each part written out in the order it stands — long units from `Intl`, no seconds, „mehr als 999 Tage“,
 * „Warnschwelle erreicht“, „60 Prozent“, „unbekannt“ — and never of itself. Without a catalog the keys stand for
 * their texts; English speaks through its catalog.
 *
 * @module DateTimePointsCollectionWidget/pointsReadAloud.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { DateTimeScene } from '../lib/testing/dateTimeScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { LANGUAGES, speak } from '../lib/testing/hostLanguage';
import { mountPoints } from '../lib/testing/pointsScene';
import { NARROW_POINTS_WIDTHS } from '../lib/testing/pointsTextWidths';
import { readAloud } from '../lib/testing/readAloud';
import { reportedState } from '../lib/testing/reportedState';

const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** The host's stand-in: without a catalog it writes the key and its values. */
const HOST_T = window.visRxWidget.t;

beforeEach(() => {
    setDeviceClock();
    window.visRxWidget.t = HOST_T;
});

/** The lists as they are read: each its name and its rows, the texts of a row joined by „ | “. */
async function listsOf(scene: DateTimeScene, after = 0): Promise<string[][]> {
    const { container } = await mountPoints({ textWidths: NARROW_POINTS_WIDTHS, ...scene });
    pass(after);
    return [...container.querySelectorAll('[role="list"]')].map(list => [
        list.getAttribute('aria-label') ?? '',
        ...Array.from(list.querySelectorAll('[role="listitem"]'), item => readAloud(item).join(' | ')),
    ]);
}

/** The row of the one entry, as it is read. */
async function rowOf(entry: Record<string, unknown>, values: Record<string, unknown>, lang = 'de'): Promise<string> {
    const lists = await listsOf({
        lang,
        data: {
            eintragAnzahl: 1,
            bezeichnung1: 'Abfahrt',
            datenpunkt1: 'p.1',
            form1: 'timestamp',
            unterzeileZeigen: false,
            ...entry,
        },
        values,
    });
    expect(lists).toHaveLength(1);
    return lists[0][1];
}

/** A moment on `p.1`, so far from now. */
const at = (ms: number): Record<string, unknown> => reportedState('p.1', { val: PRUEFMOMENT + ms });

describe('the list of the Zeitpunkte', () => {
    it('is one list „Zeitpunkte“ with a row per entry, in the order they stand', async () => {
        const lists = await listsOf({
            data: {
                eintragAnzahl: 3,
                unterzeileZeigen: false,
                reihenfolge: 'zeit',
                ...Object.fromEntries(
                    [1, 2, 3].flatMap(entry => [
                        [`bezeichnung${entry}`, `Eintrag ${entry}`],
                        [`datenpunkt${entry}`, `p.${entry}`],
                        [`form${entry}`, 'timestamp'],
                    ]),
                ),
            },
            values: {
                ...reportedState('p.1', { val: PRUEFMOMENT + 3 * HOUR }),
                ...reportedState('p.2', { val: PRUEFMOMENT + 42 * MINUTE }),
                ...reportedState('p.3', { val: PRUEFMOMENT + 23 * DAY }),
            },
        });

        expect(lists).toEqual([
            ['datetime_vorlesen_zeitpunkte', 'Eintrag 2 | 42 Minuten', 'Eintrag 1 | 3 Stunden', 'Eintrag 3 | 23 Tage'],
        ]);
    });

    it('reads the whole name, also where it is cut short', async () => {
        const name = 'Abfahrt des Busses der Linie 42 zum Hauptbahnhof über die Altstadt';
        const lists = await listsOf({
            data: {
                eintragAnzahl: 1,
                bezeichnung1: name,
                datenpunkt1: 'p.1',
                form1: 'timestamp',
                unterzeileZeigen: false,
            },
            values: at(42 * MINUTE),
            box: { width: 200, height: 60 },
        });

        expect(lists[0][1]).toBe(`${name} | 42 Minuten`);
    });

    it.each([
        ['no entries', { eintragAnzahl: 0 }, {}, 'datetime_keine_eintraege'],
        [
            'nothing that shows right now',
            { eintragAnzahl: 1, datenpunkt1: 'p.1', form1: 'timestamp', nachAblauf1: 'ausblenden' },
            at(-5 * MINUTE),
            'datetime_zurzeit_nichts',
        ],
    ])('says its Ruhetext as it stands with %s', async (_case, data, values, rest) => {
        expect(await listsOf({ data, values })).toEqual([['datetime_vorlesen_zeitpunkte', rest]]);
    });
});

describe('the value of a row', () => {
    it.each([
        ['minutes', 42 * MINUTE, '42 Minuten'],
        ['hours and minutes', 3 * HOUR + 12 * MINUTE, '3 Stunden 12 Minuten'],
        ['tomorrow', DAY + HOUR, 'morgen'],
        ['days', 23 * DAY, '23 Tage'],
        ['more than 999 days', 1200 * DAY, 'datetime_vorlesen_mehr_als(999) Tage'],
    ])('ahead of now is %s in long units', async (_case, ahead, said) => {
        expect(await rowOf({}, at(ahead))).toBe(`Abfahrt | ${said}`);
    });

    it.each([
        ['vor', {}, 12 * MINUTE, 'datetime_abstand_vor(datetime_vorlesen_gerahmt_minute_other(12))'],
        [
            'vor',
            {},
            3 * HOUR + 12 * MINUTE,
            'datetime_abstand_vor(datetime_vorlesen_gerahmt_stunde_other(3) datetime_vorlesen_gerahmt_minute_other(12))',
        ],
        ['vor', {}, 3 * DAY, 'datetime_abstand_vor(datetime_vorlesen_gerahmt_tag_other(3))'],
        [
            'vor',
            {},
            1200 * DAY,
            'datetime_abstand_vor(datetime_vorlesen_gerahmt_tag_other(datetime_vorlesen_mehr_als(999)))',
        ],
        ['vor', {}, DAY + HOUR, 'gestern'],
        ['vor', {}, 20 * SECOND, 'datetime_gerade_eben'],
    ])('behind now after „%s“ is written out (%#)', async (_word, entry, behind, said) => {
        expect(await rowOf(entry, at(-behind))).toBe(`Abfahrt | ${said}`);
    });

    it('after „seit“ and „fertig seit“ is written out', async () => {
        const seit = await rowOf(
            { deutung1: 'aenderung' },
            reportedState('p.1', { val: true, lc: PRUEFMOMENT - 12 * MINUTE }),
        );
        const fertig = await rowOf(
            { deutung1: 'restdauer', einheit1: 'min' },
            reportedState('p.1', { val: 0, lc: PRUEFMOMENT - 12 * MINUTE }),
        );

        expect(seit).toBe('Abfahrt | datetime_abstand_seit(datetime_vorlesen_gerahmt_minute_other(12))');
        expect(fertig).toBe('Abfahrt | datetime_fertig_seit(datetime_vorlesen_gerahmt_minute_other(12))');
    });

    it('with seconds is read without them: ahead rounded up as auto, behind rounded down', async () => {
        const entry = { aufloesung1: 'sekunden' };

        expect(await rowOf(entry, at(42 * MINUTE + 13 * SECOND))).toBe('Abfahrt | 43 Minuten');
        expect(await rowOf(entry, at(-(12 * MINUTE + 30 * SECOND)))).toBe(
            'Abfahrt | datetime_abstand_vor(datetime_vorlesen_gerahmt_minute_other(12))',
        );
    });

    it.each([
        ['over', { nachAblauf1: 'fertig' }, at(-5 * MINUTE), 'datetime_vorbei'],
        [
            'run out without a moment',
            { deutung1: 'restdauer', einheit1: 'min' },
            reportedState('p.1', { val: 0, lc: undefined }),
            'datetime_fertig',
        ],
        ['empty', {}, reportedState('p.1', { val: null }), 'datetime_leer'],
    ])('says its word as it stands where it is %s', async (_case, entry, values, said) => {
        expect(await rowOf(entry, values)).toBe(`Abfahrt | ${said}`);
    });

    it('says „unbekannt“ where it shows „–“', async () => {
        expect(await rowOf({}, reportedState('p.1', { val: 'bald' }))).toBe('Abfahrt | datetime_vorlesen_unbekannt');
    });

    it('is followed by „Warnschwelle erreicht“ while it stands in the Warnkapsel, and only then', async () => {
        const entry = { warnschwelle1: 15 };

        expect(await rowOf(entry, at(10 * MINUTE))).toBe(
            'Abfahrt | 10 Minuten, datetime_vorlesen_warnschwelle_erreicht',
        );
        expect(await rowOf(entry, at(42 * MINUTE))).toBe('Abfahrt | 42 Minuten');
    });
});

describe('the parts beside the value', () => {
    const MONDAY = Date.parse('2026-09-07T10:05:00Z');
    const NEXT_YEAR = Date.parse('2027-01-15T08:30:00Z');

    it.each([
        ['today the time after the word of the day', 'timestamp', PRUEFMOMENT + HOUR, 'heute, 15:05'],
        ['another day with weekday and month written out', 'timestamp', MONDAY, 'Montag, 7. September, 12:05'],
        ['another year with the year, as it stands', 'timestamp', NEXT_YEAR, '15. Januar 2027, 09:30'],
        ['a calendar day its date', 'iso', '2026-09-07', 'Montag, 7. September'],
    ])('the Unterzeile is %s', async (_case, form, val, said) => {
        const lists = await listsOf({
            data: { eintragAnzahl: 1, bezeichnung1: 'Abfahrt', datenpunkt1: 'p.1', form1: form },
            values: reportedState('p.1', { val }),
            box: { width: 480, height: 600 },
        });

        expect(lists[0][1].split(' | ')).toContain(said);
    });

    it('the Fortschritt is its share in words, the Symbol nothing', async () => {
        const lists = await listsOf({
            data: {
                eintragAnzahl: 1,
                bezeichnung1: 'Waschmaschine',
                datenpunkt1: 'r.1',
                deutung1: 'restdauer',
                einheit1: 'min',
                gesamtdauer1: 'r.total',
                unterzeileZeigen: false,
                symbol1: 'data:image/svg+xml;base64,PHN2Zy8+',
            },
            values: { ...reportedState('r.1', { val: 36 }), ...reportedState('r.total', { val: 90 }) },
            box: { width: 480, height: 600 },
        });

        expect(lists[0][1]).toBe('Waschmaschine | 36 Minuten | 60 Prozent');
    });
});

describe('what the box leaves out', () => {
    it('is not read: neither the places nor the parts it has no room for', async () => {
        const data = {
            eintragAnzahl: 5,
            ...Object.fromEntries(
                [1, 2, 3, 4, 5].flatMap(entry => [
                    [`bezeichnung${entry}`, `Eintrag ${entry}`],
                    [`datenpunkt${entry}`, `p.${entry}`],
                    [`form${entry}`, 'timestamp'],
                ]),
            ),
        };
        const values = Object.fromEntries(
            [1, 2, 3, 4, 5].flatMap(entry =>
                Object.entries(reportedState(`p.${entry}`, { val: PRUEFMOMENT + entry * HOUR })),
            ),
        );
        const { container } = await mountPoints({
            data,
            values,
            box: { width: 320, height: 70 },
            textWidths: NARROW_POINTS_WIDTHS,
        });
        const shown = container.querySelectorAll('[data-datetime-entry]').length;
        const items = [...container.querySelectorAll('[role="listitem"]')].map(item => readAloud(item));

        expect(shown).toBeLessThan(5);
        expect(items).toHaveLength(shown);
        expect(container.querySelector('[data-datetime-subline]')).toBeNull();
        expect(items.flat().join()).not.toMatch(/heute/);
    });
});

describe('the button over the Zeitpunkte', () => {
    it('has no description: the rows are read anyway', async () => {
        const { container } = await mountPoints({
            data: {
                eintragAnzahl: 3,
                datenpunkt1: 'p.1',
                datenpunkt2: 'p.1',
                datenpunkt3: 'p.1',
                form1: 'timestamp',
                form2: 'timestamp',
                form3: 'timestamp',
            },
            values: at(HOUR),
            box: { width: 120, height: 60 },
            textWidths: NARROW_POINTS_WIDTHS,
        });
        const button = container.querySelector('button');

        expect(button).not.toBeNull();
        expect(button?.hasAttribute('aria-describedby')).toBe(false);
    });
});

it.each<[string, DateTimeScene]>([
    [
        'Zeitpunkte',
        {
            data: {
                eintragAnzahl: 2,
                datenpunkt1: 'p.1',
                datenpunkt2: 'p.1',
                form1: 'timestamp',
                form2: 'timestamp',
                aufloesung1: 'sekunden',
            },
            values: at(HOUR),
        },
    ],
    [
        'small ones and their dialog',
        {
            data: {
                eintragAnzahl: 3,
                datenpunkt1: 'p.1',
                datenpunkt2: 'p.1',
                datenpunkt3: 'p.1',
                form1: 'timestamp',
                form2: 'timestamp',
                form3: 'timestamp',
            },
            values: at(HOUR),
            box: { width: 120, height: 60 },
        },
    ],
])('%s never speak of themselves', async (_case, scene) => {
    const { container } = await mountPoints({ textWidths: NARROW_POINTS_WIDTHS, ...scene });
    act(() => container.querySelector('button')?.click());
    pass(60_000);

    const speaking = ['aria-live', 'role="status"', 'role="alert"', 'role="timer"', 'role="log"', 'role="marquee"'];
    expect(document.querySelector(speaking.map(one => `[${one}]`).join())).toBeNull();
});

describe('in English, through its catalog', () => {
    beforeEach(() => speak('en'));

    it('reads every part written out, in a Raster from top to bottom', async () => {
        const lists = await listsOf({
            lang: 'en',
            data: {
                eintragAnzahl: 4,
                bezeichnung1: 'Bus',
                datenpunkt1: 'p.1',
                form1: 'timestamp',
                warnschwelle1: 15,
                bezeichnung2: 'Washer',
                datenpunkt2: 'r.1',
                deutung2: 'restdauer',
                einheit2: 'min',
                gesamtdauer2: 'r.total',
                bezeichnung3: 'Window',
                datenpunkt3: 's.1',
                deutung3: 'aenderung',
                bezeichnung4: 'Parcel',
                datenpunkt4: 'f.1',
                form4: 'timestamp',
            },
            values: {
                ...at(10 * MINUTE),
                ...reportedState('r.1', { val: 36 }),
                ...reportedState('r.total', { val: 90 }),
                ...reportedState('s.1', { val: true, lc: PRUEFMOMENT - 3 * DAY }),
                ...reportedState('f.1', { val: 'bald' }),
            },
            box: { width: 480, height: 900 },
        });

        expect(lists[0][0]).toBe('Points in time');
        expect(lists[0].slice(1).map(row => row.replace(/[\u202f\u00a0]/g, ' '))).toEqual([
            'Bus | 10 minutes, warning threshold reached | today, 2:15 PM',
            'Washer | 36 minutes | 60 percent | today, 2:41 PM',
            'Window | for 3 days | Tuesday, September 1, 2:05 PM',
            'Parcel | unknown',
        ]);
    });

    it('reads a row of a Liste as it stands: the name with its Unterzeile, then the value', async () => {
        const lists = await listsOf({
            lang: 'en',
            data: { eintragAnzahl: 1, bezeichnung1: 'Bus', datenpunkt1: 'p.1', form1: 'timestamp' },
            values: at(10 * MINUTE),
            box: { width: 480, height: 72 },
        });

        expect(lists[0][1].replace(/[\u202f\u00a0]/g, ' ')).toBe('Bus | today, 2:15 PM | 10 minutes');
    });

    it('says „more than 999 days“ and the time ago in its own words', async () => {
        expect(await rowOf({}, at(1200 * DAY), 'en')).toBe('Abfahrt | more than 999 days');
        expect(await rowOf({}, at(-3 * DAY), 'en')).toBe('Abfahrt | 3 days ago');
    });
});

describe('after a framing word, in the case it asks for, through the catalog', () => {
    /** A moment on `p.1` that last changed so long ago, read „seit …“. */
    const changed = (ago: number): Record<string, unknown> =>
        reportedState('p.1', { val: true, lc: PRUEFMOMENT - ago });
    /** A Restdauer on `p.1` that ran out so long ago, read „fertig seit …“. */
    const ranOut = (ago: number): Record<string, unknown> => reportedState('p.1', { val: 0, lc: PRUEFMOMENT - ago });
    const SINCE = { deutung1: 'aenderung' };
    const REMAINING = { deutung1: 'restdauer', einheit1: 'min' };

    it.each<[string, Record<string, unknown>, Record<string, unknown>, string]>([
        ['de', SINCE, changed(3 * DAY), 'seit 3 Tagen'],
        ['de', REMAINING, ranOut(3 * DAY), 'fertig seit 3 Tagen'],
        ['de', {}, at(-3 * DAY), 'vor 3 Tagen'],
        ['de', {}, at(-1200 * DAY), 'vor mehr als 999 Tagen'],
        ['de', SINCE, changed(1200 * DAY), 'seit mehr als 999 Tagen'],
        ['de', REMAINING, ranOut(1200 * DAY), 'fertig seit mehr als 999 Tagen'],
        ['de', {}, at(-(3 * HOUR + 12 * MINUTE)), 'vor 3 Stunden 12 Minuten'],
        ['de', SINCE, changed(HOUR + MINUTE), 'seit 1 Stunde 1 Minute'],
        ['de', {}, at(1200 * DAY), 'mehr als 999 Tage'],
        ['en', SINCE, changed(3 * DAY), 'for 3 days'],
        ['en', REMAINING, ranOut(3 * DAY), 'done 3 days ago'],
        ['en', {}, at(-1200 * DAY), 'more than 999 days ago'],
        ['en', {}, at(-(MINUTE + 30 * SECOND)), '1 minute ago'],
        ['ru', {}, at(-(MINUTE + 30 * SECOND)), '1 минуту назад'],
        ['ru', {}, at(-21 * MINUTE), '21 минуту назад'],
        ['ru', SINCE, changed(21 * MINUTE), 'уже 21 минуту'],
        ['ru', {}, at(-3 * DAY), '3 дня назад'],
        ['uk', {}, at(-(MINUTE + 30 * SECOND)), '1 хвилину тому'],
        ['uk', SINCE, changed(HOUR), 'вже 1 годину'],
        ['uk', {}, at(-5 * DAY), '5 днів тому'],
        ['pl', {}, at(-(MINUTE + 30 * SECOND)), '1 minutę temu'],
        ['pl', SINCE, changed(HOUR), 'już 1 godzinę'],
        ['pl', REMAINING, ranOut(3 * HOUR), 'gotowe 3 godziny temu'],
    ])('in %s reads %#', async (lang, entry, values, said) => {
        speak(lang);
        const row = await rowOf(entry, values, lang);

        expect(row.replace(/[\u202f\u00a0]/g, ' ')).toBe(`Abfahrt | ${said}`);
    });
});

describe.each(LANGUAGES)('in %s', lang => {
    /** The value of each row as it is read. */
    async function said(values: Record<string, unknown>, entry: Record<string, unknown> = {}): Promise<string> {
        const row = await rowOf(entry, values, lang);
        return row.slice('Abfahrt | '.length);
    }

    it('writes number and unit out, long, and never seconds', async () => {
        const cases = [
            await said(at(42 * MINUTE)),
            await said(at(3 * HOUR + 12 * MINUTE)),
            await said(at(23 * DAY)),
            await said(at(42 * MINUTE + 13 * SECOND), { aufloesung1: 'sekunden' }),
        ];
        for (const text of cases) {
            expect(text.trim()).not.toBe('');
            // A unit beside every number, no clock form, no abbreviation.
            expect(text).toMatch(/\d\s?\p{L}/u);
            expect(text).not.toMatch(/\d\s*$|\d:\d|\.$/u);
        }
        expect(cases[3]).toBe(await said(at(43 * MINUTE)));
    });

    it('says „mehr als 999 Tage“, „Warnschwelle erreicht“ and the Fortschritt in words', async () => {
        const far = await said(at(1200 * DAY));
        expect(far).toContain('datetime_vorlesen_mehr_als(999)');
        expect(far.replace('datetime_vorlesen_mehr_als(999)', '')).toMatch(/\p{L}/u);
        expect(await said(at(10 * MINUTE), { warnschwelle1: 15 })).toMatch(
            /, datetime_vorlesen_warnschwelle_erreicht$/,
        );
        const lists = await listsOf({
            lang,
            data: {
                eintragAnzahl: 1,
                datenpunkt1: 'r.1',
                deutung1: 'restdauer',
                einheit1: 'min',
                gesamtdauer1: 'r.total',
                unterzeileZeigen: false,
            },
            values: { ...reportedState('r.1', { val: 36 }), ...reportedState('r.total', { val: 90 }) },
            box: { width: 480, height: 600 },
        });
        const percent = lists[0][1].split(' | ').at(-1) ?? '';
        expect(percent).toMatch(/60/);
        // Chinese writes the sign in its long form, too (CLDR); every other language writes the unit out.
        if (lang !== 'zh-cn') {
            expect(percent).not.toMatch(/%/);
            expect(percent).toMatch(/\p{L}/u);
        }
    });
});
