/**
 * Every form of a Zeitpunkt (ADR-0131), at the widget seam: `timestamp`, `iso`, a pattern read in the widget's zone,
 * `tag`, a calendar day from ISO text or a pattern without a time, a time of day as its next occurrence, the moment
 * from the comment; the empty values, „999+“ for far Bezugspunkte, and nothing guessed. Four runs: Berlin, UTC,
 * Auckland, Honolulu.
 *
 * @module DateTimePointsCollectionWidget/pointForms.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setDeviceClock } from '../lib/testing/deviceClock';
import { mountPoints } from '../lib/testing/pointsScene';
import { reportedState } from '../lib/testing/reportedState';
import { SIMULATED_IDS, simulatedValues } from '../lib/testing/simulatedTimes';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** Lets time pass. */
const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** The value of every row as it stands, empty while its room stays empty. */
const valuesOf = (container: HTMLElement): string[] =>
    [...container.querySelectorAll<HTMLElement>('[data-datetime-value]')].map(value =>
        value.style.visibility === 'hidden' ? '' : (value.textContent ?? ''),
    );

/** Entries reading the states `p.1` … in the given forms. */
const entries = (...forms: string[]): Record<string, unknown> =>
    Object.fromEntries([
        ['eintragAnzahl', forms.length],
        ...forms.flatMap((form, index) => [
            [`datenpunkt${index + 1}`, `p.${index + 1}`],
            [`form${index + 1}`, form],
        ]),
    ]);

/** The host's values of the states `p.1` … with the given values. */
const states = (...vals: unknown[]): Record<string, unknown> =>
    Object.assign({}, ...vals.map((val, index) => reportedState(`p.${index + 1}`, { val })));

/** The offsets of the runs on the Prüftag. */
const RUNS = {
    'Europe/Berlin': '+02:00',
    UTC: '+00:00',
    'Pacific/Auckland': '+12:00',
    'Pacific/Honolulu': '-10:00',
} as const;

