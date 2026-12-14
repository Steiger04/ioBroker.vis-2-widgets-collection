/**
 * The Zeitangabe of an appointment: when it is, the nearer the shorter.
 *
 * @module widgets/families/datetime/shared/whenText.test
 */
import '@/testing/hostWidgetClass';

import { describe, expect, it } from 'vitest';

import { LANGUAGES, speak } from '@/testing/hostLanguage';
import type { Appointment } from './appointments';
import { longestWhen, whenText } from './whenText';

const HOUR = 3_600_000;
const TODAY = Date.parse('2026-09-04') / 86_400_000;

/** A time of day in Berlin, so many days from Friday, 4 September 2026. */
const moment = (day: number, time: string): number => Date.parse(`2026-09-04T${time}+02:00`) + day * 24 * HOUR;

const timed = (start: [number, string], end: [number, string]): Appointment => ({
    title: '',
    start: moment(...start),
    end: moment(...end),
});
const allDay = (first: number, last = first): Appointment => ({
    title: '',
    firstDay: TODAY + first,
    lastDay: TODAY + last,
});

/** What stands before the title, with the spaces one can break at. */
function when(
    appointment: Appointment,
    lang = 'de',
    at = moment(0, '14:05'),
    hours?: string,
    spoken?: boolean,
): string {
    speak(lang);
    return whenText(appointment, { at, zone: 'Europe/Berlin' }, { lang, hours, spoken }).replace(/\s/g, ' ');
}

/** What is read aloud of it. */
const whenRead = (appointment: Appointment, lang: string): string =>
    when(appointment, lang, undefined, undefined, true);

describe('the Zeitangabe', () => {
    it.each<[string, Appointment, string, string, string]>([
        ['begins today', timed([0, '14:30'], [0, '15:30']), '14:30', '2:30 PM', '14:30'],
        ['is running', timed([0, '08:00'], [0, '15:30']), 'bis 15:30', 'until 3:30 PM', 'até 15:30'],
        ['ends tonight', timed([0, '08:00'], [1, '00:00']), 'bis 00:00', 'until 12:00 AM', 'até 00:00'],
        ['ends within 24 hours', timed([0, '08:00'], [1, '14:04']), 'bis 14:04', 'until 2:04 PM', 'até 14:04'],
        ['ends in 24 hours', timed([0, '08:00'], [1, '14:05']), 'bis Sa', 'until Sat', 'até sáb'],
        ['ends in 6 days', timed([-1, '08:00'], [6, '09:00']), 'bis Do', 'until Thu', 'até qui'],
        [
            'ends in 7 days',
            timed([-1, '08:00'], [7, '09:00']),
            'bis Fr., 11. Sept.',
            'until Fri, Sep 11',
            'até sex., 11 de set.',
        ],
        ['lasts all day', allDay(0), 'heute', 'today', 'hoje'],
        ['lasts all of its last day', allDay(-3, 0), 'heute', 'today', 'hoje'],
        ['lasts until tomorrow', allDay(-3, 1), 'bis Sa', 'until Sat', 'até sáb'],
        ['lasts for 6 more days', allDay(0, 6), 'bis Do', 'until Thu', 'até qui'],
        ['lasts for 7 more days', allDay(0, 7), 'bis Fr., 11. Sept.', 'until Fri, Sep 11', 'até sex., 11 de set.'],
        ['begins tomorrow', timed([1, '09:05'], [1, '10:00']), 'morgen 09:05', 'tomorrow 9:05 AM', 'amanhã 09:05'],
        ['is tomorrow', allDay(1), 'morgen', 'tomorrow', 'amanhã'],
        ['begins in 2 days', timed([2, '09:05'], [2, '10:00']), 'So 09:05', 'Sun 9:05 AM', 'dom 09:05'],
        ['begins in 6 days', timed([6, '09:05'], [9, '10:00']), 'Do 09:05', 'Thu 9:05 AM', 'qui 09:05'],
        ['is in 6 days', allDay(6, 9), 'Do', 'Thu', 'qui'],
        ['begins in 7 days', timed([7, '09:05'], [7, '10:00']), 'Fr., 11. Sept.', 'Fri, Sep 11', 'sex., 11 de set.'],
        ['is in 7 days', allDay(7), 'Fr., 11. Sept.', 'Fri, Sep 11', 'sex., 11 de set.'],
    ])('of one that %s', (_case, appointment, german, english, portuguese) => {
        expect([when(appointment), when(appointment, 'en'), when(appointment, 'pt')]).toEqual([
            german,
            english,
            portuguese,
        ]);
    });

    it('keeps the time of one without an end in the minute it lasts', () => {
        // Without an end it lasts a minute (`widgets/families/datetime/shared/appointments`): it begins, it does not run until then.
        const parcel = timed([0, '14:05'], [0, '14:06']);

        expect([when(parcel), when(parcel, 'en'), when(parcel, 'pt')]).toEqual(['14:05', '2:05 PM', '14:05']);
        expect([whenRead(parcel, 'de'), whenRead(parcel, 'en')]).toEqual(['14:05', '2:05 PM']);
        expect(when(timed([0, '14:05'], [0, '14:07']))).toBe('bis 14:07');
    });

    it('changes at midnight', () => {
        const night = timed([1, '00:30'], [1, '06:00']);

        expect(when(night, 'de', moment(0, '23:59'))).toBe('morgen 00:30');
        expect(when(night, 'de', moment(1, '00:00'))).toBe('00:30');
        expect(when(night, 'de', moment(1, '00:30'))).toBe('bis 06:00');
        expect(when(allDay(1), 'de', moment(1, '00:00'))).toBe('heute');
    });

    it('follows the Stundenformat and the zone of the widget', () => {
        const dentist = timed([0, '14:30'], [0, '15:30']);

        expect(when(dentist, 'de', moment(0, '14:05'), 'h12')).toBe('2:30 PM');
        speak('de');
        expect(
            whenText(dentist, { at: moment(0, '14:05'), zone: 'Pacific/Auckland' }, { lang: 'de', hours: undefined }),
        ).toBe('00:30');
    });
});

