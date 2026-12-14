/**
 * A Tageszeit read in its stored form (ADR-0133): a pattern with `HH` and `mm`, optionally `ss`, and no date token,
 * or `minuten`; read strictly, as the Zeitpunkte read a pattern. 0 is midnight, not nothing. The Leer-Regel's
 * placeholders (ADR-0131 Nachtrag 2026-12-11) in every reader of the family.
 *
 * @module widgets/families/datetime/shared/valueForms.test
 */
import { describe, expect, it } from 'vitest';

import { readActive, readCalendarDay, readMoment, readTimeOfDay } from './valueForms';
import { readWeekdays } from './weekdays';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

describe('a Tageszeit in a pattern', () => {
    it('reads one or two digits a token under HH:mm', () => {
        expect(readTimeOfDay('06:30', 'HH:mm')).toEqual({ kind: 'timeOfDay', time: 6 * HOUR + 30 * MINUTE });
        expect(readTimeOfDay('6:30', 'HH:mm')).toEqual({ kind: 'timeOfDay', time: 6 * HOUR + 30 * MINUTE });
    });

    it('reads seconds only where the form has them, and no hour 24', () => {
        expect(readTimeOfDay('06:30:15', 'HH:mm')).toBeUndefined();
        expect(readTimeOfDay('06:30:15', 'HH:mm:ss')).toEqual({
            kind: 'timeOfDay',
            time: 6 * HOUR + 30 * MINUTE + 15_000,
        });
        expect(readTimeOfDay('24:00', 'HH:mm')).toBeUndefined();
    });

    it('reads no AM and PM: the widget would write the state back without them', () => {
        expect(readTimeOfDay('06:30 AM', 'HH:mm')).toBeUndefined();
        expect(readMoment('09/04/2026 06:30 AM', 'MM/DD/YYYY HH:mm', 'Europe/Berlin')).toBeUndefined();
    });
});

describe('what a Tageszeit reads as besides', () => {
    it('reports nothing for null and the empty texts in every form, but 0 is midnight', () => {
        for (const form of ['HH:mm', 'minuten']) {
            for (const value of [null, '', 'null', 'undefined']) {
                expect(readTimeOfDay(value, form)).toEqual({ kind: 'leer' });
            }
        }
        expect(readTimeOfDay('0', 'minuten')).toEqual({ kind: 'timeOfDay', time: 0 });
    });

    it('reads nothing in a form that is no Tageszeit form: without minutes, with a date, a moment, unknown', () => {
        expect(readTimeOfDay('06', 'HH')).toBeUndefined();
        expect(readTimeOfDay('30:15', 'mm:ss')).toBeUndefined();
        expect(readTimeOfDay('2026-09-04 06:30', 'YYYY-MM-DD HH:mm')).toBeUndefined();
        expect(readTimeOfDay(390, 'timestamp')).toBeUndefined();
        expect(readTimeOfDay('06:30', 'unix')).toBeUndefined();
        expect(readTimeOfDay(null, 'unix')).toBeUndefined();
    });
});

describe('a placeholder text in the Leer-Regel (ADR-0131 Nachtrag 2026-12-11)', () => {
    /** Texts of dashes, colons, dots, slashes and spaces, with at least one dash. */
    const PLACEHOLDERS = ['--:--', '-', '--.--.----', '--/--/----', ' -- : -- ', '–', '—:—', '--:--:--'];

    /** Texts that are no placeholder: no dash, a digit or a letter, a bracket. */
    const NO_PLACEHOLDERS = [':', '.', '/', ' : ', '--:--a', '-1', '--:-0', 'n/a', 'k.A.', '[]', '{}', '[-]'];

    it('reports nothing in every reader of the family', () => {
        for (const value of PLACEHOLDERS) {
            expect(readTimeOfDay(value, 'HH:mm'), value).toEqual({ kind: 'leer' });
            expect(readTimeOfDay(value, 'minuten'), value).toEqual({ kind: 'leer' });
            expect(readCalendarDay(value, 'DD.MM.YYYY'), value).toEqual({ kind: 'leer' });
            expect(readCalendarDay(value, 'tag'), value).toEqual({ kind: 'leer' });
            expect(readMoment(value, 'iso', 'Europe/Berlin'), value).toEqual({ kind: 'leer' });
            expect(readActive(value), value).toEqual({ kind: 'leer' });
            expect(readWeekdays(value), value).toEqual({ kind: 'leer' });
        }
    });

    it('leaves every other text what it was: unreadable where it does not read', () => {
        for (const value of NO_PLACEHOLDERS) {
            expect(readTimeOfDay(value, 'HH:mm'), value).toBeUndefined();
            expect(readMoment(value, 'iso', 'Europe/Berlin'), value).toBeUndefined();
            expect(readActive(value), value).toBeUndefined();
        }
    });

    it('keeps [] as no day and 0 in minuten as midnight', () => {
        expect(readWeekdays('[]')).toEqual({ kind: 'days', days: [] });
        expect(readWeekdays('{}')).toBeUndefined();
        expect(readTimeOfDay(0, 'minuten')).toEqual({ kind: 'timeOfDay', time: 0 });
        expect(readTimeOfDay('-0', 'minuten')).not.toEqual({ kind: 'leer' });
    });
});

describe('a Tageszeit in minuten', () => {
    it('reads whole minutes after midnight from 0 to 1439, also as text; 0 is midnight', () => {
        expect(readTimeOfDay(0, 'minuten')).toEqual({ kind: 'timeOfDay', time: 0 });
        expect(readTimeOfDay(390, 'minuten')).toEqual({ kind: 'timeOfDay', time: 6 * HOUR + 30 * MINUTE });
        expect(readTimeOfDay('390', 'minuten')).toEqual({ kind: 'timeOfDay', time: 6 * HOUR + 30 * MINUTE });
        expect(readTimeOfDay(1439, 'minuten')).toEqual({ kind: 'timeOfDay', time: 23 * HOUR + 59 * MINUTE });
    });

    it('reads no day’s end, no fraction and no clock text', () => {
        expect(readTimeOfDay(1440, 'minuten')).toBeUndefined();
        expect(readTimeOfDay(390.5, 'minuten')).toBeUndefined();
        expect(readTimeOfDay(-1, 'minuten')).toBeUndefined();
        expect(readTimeOfDay('06:30', 'minuten')).toBeUndefined();
    });
});