describe.each(Object.entries(RUNS))('in the run %s', (zone, offset) => {
    /** 14:05 on the Prüftag (Friday, 4 September 2026) on the clock of the zone. */
    const NOW = Date.parse(`2026-09-04T14:05:00${offset}`);

    beforeEach(() => setDeviceClock(NOW, zone));

    it('reads ISO text without a time as a calendar day: it counts days', async () => {
        const { container } = await mountPoints({
            data: entries('iso', 'iso', 'iso', 'iso'),
            values: states('2026-09-04', '2026-09-05', '2026-09-07', '2026-09-03'),
        });

        expect(valuesOf(container)).toEqual(['heute', 'morgen', '3 Tage', 'gestern']);
    });

    it('reads ISO text without an offset on the clock of the widget’s zone, with an offset as it says', async () => {
        const { container } = await mountPoints({
            data: entries('iso', 'iso', 'iso', 'iso'),
            values: states(
                '2026-09-04T16:05:00',
                '2026-09-04T16:05',
                '2026-09-04T16:05:00.500',
                `2026-09-04T16:05:00${offset}`,
            ),
        });

        expect(valuesOf(container)).toEqual(['2 Std.', '2 Std.', '2 Std. 1 Min.', '2 Std.']);
    });

    it('reads a pattern on the clock of the widget’s zone, and one without a time as a calendar day', async () => {
        const { container } = await mountPoints({
            data: entries('DD.MM.YYYY HH:mm', 'YYYY_MM_DD HH:mm:ss', 'DD.MM.YYYY'),
            values: states('04.09.2026 16:05', '2026_09_03 14:05:00', '05.09.2026'),
        });

        expect(valuesOf(container)).toEqual(['2 Std.', 'gestern', 'morgen']);
    });

    it('reads a pattern without a date as a time of day: its next occurrence, today while it is ahead, else tomorrow', async () => {
        const { container } = await mountPoints({
            data: entries('HH:mm', 'HH:mm', 'HH:mm:ss', 'HH:mm'),
            values: states('16:05', '14:00', '07:30:00', '14:06'),
        });
        expect(valuesOf(container)).toEqual(['2 Std.', '23 Std. 55 Min.', '17 Std. 25 Min.', '1 Min.']);

        pass(MINUTE);
        expect(valuesOf(container)[3]).toBe('datetime_gerade_eben');

        pass(MINUTE);
        expect(valuesOf(container)[3]).toBe('23 Std. 59 Min.');
    });

    it('reads a time of 12 hours with AM or PM in the pattern of its 24 hours', async () => {
        const { container } = await mountPoints({
            data: entries('HH:mm', 'HH:mm', 'HH:mm:ss', 'MM/DD/YYYY, HH:mm', 'HH:mm', 'HH:mm', 'HH:mm'),
            values: states(
                '04:05 PM',
                '08:05 AM',
                '04:05:00 pm',
                '09/04/2026, 04:05 PM',
                '4:05\u202fp.m.',
                '12:05 AM',
                '12:05 PM',
            ),
        });

        expect(valuesOf(container)).toEqual(['2 Std.', '18 Std.', '2 Std.', '2 Std.', '2 Std.', '10 Std.', '22 Std.']);
    });

    it('reads no time with AM or PM whose hour 12 hours do not know, and none in a pattern without a time', async () => {
        const { container } = await mountPoints({
            data: entries('HH:mm', 'HH:mm', 'HH:mm', 'DD.MM.YYYY', 'HH:mm'),
            values: states('16:05 PM', '00:05 AM', '04:05 PMs', '04.09.2026 PM', '04:05 AM PM'),
        });

        expect(valuesOf(container)).toEqual(['–', '–', '–', '–', '–']);
    });

    it('reads tag: a number is the server’s midnight and means a calendar day', async () => {
        const midnight = (days: number): number => Date.parse(`2026-09-04T00:00:00${offset}`) + days * 24 * HOUR;
        const { container } = await mountPoints({
            data: entries('tag', 'tag', 'tag', 'tag'),
            values: states(midnight(0), midnight(1), midnight(12), midnight(-3)),
        });

        expect(valuesOf(container)).toEqual(['heute', 'morgen', '12 Tage', 'datetime_abstand_vor(3 Tg.)']);
    });

    it('reads every simulated form of a Zeitpunkt', async () => {
        const Z = SIMULATED_IDS.zeitpunkte;
        const A = SIMULATED_IDS.astro;
        const read: [string, string, Record<string, unknown>?][] = [
            [Z.ms, 'timestamp'],
            [Z.s, 'timestamp'],
            [Z.iso, 'iso'],
            [Z.isoTag, 'iso'],
            [Z.muster, 'DD.MM.YYYY HH:mm'],
            [Z.tageszeit, 'HH:mm'],
            [Z.fern, 'timestamp'],
            [Z.zukunft, 'iso'],
            [Z.null, 'timestamp'],
            [Z.null0, 'timestamp'],
            [Z.unlesbar, 'iso'],
            [Z.platzhalter, 'HH:mm'],
            [A.sunset, 'HH:mm:ss', { ausKommentar: true }],
            [A.sunrise, 'HH:mm:ss', { ausKommentar: true }],
            [A.sunset, 'HH:mm:ss'],
        ];
        const data = Object.fromEntries([
            ['eintragAnzahl', read.length],
            ...read.flatMap(([id, form, more = {}], index) => [
                [`datenpunkt${index + 1}`, id],
                [`form${index + 1}`, form],
                ...Object.entries(more).map(([field, value]) => [`${field}${index + 1}`, value]),
            ]),
        ]);
        const { container } = await mountPoints({
            data,
            values: simulatedValues({ at: NOW, zone }),
            box: { width: 480, height: 2000 },
        });

        expect(valuesOf(container)).toEqual([
            '3 Std.',
            '2 Tage',
            '9 Tage',
            '5 Tage',
            '1 Std. 30 Min.',
            '23 Std.',
            'datetime_abstand_vor(999+ Tg.)',
            '999+ Tage',
            'datetime_leer',
            'datetime_leer',
            '–',
            'datetime_leer',
            '4 Std.',
            'datetime_abstand_vor(6 Std.)',
            '4 Std.',
        ]);
    });
});

