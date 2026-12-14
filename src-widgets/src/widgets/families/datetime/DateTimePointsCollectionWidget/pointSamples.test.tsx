/**
 * The widest texts the Zeitpunkte measure, by the settings of their entries: the plan counts with the widest of them,
 * so the size follows the settings, never the day (ADR-0122).
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/pointSamples.test
 * @remarks
 * The framing words are keys (here the keys themselves, their argument in brackets).
 */
import '@/testing/hostWidgetClass';

import { describe, expect, it } from 'vitest';

import { brokenSamples, valueSamples, type SampledEntry } from './pointSamples';
import { widestSublines } from './pointSublineText';

/** An entry: a Zeitpunkt in `auto` that goes on counting, unless it says otherwise. */
const entry = (settings: Partial<SampledEntry> = {}): SampledEntry => ({
    deutung: 'zeitpunkt',
    aufloesung: 'auto',
    nachAblauf: 'weiter',
    form: 'timestamp',
    ...settings,
});

/** The samples of one entry in German. */
const of = (settings: Partial<SampledEntry> = {}): string[] => valueSamples('de', [entry(settings)]);

/** The samples that stand behind now: after a word, „gerade eben“, „gestern“. */
const behindOf = (samples: string[]): string[] =>
    samples.filter(sample => /^datetime_(abstand|fertig_seit|gerade)/.test(sample) || sample === 'gestern');

describe('the widest values in two lines', () => {
    it('break each value at the blank that leaves the two lines most alike', () => {
        expect(brokenSamples(['23 Std. 59 Min.', 'heute', '88 Tage'])).toEqual([
            '23 Std.',
            '59 Min.',
            'heute',
            '88',
            'Tage',
        ]);
    });
});

describe('the widest values of an entry that goes on counting', () => {
    it('hold the longest duration and the day words both ways, „999+“, and the quiet word', () => {
        expect(of()).toEqual(
            expect.arrayContaining([
                '23 Std. 59 Min.',
                'heute',
                'morgen',
                '88 Tage',
                '999+ Tage',
                'datetime_abstand_vor(23 Std. 59 Min.)',
                'datetime_gerade_eben',
                'gestern',
                'datetime_abstand_vor(88 Tg.)',
                'datetime_abstand_vor(999+ Tg.)',
                'datetime_leer',
            ]),
        );
    });

    it('word a Restdauer run out „fertig seit …“, and „fertig“ without a moment', () => {
        const samples = of({ deutung: 'restdauer' });

        expect(samples).toEqual(
            expect.arrayContaining([
                'datetime_fertig_seit(23 Std. 59 Min.)',
                'datetime_fertig_seit(999+ Tg.)',
                'datetime_fertig',
            ]),
        );
        expect(samples.filter(sample => sample.startsWith('datetime_abstand_vor'))).toEqual([]);
    });

    it('word a change „seit …“, never over and never empty, whatever it shows once it would be over', () => {
        const samples = of({ deutung: 'aenderung', nachAblauf: 'fertig' });

        expect(samples).toEqual(expect.arrayContaining(['datetime_abstand_seit(23 Std. 59 Min.)']));
        expect(samples).not.toContain('datetime_vorbei');
        expect(samples).not.toContain('datetime_leer');
    });
});

describe('the widest values once an entry is over', () => {
    it('are only its word with `fertig`: „vorbei“, a Restdauer „fertig“', () => {
        expect(behindOf(of({ nachAblauf: 'fertig' }))).toEqual([]);
        expect(of({ nachAblauf: 'fertig' })).toContain('datetime_vorbei');
        expect(behindOf(of({ deutung: 'restdauer', nachAblauf: 'fertig' }))).toEqual([]);
        expect(of({ deutung: 'restdauer', nachAblauf: 'fertig' })).toContain('datetime_fertig');
    });

    it('are none with `ausblenden`, nor the quiet word: the row hides', () => {
        const samples = of({ nachAblauf: 'ausblenden' });

        expect(behindOf(samples)).toEqual([]);
        expect(samples).not.toContain('datetime_vorbei');
        expect(samples).not.toContain('datetime_leer');
        expect(samples).toContain('23 Std. 59 Min.');
    });
});

describe('the widest values by the resolution', () => {
    it('hold the clock form and the Abstand with seconds with `sekunden`', () => {
        expect(of({ aufloesung: 'sekunden' })).toEqual(
            expect.arrayContaining([
                '23:59:59',
                'datetime_abstand_vor(59 Min. 59 Sek.)',
                'datetime_abstand_vor(23 Std. 59 Min.)',
            ]),
        );
        expect(of()).not.toContain('23:59:59');
    });

    it('hold only day words with `tage`, and so with the form `tag`', () => {
        for (const samples of [of({ aufloesung: 'tage' }), of({ form: 'tag' })]) {
            expect(samples).toEqual(expect.arrayContaining(['heute', 'morgen', '999+ Tage', 'gestern']));
            expect(samples.filter(sample => sample.includes('Min.'))).toEqual([]);
        }
    });
});

describe('the widest values of a Termin from a list', () => {
    it('hold what lies ahead, that it runs and the quiet word, never what is over', () => {
        const samples = of({ deutung: 'termin', form: undefined });

        expect(samples).toEqual(
            expect.arrayContaining(['23 Std. 59 Min.', 'heute', '999+ Tage', 'datetime_laeuft', 'datetime_leer']),
        );
        expect(behindOf(samples)).toEqual([]);
        expect(samples).not.toContain('datetime_vorbei');
        expect(of({ deutung: 'termin', nachAblauf: 'ausblenden' })).not.toContain('datetime_leer');
    });

    it('hold „bis“ before the longest Unterzeile', () => {
        expect(widestSublines('de', 'h24', true)).toContain('datetime_bis(28. Sept. 2027, 22:58)');
    });
});

describe('the widest values of a list', () => {
    it('are those of every entry, each text once', () => {
        const samples = valueSamples('de', [entry({ nachAblauf: 'fertig' }), entry({ deutung: 'aenderung' })]);

        expect(samples).toEqual(expect.arrayContaining(['datetime_vorbei', 'datetime_abstand_seit(23 Std. 59 Min.)']));
        expect(new Set(samples).size).toBe(samples.length);
    });

    it('are none for an entry whose Deutung this version does not know: it shows „–“', () => {
        expect(of({ deutung: 'spaeter' })).toEqual([]);
    });

    it('are those of an entry that goes on counting where none is set up: the Ruhetext takes its place', () => {
        expect(valueSamples('de', [])).toEqual(of());
    });
});

describe('the widest Unterzeilen', () => {
    it('hold every weekday in every month with the time, and the date of another year', () => {
        const samples = widestSublines('de', 'h24');

        expect(samples).toEqual(expect.arrayContaining(['Mi., 23. Sept., 22:58', '28. Sept. 2027, 22:58']));
        expect(new Set(samples).size).toBe(12 * 7 + 12);
    });

    it('write the time by the Stundenformat', () => {
        expect(widestSublines('en', 'h12')).toContain('Wed, Sep 23, 10:58 PM');
        expect(widestSublines('en', 'h24')).toContain('Wed, Sep 23, 22:58');
    });
});
