/**
 * The time format grammar at its interface (ADR-0120, ADR-0131): what a reported value reads as in a
 * stored time format, as a duration in a stored unit, and how a remaining time is written.
 *
 * @module widgets/families/shared/timeFormat.test
 * @remarks
 * Pinned: a pattern gives the fields it carries — no zone, no supplied date, no range check; those
 * belong to the family that reads it.
 */
import { describe, expect, it } from 'vitest';

import { durationClockText, durationMs, patternPieces, patternText, readDuration, readTimeFormat } from './timeFormat';

describe('timeFormat: the grammar of a point in time', () => {
    it.each([
        ['seconds below 10^11', 1788523500, 1788523500000],
        ['milliseconds from 10^11 on', 100000000000, 100000000000],
        ['seconds as text', ' 1788523500 ', 1788523500000],
        ['negative seconds', -86400, -86400000],
    ])('reads a timestamp: %s', (_case, value, moment) => {
        expect(readTimeFormat(value, 'timestamp')).toEqual({ moment });
    });

    it.each([
        ['text that is no number', 'abc'],
        ['empty text', ''],
        ['a boolean', true],
        ['null', null],
    ])('reads no timestamp from %s', (_case, value) => {
        expect(readTimeFormat(value, 'timestamp')).toBeUndefined();
    });

    it('reads ISO text with its offset as a moment', () => {
        expect(readTimeFormat('2026-09-04T14:05:00+02:00', 'iso')).toEqual({ moment: Date.UTC(2026, 8, 4, 12, 5) });
    });

    it.each([
        ['text that is no date', 'yesterday'],
        ['a number', 1788523500000],
        ['blank text', '  '],
    ])('reads no ISO text from %s', (_case, value) => {
        expect(readTimeFormat(value, 'iso')).toBeUndefined();
    });

    it('reads a pattern as the fields it carries', () => {
        expect(readTimeFormat('04.09.2026 14:05:30', 'DD.MM.YYYY HH:mm:ss')).toEqual({
            fields: { day: 4, month: 9, year: 2026, hour: 14, minute: 5, second: 30 },
        });
    });

    it('supplies no date to a pattern without one', () => {
        expect(readTimeFormat('07:30', 'HH:mm')).toEqual({ fields: { hour: 7, minute: 30 } });
    });

    it('leaves the range of a field to the reader', () => {
        expect(readTimeFormat('2026_02_30 24:00', 'YYYY_MM_DD HH:mm')).toEqual({
            fields: { year: 2026, month: 2, day: 30, hour: 24, minute: 0 },
        });
    });

    it.each([
        ['more than the pattern carries', '2026_09_04 14:05:00', 'YYYY_MM_DD HH:mm'],
        ['other separators', '2026-09-04 14:05', 'YYYY_MM_DD HH:mm'],
        ['a number', 730, 'HH:mm'],
        ['a pattern without a token', 'never', 'never'],
    ])('reads no pattern from %s', (_case, value, format) => {
        expect(readTimeFormat(value, format)).toBeUndefined();
    });
});

describe('timeFormat: the pieces of a pattern', () => {
    it('splits a pattern into its tokens and the characters between them, for either direction', () => {
        expect(patternPieces('DD.MM. HH')).toEqual([
            { token: 'DD' },
            { literal: '.' },
            { token: 'MM' },
            { literal: '.' },
            { literal: ' ' },
            { token: 'HH' },
        ]);
    });
});

describe('timeFormat: a pattern written from fields', () => {
    it('pads every token with zeros to its length and keeps the characters between them', () => {
        expect(
            patternText({ year: 2026, month: 3, day: 5, hour: 7, minute: 4, second: 9 }, 'DD.MM.YYYY HH:mm:ss'),
        ).toBe('05.03.2026 07:04:09');
    });

    it('writes nothing when a token of the pattern has no field', () => {
        expect(patternText({ hour: 7, minute: 4 }, 'YYYY_MM_DD HH:mm')).toBeUndefined();
    });

    it.each([
        ['a word', 'never'],
        ['lower-case letters only', 'hh:nn'],
        ['empty text', ''],
    ])('writes nothing for a pattern without a token: %s', (_case, pattern) => {
        expect(patternText({ year: 2026, month: 3, day: 5, hour: 7, minute: 4, second: 9 }, pattern)).toBeUndefined();
    });

    it('leaves out the fields the pattern does not carry', () => {
        expect(patternText({ year: 2026, month: 3, day: 5, hour: 7, minute: 4, second: 9 }, 'HH:mm Uhr')).toBe(
            '07:04 Uhr',
        );
    });
});

describe('timeFormat: a duration', () => {
    it.each([
        [600_000, 'ms', 600_000],
        [90, 's', 90_000],
        [15, 'min', 900_000],
        [1.5, 'h', 5_400_000],
        [-1, 'min', -60_000],
    ] as const)('reads %s %s as an amount of its unit', (amount, unit, ms) => {
        expect(durationMs(amount, unit)).toBe(ms);
        expect(readDuration(amount, unit)).toBe(ms);
    });

    it('reads an amount given as text', () => {
        expect(readDuration(' 42 ', 'min')).toBe(2_520_000);
    });

    it.each([
        ['hours and minutes', '1:30', 5_400_000],
        ['two-digit hours', '12:05', 43_500_000],
        ['nothing left', '0:00', 0],
        ['with seconds', '1:30:15', 5_415_000],
        ['with blanks', ' 0:42 ', 2_520_000],
        ['with seconds and a unit in words', '00:04:59 min', 299_000],
        ['with seconds and another unit', '01:02:03 h', 3_723_000],
        ['with seconds and a unit of an adapter', '00:00:42 Sek.', 42_000],
        ['with seconds and a unit of another script', '00:00:42 сек', 42_000],
    ])('reads h:mm text: %s', (_case, value, ms) => {
        expect(readDuration(value, 'h:mm')).toBe(ms);
    });

    it.each([
        ['an amount for h:mm', 90, 'h:mm'],
        ['minutes of one digit', '1:5', 'h:mm'],
        ['minutes from 60 on', '1:60', 'h:mm'],
        ['seconds from 60 on', '1:30:60', 'h:mm'],
        ['a negative text', '-0:05', 'h:mm'],
        ['minutes and seconds with a unit, which hours and minutes are not', '4:59 min', 'h:mm'],
        ['a unit that is no word', '00:04:59 +1', 'h:mm'],
        ['a unit of two words', '00:04:59 min left', 'h:mm'],
        ['a time with AM or PM', '04:05:00 PM', 'h:mm'],
        ['text that is no amount', 'soon', 'min'],
        ['empty text', '', 's'],
        ['null', null, 's'],
        ['a boolean', true, 'h'],
        ['h:mm text for an amount', '1:30', 'h'],
    ] as const)('reads no duration from %s', (_case, value, unit) => {
        expect(readDuration(value, unit)).toBeUndefined();
    });
});

describe('timeFormat: the clock form of a remaining time', () => {
    it.each([
        ['minutes and seconds', 599_000, '9:59'],
        ['a started second as a whole one', 599_001, '10:00'],
        ['under a second left', 1, '0:01'],
        ['run out', 0, '0:00'],
        ['below zero as run out', -5_000, '0:00'],
        ['from one hour on with hours', 3_600_000, '1:00:00'],
        ['hours, minutes and seconds', 37_445_000, '10:24:05'],
    ])('writes %s', (_case, ms, text) => {
        expect(durationClockText(ms)).toBe(text);
    });
});
