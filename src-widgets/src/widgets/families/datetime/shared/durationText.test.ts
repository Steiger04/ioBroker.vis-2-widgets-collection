/**
 * A duration in at most two units of `Intl`: the Abstand of the Zeitpunkte, the Zeitunterschied of the Weltzeit.
 *
 * @module widgets/families/datetime/shared/durationText.test
 */
import { describe, expect, it } from 'vitest';

import { durationParts, durationText } from './durationText';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

describe('a duration', () => {
    it('rounds up or down to its smallest unit', () => {
        const de = { lang: 'de', smallest: 'minute' } as const;

        expect(durationText(41 * MINUTE + 10 * SECOND, { ...de, rounding: 'up' })).toBe('42 Min.');
        expect(durationText(42 * MINUTE + 50 * SECOND, { ...de, rounding: 'down' })).toBe('42 Min.');
        expect(durationText(42 * MINUTE, { ...de, rounding: 'up' })).toBe('42 Min.');
    });

    it('shows two units at most, the larger first, and leaves out a second one of zero', () => {
        const de = { lang: 'de', smallest: 'minute', rounding: 'down' } as const;

        expect(durationText(3 * HOUR + 12 * MINUTE + 40 * SECOND, de)).toBe('3 Std. 12 Min.');
        expect(durationText(8 * HOUR, de)).toBe('8 Std.');
        expect(durationText(25 * HOUR + 30 * MINUTE, de)).toBe('25 Std. 30 Min.');
        expect(durationText(3 * HOUR + 12 * MINUTE, { ...de, lang: 'en' })).toBe('3 hr 12 min');
    });

    it('rounds at the last unit it shows, into the larger one', () => {
        const up = { lang: 'de', smallest: 'minute', rounding: 'up' } as const;

        expect(durationText(59 * MINUTE + 1 * SECOND, up)).toBe('1 Std.');
        expect(durationText(1 * HOUR + 59 * MINUTE + 1 * SECOND, up)).toBe('2 Std.');
        expect(durationText(2 * HOUR + 1 * SECOND, up)).toBe('2 Std. 1 Min.');
    });

    it('takes a sign as asked, with the minus of typesetting, and rounds what it is worth', () => {
        const signed = { lang: 'de', smallest: 'minute', rounding: 'down', signed: true } as const;

        expect(durationText(8 * HOUR, signed)).toBe('+8 Std.');
        expect(durationText(-(4 * HOUR + 30 * MINUTE), signed)).toBe('\u22124 Std. 30 Min.');
        expect(durationText(-(42 * MINUTE + 50 * SECOND), { ...signed, signed: false })).toBe('42 Min.');
        expect(durationText(-(41 * MINUTE + 10 * SECOND), { ...signed, rounding: 'up' })).toBe('\u221242 Min.');
    });

    it('is nothing when it rounds to nothing, without a sign', () => {
        const de = { lang: 'de', smallest: 'minute', rounding: 'down', signed: true } as const;

        expect(durationText(0, de)).toBe('');
        expect(durationText(59 * SECOND, de)).toBe('');
        expect(durationText(-59 * SECOND, de)).toBe('');
        expect(durationText(1 * SECOND, { ...de, rounding: 'up' })).toBe('+1 Min.');
    });

    it('shows seconds as the smallest unit below an hour only', () => {
        const seconds = { lang: 'de', smallest: 'second', rounding: 'down' } as const;

        expect(durationText(20 * SECOND + 700, seconds)).toBe('20 Sek.');
        expect(durationText(3 * MINUTE + 20 * SECOND + 700, seconds)).toBe('3 Min. 20 Sek.');
        expect(durationText(1 * HOUR + 2 * MINUTE + 30 * SECOND, seconds)).toBe('1 Std. 2 Min.');
        expect(durationText(59 * MINUTE + 59 * SECOND + 1, { ...seconds, rounding: 'up' })).toBe('1 Std.');
    });

    it('comes in parts, so each digit can stand in a digit place', () => {
        const signed = { lang: 'de', smallest: 'minute', rounding: 'down', signed: true } as const;

        expect(durationParts(-(4 * HOUR + 30 * MINUTE), signed)).toEqual([
            { type: 'minusSign', value: '\u2212' },
            { type: 'integer', value: '4' },
            { type: 'literal', value: ' ' },
            { type: 'unit', value: 'Std.' },
            { type: 'literal', value: ' ' },
            { type: 'integer', value: '30' },
            { type: 'literal', value: ' ' },
            { type: 'unit', value: 'Min.' },
        ]);
        expect(durationParts(3 * MINUTE, { ...signed, lang: 'zh-cn', signed: false })).toEqual([
            { type: 'integer', value: '3' },
            { type: 'unit', value: '分钟' },
        ]);
        expect(durationParts(0, signed)).toEqual([]);
    });
});