describe('the Zeitangabe read aloud', () => {
    it.each<[string, Appointment, string, string]>([
        ['begins today', timed([0, '14:30'], [0, '15:30']), '14:30', '2:30 PM'],
        ['is running', timed([0, '08:00'], [0, '15:30']), 'bis 15:30', 'until 3:30 PM'],
        ['ends in 6 days', timed([-1, '08:00'], [6, '09:00']), 'bis 10. September', 'until September 10'],
        ['lasts for 97 more days', allDay(0, 97), 'bis 10. Dezember', 'until December 10'],
        ['lasts all day', allDay(0), 'heute', 'today'],
        ['begins tomorrow', timed([1, '09:05'], [1, '10:00']), 'morgen, 09:05', 'tomorrow, 9:05 AM'],
        ['begins in 6 days', timed([6, '09:05'], [9, '10:00']), 'Donnerstag, 09:05', 'Thursday, 9:05 AM'],
        ['is in 6 days', allDay(6, 9), 'Donnerstag', 'Thursday'],
        ['is in 7 days', allDay(7), 'Freitag, 11. September', 'Friday, September 11'],
    ])('of one that %s', (_case, appointment, german, english) => {
        expect([whenRead(appointment, 'de'), whenRead(appointment, 'en')]).toEqual([german, english]);
    });
});

it('is read aloud in Italian with the article the number asks for', () => {
    const until = (day: number): string => whenRead(allDay(0, day), 'it');

    // 7, 8, 10, 11 and 12 September.
    expect([3, 4, 6, 7, 8].map(until)).toEqual([
        'fino al 7 settembre',
        "fino all'8 settembre",
        'fino al 10 settembre',
        "fino all'11 settembre",
        'fino al 12 settembre',
    ]);
});

/** Fonts of which each makes other letters and digits wide. */
const FONTS = [1, 2, 3, 4, 5].map(
    font =>
        (text: string): number =>
            // Drawn with digits of one width.
            [...text.replace(/\d/g, '0')].reduce(
                (sum, letter) => sum + 5 + (((letter.codePointAt(0) ?? 0) * font * 7919) % 11),
                0,
            ),
);

describe.each(LANGUAGES)('in %s', lang => {
    /** Each kind on every day of a year. */
    const all = Array.from({ length: 365 }, (_day, day) =>
        [
            timed([day, '22:38'], [day, '23:00']),
            timed([-1, '08:00'], [day, '22:38']),
            allDay(day),
            allDay(-1, day),
        ].flatMap(appointment => (['h12', 'h24'] as const).map(hours => when(appointment, lang, undefined, hours))),
    ).flat();

    it('it is never empty, nor a date in numbers', () => {
        for (const text of all) {
            expect(text).toMatch(/^[^[\]%]+$/);
            expect(text).not.toMatch(/\d[./-]\d/);
        }
    });

    it('it is read aloud without abbreviations', () => {
        for (let day = 0; day < 365; day++) {
            for (const appointment of [timed([day, '22:38'], [day, '23:00']), allDay(day), allDay(-1, day)]) {
                const text = when(appointment, lang, undefined, 'h24', true);
                expect(text).not.toMatch(/\p{L}\.|%|\d[./-]\d|^$/u);
            }
        }
    });

    it('none is wider than the longest', () => {
        speak(lang);
        const longest = (['h12', 'h24'] as const).flatMap(hours => Object.values(longestWhen({ lang, hours })));
        for (const widthOf of FONTS) {
            const room = Math.max(
                ...longest.map(parts => parts.reduce((sum, readings) => sum + Math.max(...readings.map(widthOf)), 0)),
            );
            expect(Math.max(...all.map(widthOf))).toBeLessThanOrEqual(room);
        }
    });
});
