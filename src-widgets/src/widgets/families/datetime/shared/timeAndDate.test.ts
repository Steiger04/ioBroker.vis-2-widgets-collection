/**
 * How a widget of the family writes and reads out its times and its date, by its fields alone: the
 * Stundenformat, the Datumsformat with its pattern, the language and the date format of ioBroker.
 *
 * @module widgets/families/datetime/shared/timeAndDate.test
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { speak } from '@/testing/hostLanguage';

import { dayOfDate } from './calendarDay';
import {
    dateText,
    hasPeriod,
    spokenDate,
    spokenTime,
    timeParts,
    timeText,
    timeTexts,
    TIME_TEXT,
    type TimeAndDateSettings,
} from './timeAndDate';

/** 21:05:09 on Friday, 4 September 2026, in Berlin. */
const EVENING = Date.parse('2026-09-04T19:05:09Z');

const BERLIN = 'Europe/Berlin';

/** Settings with only what is given. */
const settingsOf = (
    lang: string,
    data: TimeAndDateSettings['data'] = {},
    systemDate?: string,
): TimeAndDateSettings => ({
    data,
    lang,
    systemDate,
});

/** Narrow and fixed spaces read as plain ones. */
const plain = (text: string): string => text.replace(/\s/g, ' ');

describe('a time of day', () => {
    it('follows the language unless the Stundenformat says otherwise', () => {
        expect(plain(timeText(EVENING, BERLIN, settingsOf('de')))).toBe('21:05');
        expect(plain(timeText(EVENING, BERLIN, settingsOf('en')))).toBe('9:05 PM');
        expect(plain(timeText(EVENING, BERLIN, settingsOf('en', { stundenformat: 'sprache' })))).toBe('9:05 PM');
    });

    it('has 24 or 12 hours where the Stundenformat says so', () => {
        expect(plain(timeText(EVENING, BERLIN, settingsOf('en', { stundenformat: 'h24' })))).toBe('21:05');
        expect(plain(timeText(EVENING, BERLIN, settingsOf('de', { stundenformat: 'h12' })))).toBe('9:05 PM');
    });

    it('is the one of the zone it is given', () => {
        expect(plain(timeText(EVENING, 'America/New_York', settingsOf('de')))).toBe('15:05');
    });
});

describe('AM and PM', () => {
    it('stand beside a time where the widget writes 12 hours', () => {
        expect(hasPeriod(settingsOf('en'))).toBe(true);
        expect(hasPeriod(settingsOf('de'))).toBe(false);
        expect(hasPeriod(settingsOf('de', { stundenformat: 'h12' }))).toBe(true);
        expect(hasPeriod(settingsOf('en', { stundenformat: 'h24' }))).toBe(false);
    });
});

describe('a time of day in parts, for a clock that draws each in its own size', () => {
    it('has its seconds and, with 12 hours, AM or PM after it', () => {
        expect(timeParts(EVENING, BERLIN, settingsOf('de'))).toEqual({ time: '21:05', seconds: '09' });
        expect(timeParts(EVENING, BERLIN, settingsOf('de', { stundenformat: 'h12' }))).toEqual({
            time: '9:05',
            seconds: '09',
            period: 'PM',
        });
    });

    it('has AM or PM before it where the language puts it there', () => {
        expect(timeParts(EVENING, BERLIN, settingsOf('zh-cn', { stundenformat: 'h12' }))).toEqual({
            time: '9:05',
            seconds: '09',
            period: '下午',
            periodFirst: true,
        });
    });
});

