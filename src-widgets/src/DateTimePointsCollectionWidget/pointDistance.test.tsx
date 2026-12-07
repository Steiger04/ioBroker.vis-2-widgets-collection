/**
 * The Abstand of a Zeitpunkte row in the resolution `auto`: ahead of now without a word, rounded up; behind now
 * „vor …“, rounded down; under a minute behind „gerade eben“; from 24 hours on the word of the day in the widget's
 * zone. Number and unit come from `Intl`, the framing words are keys (here the keys themselves).
 *
 * @module DateTimePointsCollectionWidget/pointDistance.test
 */
import '../lib/testing/hostWidgetClass';

import { beforeEach, describe, expect, it } from 'vitest';

import { LANGUAGES } from '../lib/testing/hostLanguage';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { distanceSamples, distanceText } from './pointDistance';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** 14:05 on Friday, 4 September 2026, in Berlin. */
const NOW = { at: PRUEFMOMENT, zone: 'Europe/Berlin' };

const ahead = (ms: number, lang = 'de'): string => distanceText(PRUEFMOMENT + ms, NOW, lang);
const behind = (ms: number, lang = 'de'): string => distanceText(PRUEFMOMENT - ms, NOW, lang);

beforeEach(() => setDeviceClock());

describe('the Abstand ahead of now', () => {
    it('counts minutes under an hour, rounded up', () => {
        expect(ahead(42 * MINUTE)).toBe('42 Min.');
        expect(ahead(41 * MINUTE + 1 * SECOND)).toBe('42 Min.');
        expect(ahead(30 * SECOND)).toBe('1 Min.');
    });

    it('counts hours and minutes up to 24 hours, rounded up', () => {
        expect(ahead(3 * HOUR + 12 * MINUTE)).toBe('3 Std. 12 Min.');
        expect(ahead(3 * HOUR + 11 * MINUTE + 1 * SECOND)).toBe('3 Std. 12 Min.');
        expect(ahead(8 * HOUR)).toBe('8 Std.');
        // 59:01 rounds up into the next hour.
        expect(ahead(59 * MINUTE + 1 * SECOND)).toBe('1 Std.');
    });

    it('names the day from 24 hours on, in the widget’s zone: tomorrow, then the days in the long form alone', () => {
        // Saturday 15:05.
        expect(ahead(DAY + HOUR)).toBe('morgen');
        // Monday 00:30: three calendar days on, though less than 58 hours.
        expect(ahead(2 * DAY + 10 * HOUR + 25 * MINUTE)).toBe('3 Tage');
        expect(ahead(23 * DAY)).toBe('23 Tage');
    });

    it('counts calendar days of the zone, not 24 hours: the same moment is 2 days on in Berlin, tomorrow in Auckland', () => {
        // Sunday 13:30 in Berlin, Sunday 23:30 in Auckland, where now is Saturday 00:05.
        const sunday = PRUEFMOMENT + DAY + 23 * HOUR + 25 * MINUTE;

        expect(distanceText(sunday, NOW, 'de')).toBe('2 Tage');
        expect(distanceText(sunday, { at: PRUEFMOMENT, zone: 'Pacific/Auckland' }, 'de')).toBe('morgen');
    });
});

describe('the Abstand behind now', () => {
    it('is „gerade eben“ under a minute, also at now itself', () => {
        expect(behind(0)).toBe('datetime_gerade_eben');
        expect(behind(59 * SECOND)).toBe('datetime_gerade_eben');
    });

    it('counts minutes and hours, rounded down, after „vor“', () => {
        expect(behind(MINUTE)).toBe('datetime_abstand_vor(1 Min.)');
        expect(behind(3 * MINUTE + 59 * SECOND)).toBe('datetime_abstand_vor(3 Min.)');
        expect(behind(3 * HOUR + 12 * MINUTE + 59 * SECOND)).toBe('datetime_abstand_vor(3 Std. 12 Min.)');
        expect(behind(23 * HOUR + 59 * MINUTE + 59 * SECOND)).toBe('datetime_abstand_vor(23 Std. 59 Min.)');
    });

    it('names the day from 24 hours on: yesterday, then the days in the short form after „vor“', () => {
        // Thursday 13:05.
        expect(behind(DAY + HOUR)).toBe('gestern');
        expect(behind(3 * DAY)).toBe('datetime_abstand_vor(3 Tg.)');
    });
});