// More than a minute of fake time passes while it draws.
describe.each(Object.entries(RUNS))('a trashschedule bin in the run %s', { timeout: 20_000 }, (zone, offset) => {
    const NOW = Date.parse(`2026-09-04T14:05:00${offset}`);

    beforeEach(() => setDeviceClock(NOW, zone));

    it('is read by its nextDate alone: today stays today until 18:00, and after', async () => {
        const T = SIMULATED_IDS.trashschedule;
        const ids = [T.restmuell.nextDate, T.papier.nextDate, T.bio.nextDate, T.gelb.nextDate, T.next];
        const data = Object.fromEntries([
            ['eintragAnzahl', ids.length],
            ...ids.flatMap((id, index) => [
                [`datenpunkt${index + 1}`, id],
                [`form${index + 1}`, 'tag'],
            ]),
        ]);
        const values = {
            ...simulatedValues({ at: NOW, zone }),
            // What else the adapter writes for a bin is not read: `daysLeft`, its colour, the list of its dates.
            ...reportedState(T.bio.daysLeft, { val: 5 }),
            ...reportedState('trashschedule.type.bio.color', { val: '#00ff00' }),
            ...reportedState('trashschedule.type.gelb.json', { val: '[]', q: 0x02 }),
        };
        const { container } = await mountPoints({ data, values, box: { width: 480, height: 2000 } });
        expect(valuesOf(container)).toEqual(['morgen', '12 Tage', 'heute', 'datetime_leer', 'heute']);

        // 17:59, the adapter's last hour with today's date.
        pass(3 * HOUR + 54 * MINUTE);
        expect(valuesOf(container)[2]).toBe('heute');

        // 23:59: a calendar day is over only once it has ended.
        pass(6 * HOUR);
        expect(valuesOf(container)[2]).toBe('heute');

        pass(MINUTE);
        expect(valuesOf(container)[2]).toBe('gestern');
    });
});

describe('the widget’s zone', () => {
    beforeEach(() => setDeviceClock());

    it('reads ISO text without an offset on its clock, not on the device’s', async () => {
        // 16:05 in Kathmandu (+5:45) is 10:20 UTC, 1 h 45 min before the Prüfmoment.
        const { container } = await mountPoints({
            data: { ...entries('iso'), zeitzone: 'Asia/Kathmandu' },
            values: states('2026-09-04T16:05:00'),
        });

        expect(valuesOf(container)).toEqual(['datetime_abstand_vor(1 Std. 45 Min.)']);
    });
});

describe('a time of day on the days the clocks change in Berlin', () => {
    it.each([
        ['01:00 on 29 March, ahead past the skipped hour', '2026-03-29T00:00:00Z', '03:30', '1 Std. 30 Min.'],
        ['01:00 on 29 March, a skipped time as far after the gap', '2026-03-29T00:00:00Z', '02:30', '1 Std. 30 Min.'],
        ['01:00 on 29 March, passed: tomorrow, 22 hours on', '2026-03-29T00:00:00Z', '00:30', '22 Std. 30 Min.'],
        ['22:00 on 28 March, tomorrow across the skipped hour', '2026-03-28T21:00:00Z', '08:00', '9 Std.'],
        ['01:00 on 25 October, ahead past the doubled hour', '2026-10-24T23:00:00Z', '03:30', '3 Std. 30 Min.'],
        ['01:00 on 25 October, a doubled time the first time', '2026-10-24T23:00:00Z', '02:30', '1 Std. 30 Min.'],
        ['22:00 on 24 October, tomorrow across the doubled hour', '2026-10-24T20:00:00Z', '08:00', '11 Std.'],
    ])('%s', async (_case, now, val, shown) => {
        setDeviceClock(Date.parse(now));
        const { container } = await mountPoints({ data: entries('HH:mm'), values: states(val) });

        expect(valuesOf(container)).toEqual([shown]);
    });
});

describe('an entry from the comment', () => {
    beforeEach(() => setDeviceClock());

    /** An astro state as javascript writes it: the time of day in `val`, the moment in UTC in `c`. */
    const astro = (c: string | undefined, val: unknown = '18:01:00'): Record<string, unknown> =>
        reportedState('p.1', { val, c });
    const fromComment = { ...entries('HH:mm:ss'), ausKommentar1: true };

    it('reads c instead of val, always as ISO', async () => {
        const { container } = await mountPoints({ data: fromComment, values: astro('2026-09-04T16:01:00.000Z') });

        expect(valuesOf(container)).toEqual(['3 Std. 56 Min.']);
    });

    it('reads c also while val reports nothing', async () => {
        const { container } = await mountPoints({ data: fromComment, values: astro('2026-09-04T16:01:00Z', null) });

        expect(valuesOf(container)).toEqual(['3 Std. 56 Min.']);
    });

    it('reads val in its form once the comment is off', async () => {
        const { container } = await mountPoints({
            data: { ...fromComment, ausKommentar1: false },
            values: astro('2026-09-04T16:01:00Z', '14:35:00'),
        });

        expect(valuesOf(container)).toEqual(['30 Min.']);
    });

    it.each([
        ['c is missing', undefined],
        ['c is no ISO text', 'Sonnenuntergang'],
        ['c is empty', ''],
    ])('is unreadable when %s', async (_case, c) => {
        const { container } = await mountPoints({ data: fromComment, values: astro(c) });

        expect(valuesOf(container)).toEqual(['–']);
    });
});