describe('a date', () => {
    /** Friday, 4 September 2026. */
    const FRIDAY = dayOfDate(Date.UTC(2026, 8, 4));

    it('is written by its Datumsformat in the language of the widget', () => {
        expect(dateText(FRIDAY, settingsOf('de'))).toBe('Freitag, 4. September');
        expect(dateText(FRIDAY, settingsOf('de', { datumsformat: 'lang' }))).toBe('Freitag, 4. September');
        expect(dateText(FRIDAY, settingsOf('de', { datumsformat: 'langJahr' }))).toBe('Freitag, 4. September 2026');
        expect(dateText(FRIDAY, settingsOf('de', { datumsformat: 'kurz' }))).toBe('Fr., 4. Sept.');
        expect(dateText(FRIDAY, settingsOf('en', { datumsformat: 'langJahr' }))).toBe('Friday, September 4, 2026');
    });

    it('has a short form with its names abbreviated', () => {
        expect(dateText(FRIDAY, settingsOf('de', { datumsformat: 'langJahr' }), true)).toBe('Fr., 4. Sept. 2026');
    });

    it('is written by the Datumsmuster, without one as DD.MM.YYYY', () => {
        const byPattern = (datumsmuster?: string): string =>
            dateText(FRIDAY, settingsOf('de', { datumsformat: 'muster', datumsmuster }));

        expect(byPattern('dddd, D. MMMM [KW]')).toBe('Freitag, 4. September KW');
        expect(byPattern('DD-MMM')).toBe('04-Sept');
        expect(byPattern(undefined)).toBe('04.09.2026');
        expect(byPattern(' ')).toBe('04.09.2026');
    });

    it('is written as ioBroker writes dates, without its format as DD.MM.YYYY', () => {
        expect(dateText(FRIDAY, settingsOf('de', { datumsformat: 'system' }, 'YYYY-MM-DD'))).toBe('2026-09-04');
        expect(dateText(FRIDAY, settingsOf('de', { datumsformat: 'system' }))).toBe('04.09.2026');
        expect(dateText(FRIDAY, settingsOf('de', { datumsformat: 'system' }, ''))).toBe('04.09.2026');
    });
});

describe('what a screen reader gets', () => {
    beforeEach(() => void vi.stubGlobal('window', { visRxWidget: {} }));
    afterEach(() => vi.unstubAllGlobals());

    const NOW = { at: EVENING, zone: BERLIN };

    it('is the time of day without its seconds, by the Stundenformat', () => {
        expect(plain(spokenTime(NOW, settingsOf('de')))).toBe('21:05');
        expect(plain(spokenTime(NOW, settingsOf('de', { stundenformat: 'h12' })))).toBe('9:05 PM');
    });

    it('says so where there is no time', () => {
        speak('de');

        expect(spokenTime(null, settingsOf('de'))).toBe('Keine Uhrzeit');
    });

    it('is the whole date, whatever the Datumsformat', () => {
        expect(spokenDate(NOW, 'de')).toBe('Freitag, 4. September 2026');
        expect(spokenDate({ at: EVENING, zone: 'Pacific/Kiritimati' }, 'en')).toBe('Saturday, September 5, 2026');
    });
});

describe('the widths of a time, in Ziffernplätze', () => {
    const SIZES = { digits: 64, period: 20 };

    it('are a Ziffernplatz, how far digits reach out of it, the colon and how far it rises, each in the size of the time', () => {
        const { digit, digitLeft, digitRight, colon, colonRise } = timeTexts(settingsOf('de'), SIZES);
        const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

        expect(digit).toMatchObject({ font: 64, sx: TIME_TEXT });
        expect(digit.texts()).toEqual(DIGITS);
        expect(digit).not.toHaveProperty('reach');
        expect(digitLeft).toMatchObject({ font: 64, sx: TIME_TEXT, reach: 'left' });
        expect(digitLeft.texts()).toEqual(DIGITS);
        expect(digitRight).toMatchObject({ font: 64, sx: TIME_TEXT, reach: 'right' });
        expect(digitRight.texts()).toEqual(DIGITS);
        expect(colon).toMatchObject({ font: 64, sx: TIME_TEXT });
        expect(colon.texts()).toEqual([':']);
        expect(colonRise).toMatchObject({ font: 64, sx: TIME_TEXT, reach: 'up' });
        expect(colonRise.texts()).toEqual(['H', ':']);
    });

    it('have AM and PM as the language writes them, in their own size, whatever the Stundenformat', () => {
        const periodIn = (lang: string): unknown => timeTexts(settingsOf(lang, { stundenformat: 'h24' }), SIZES).period;

        expect(periodIn('en')).toMatchObject({ font: 20, sx: TIME_TEXT });
        expect(timeTexts(settingsOf('en'), SIZES).period.texts()).toEqual(['AM', 'PM']);
        expect(
            timeTexts(settingsOf('es'), SIZES)
                .period.texts()
                .map(text => plain(text as string)),
        ).toEqual(['a. m.', 'p. m.']);
        expect(timeTexts(settingsOf('zh-cn', { stundenformat: 'h24' }), SIZES).period.texts()).toEqual([
            '上午',
            '下午',
        ]);
    });
});
