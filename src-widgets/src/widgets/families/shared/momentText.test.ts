import { describe, expect, it } from 'vitest';

import { formatSince } from './momentText';

const at = (...parts: [number, number, number, number, number]): number => new Date(...parts).getTime();

describe('since when something holds', () => {
    const now = at(2026, 11, 17, 9, 30);

    it.each<[string, number, string, string]>([
        ['today', at(2026, 11, 17, 0, 5), 'de', '00:05'],
        ['yesterday, less than a day ago', at(2026, 11, 16, 22, 2), 'de', '16.12., 22:02'],
        ['almost a year ago', at(2025, 11, 18, 22, 2), 'de', '18.12., 22:02'],
        ['longer ago: the day alone would name the last one', at(2025, 10, 3, 22, 2), 'de', '03.11.2025, 22:02'],
        ['today in a language of 12 hours', at(2026, 11, 17, 8, 5), 'en', '08:05 AM'],
    ])('%s', (_name, time, lang, text) => {
        expect(formatSince(time, now, lang)).toBe(text);
    });
});