describe('a far Bezugspunkt', () => {
    beforeEach(() => setDeviceClock());

    it('stands as „999+“ from 1000 days on, either way: 1970 and 2099', async () => {
        const { container } = await mountPoints({
            data: entries('timestamp', 'iso', 'iso', 'iso'),
            values: states(1000, '2099-01-01T00:00:00Z', '2029-05-30', '2029-05-31'),
        });

        expect(valuesOf(container)).toEqual(['datetime_abstand_vor(999+ Tg.)', '999+ Tage', '999 Tage', '999+ Tage']);
    });

    it('puts its digits in Ziffernplätze, the „+“ outside them', async () => {
        const { container } = await mountPoints({ lang: 'en', data: entries('iso'), values: states('2099-01-01') });
        const value = container.querySelector('[data-datetime-value]')!;

        expect(value.textContent).toBe('999+ days');
        expect([...value.querySelectorAll('[data-datetime-digit]')].map(digit => digit.textContent)).toEqual([
            '9',
            '9',
            '9',
        ]);
    });
});

describe('a source that reports nothing', () => {
    beforeEach(() => setDeviceClock());

    it.each([
        ['timestamp', null],
        ['timestamp', ''],
        ['timestamp', 'null'],
        ['timestamp', 'undefined'],
        ['timestamp', 0],
        ['timestamp', '0'],
        ['timestamp', -5],
        ['tag', 0],
        ['tag', null],
        ['iso', ''],
        ['iso', null],
        ['DD.MM.YYYY HH:mm', 'undefined'],
        // A placeholder text (ADR-0131 Nachtrag 2026-12-11): open-meteo-weather on a day without a moonrise.
        ['HH:mm', '--:--'],
        ['DD.MM.YYYY', '--.--.----'],
        ['iso', ' - '],
    ])('shows the quiet word in the Neutralstufe: %s %j', async (form, val) => {
        const { container } = await mountPoints({ data: entries(form), values: states(val) });
        const rest = (await mountPoints()).container.querySelector<HTMLElement>('[data-datetime-rest]');
        const value = container.querySelector<HTMLElement>('[data-datetime-value]');

        expect(valuesOf(container)).toEqual(['datetime_leer']);
        expect(getComputedStyle(value!).color).toBe(getComputedStyle(rest!).color);
    });

    it.each([null, '', 'null', 'undefined', '--:--'])(
        'shows the quiet word for a Restdauer whose value is %j',
        async val => {
            const { container } = await mountPoints({
                data: { ...entries(''), deutung1: 'restdauer', einheit1: 'min' },
                values: states(val),
            });

            expect(valuesOf(container)).toEqual(['datetime_leer']);
        },
    );
});

describe('a value or a form that does not read', () => {
    beforeEach(() => setDeviceClock());

    it.each([
        ['a form without a pattern', 'bald', '04.09.2026'],
        ['a pattern with half a date', 'DD.MM HH:mm', '04.09 16:05'],
        ['a date that does not exist', 'DD.MM.YYYY', '31.09.2026'],
        ['a time that does not exist', 'DD.MM.YYYY HH:mm', '04.09.2026 24:00'],
        ['AM/PM in the form iso, which is no pattern', 'iso', '2026-09-04T04:05 PM'],
        ['minutes without hours', 'mm:ss', '05:00'],
        ['ISO text that is no ISO', 'iso', 'Fri Sep 04 2026 16:05:00 GMT+0200'],
        ['ISO text with a time that does not exist', 'iso', '2026-09-04T25:00:00'],
        ['a number in the form iso', 'iso', 1_788_000_000_000],
    ])('leaves the entry unreadable: %s', async (_case, form, val) => {
        const { container } = await mountPoints({ data: entries(form), values: states(val) });

        expect(valuesOf(container)).toEqual(['–']);
    });
});