describe('the Abstand behind now by the word of its Deutung', () => {
    it('stands after „seit“ for a change and after „fertig seit“ for a Restdauer run out, in hours and in days', () => {
        expect(distanceText(PRUEFMOMENT - 12 * MINUTE, NOW, 'de', 'seit')).toBe('datetime_abstand_seit(12 Min.)');
        expect(distanceText(PRUEFMOMENT - 3 * DAY, NOW, 'de', 'seit')).toBe('datetime_abstand_seit(3 Tg.)');
        expect(distanceText(PRUEFMOMENT - 12 * MINUTE, NOW, 'de', 'fertig')).toBe('datetime_fertig_seit(12 Min.)');
        expect(distanceText(PRUEFMOMENT - 3 * DAY, NOW, 'de', 'fertig')).toBe('datetime_fertig_seit(3 Tg.)');
    });

    it('keeps „gestern“ and „gerade eben“ alone, as for „vor“, and ahead no word', () => {
        for (const word of ['seit', 'fertig'] as const) {
            expect(distanceText(PRUEFMOMENT - DAY - HOUR, NOW, 'de', word)).toBe('gestern');
            expect(distanceText(PRUEFMOMENT - 20 * SECOND, NOW, 'de', word)).toBe('datetime_gerade_eben');
            expect(distanceText(PRUEFMOMENT + 42 * MINUTE, NOW, 'de', word)).toBe('42 Min.');
        }
    });
});

describe('the Abstand in English', () => {
    it('writes number and unit as the language does', () => {
        expect(ahead(42 * MINUTE, 'en')).toBe('42 min');
        expect(ahead(3 * HOUR + 12 * MINUTE, 'en')).toBe('3 hr 12 min');
        expect(ahead(DAY + HOUR, 'en')).toBe('tomorrow');
        expect(ahead(23 * DAY, 'en')).toBe('23 days');
        expect(behind(DAY + HOUR, 'en')).toBe('yesterday');
        expect(behind(3 * DAY, 'en')).toBe('datetime_abstand_vor(3 days)');
    });
});

describe('the widest Abstände a language writes', () => {
    it('holds the longest duration ahead and behind, and the day words both ways', () => {
        expect(distanceSamples('de')).toEqual(
            expect.arrayContaining([
                '23 Std. 59 Min.',
                'datetime_abstand_vor(23 Std. 59 Min.)',
                'datetime_gerade_eben',
                'morgen',
                'gestern',
                '88 Tage',
                'datetime_abstand_vor(88 Tg.)',
            ]),
        );
    });

    it('holds them after every word its entries use, and only those', () => {
        const samples = distanceSamples('de', ['seit', 'fertig']);

        expect(samples).toEqual(
            expect.arrayContaining([
                'datetime_abstand_seit(23 Std. 59 Min.)',
                'datetime_fertig_seit(23 Std. 59 Min.)',
                'datetime_fertig_seit(88 Tg.)',
                '23 Std. 59 Min.',
            ]),
        );
        expect(samples.filter(sample => sample.startsWith('datetime_abstand_vor'))).toEqual([]);
        // Each text once: they are measured by their text.
        expect(new Set(samples).size).toBe(samples.length);
    });
});

describe.each(LANGUAGES)('the Abstand in %s', lang => {
    const cases = [ahead(42 * MINUTE, lang), ahead(3 * HOUR + 12 * MINUTE, lang), ahead(23 * DAY, lang)];
    const behindCases = [behind(3 * MINUTE, lang), behind(5 * HOUR, lang), behind(3 * DAY, lang)];

    it('is never empty, and every number has its unit', () => {
        for (const text of [...cases, ...behindCases, ahead(DAY + HOUR, lang), behind(DAY + HOUR, lang)]) {
            expect(text.trim()).not.toBe('');
        }
        for (const text of cases) {
            // A unit beside every number: letters (or CJK signs) after the digits.
            expect(text).toMatch(/^\d+\s?\p{L}/u);
            expect(text).not.toMatch(/\d\s*$/);
        }
        for (const text of behindCases) {
            expect(text).toMatch(/\(\d+\s?\p{L}.*\)$/u);
        }
    });

    it('writes its numbers in Latin digits, so each stands in a Ziffernplatz', () => {
        for (const text of [...cases, ...behindCases]) {
            expect(text.replace(/datetime_abstand_vor/, '')).toMatch(/[0-9]/);
            expect(text).not.toMatch(/[^\P{Nd}0-9]/u);
        }
    });
});

describe('the samples of the widest values by the settings', () => {
    it('measure the clock form and the Abstand with seconds once an entry counts seconds', () => {
        const samples = distanceSamples('de', ['vor', 'fertig'], { seconds: true });

        expect(samples).toEqual(
            expect.arrayContaining([
                '23:59:59',
                'datetime_abstand_vor(59 Min. 59 Sek.)',
                'datetime_fertig_seit(59 Min. 59 Sek.)',
            ]),
        );
        expect(distanceSamples('de', ['vor'])).not.toContain('23:59:59');
    });

    it('measure the words of the end once an entry shows only its word', () => {
        expect(distanceSamples('de', ['vor'], { words: true })).toEqual(
            expect.arrayContaining(['datetime_vorbei', 'datetime_fertig']),
        );
        expect(distanceSamples('de', ['vor'])).not.toContain('datetime_vorbei');
    });
});
