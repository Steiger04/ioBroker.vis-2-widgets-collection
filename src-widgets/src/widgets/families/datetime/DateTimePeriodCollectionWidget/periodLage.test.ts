/**
 * The Gültigkeit and the Lage of a Zeitraum (ADR-0137): from the values alone, then with the widget's „now“ in its
 * zone — the Bis day counted in, Tageszeiten over midnight and on Wochentage, the nights the clocks change.
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/periodLage.test
 */
import { describe, expect, it } from 'vitest';

import { periodLage, periodValidity, type PeriodEnd, type PeriodLage } from './periodLage';

const DAY = 86_400_000;
const HOUR = 3_600_000;
const BERLIN = 'Europe/Berlin';

/** A calendar day by its date. */
const day = (date: string): PeriodEnd => ({ kind: 'day', day: Date.parse(`${date}T00:00:00Z`) / DAY });
/** A Tageszeit by its clock digits. */
const time = (clock: string): PeriodEnd => {
    const [hours, minutes] = clock.split(':').map(Number);
    return { kind: 'time', time: hours * HOUR + minutes * 60_000 };
};
/** A Zeitpunkt by its ISO text. */
const moment = (iso: string): PeriodEnd => ({ kind: 'moment', at: Date.parse(iso) });
const LEER: PeriodEnd = { kind: 'leer' };
const UNLESBAR: PeriodEnd = { kind: 'unlesbar' };

/** The widget's „now“ in Berlin. */
const at = (iso: string): { at: number; zone: string } => ({ at: Date.parse(iso), zone: BERLIN });

describe('the Gültigkeit of a Zeitraum, without the clock', () => {
    it('takes one Kalendertag as a range, Bis before Von as invalid', () => {
        expect(periodValidity('kalendertage', day('2026-09-04'), day('2026-09-04'))).toEqual({ kind: 'gueltig' });
        expect(periodValidity('kalendertage', day('2026-09-05'), day('2026-09-04'))).toEqual({
            kind: 'ungueltig',
            cause: 'bisVorVon',
        });
    });

    it('takes equal Zeitpunkte as invalid, as Bis before Von', () => {
        const von = moment('2026-09-04T10:00:00Z');
        expect(periodValidity('zeitpunkte', von, von)).toEqual({ kind: 'ungueltig', cause: 'gleich' });
        expect(periodValidity('zeitpunkte', von, moment('2026-09-04T09:59:00Z'))).toEqual({
            kind: 'ungueltig',
            cause: 'bisVorVon',
        });
        expect(periodValidity('zeitpunkte', von, moment('2026-09-04T10:01:00Z'))).toEqual({ kind: 'gueltig' });
    });

    it('takes Tageszeiten whenever they differ: over midnight and until midnight; equal ones are invalid', () => {
        expect(periodValidity('tageszeiten', time('22:00'), time('06:00'))).toEqual({ kind: 'gueltig' });
        expect(periodValidity('tageszeiten', time('22:00'), time('00:00'))).toEqual({ kind: 'gueltig' });
        expect(periodValidity('tageszeiten', time('10:00'), time('10:00'))).toEqual({
            kind: 'ungueltig',
            cause: 'gleich',
        });
    });

    it('tells nicht gesetzt from ungültig: an empty end is no error, an unreadable one is', () => {
        expect(periodValidity('tageszeiten', LEER, time('06:00'))).toEqual({ kind: 'nichtGesetzt' });
        expect(periodValidity('tageszeiten', time('06:00'), LEER)).toEqual({ kind: 'nichtGesetzt' });
        expect(periodValidity('tageszeiten', UNLESBAR, LEER)).toEqual({ kind: 'ungueltig', cause: 'vonUnlesbar' });
        expect(periodValidity('tageszeiten', LEER, UNLESBAR)).toEqual({ kind: 'ungueltig', cause: 'bisUnlesbar' });
        expect(periodValidity('tageszeiten', UNLESBAR, UNLESBAR)).toEqual({
            kind: 'ungueltig',
            cause: 'vonUnlesbar',
        });
    });

    it('waits while an end loads', () => {
        expect(periodValidity('tageszeiten', { kind: 'laedt' }, time('06:00'))).toEqual({ kind: 'laedt' });
    });
});

/** The Lage of Von and Bis of an Art, at a moment in Berlin. */
const lageOf = (
    art: 'kalendertage' | 'tageszeiten' | 'zeitpunkte',
    von: PeriodEnd,
    bis: PeriodEnd,
    iso: string | undefined,
    extra: { weekdays?: readonly number[]; off?: boolean } = {},
): PeriodLage =>
    periodLage({ art, von, bis, weekdays: extra.weekdays, off: extra.off ?? false }, iso ? at(iso) : undefined);

describe('the Lage of Kalendertage: the Bis day counts in', () => {
    it('runs all of a one-day Zeitraum, up to the start of the next day in the zone', () => {
        expect(lageOf('kalendertage', day('2026-09-04'), day('2026-09-04'), '2026-09-04T21:59:00Z')).toEqual({
            kind: 'laeuft',
            start: Date.parse('2026-09-03T22:00:00Z'),
            end: Date.parse('2026-09-04T22:00:00Z'),
        });
        expect(lageOf('kalendertage', day('2026-09-04'), day('2026-09-04'), '2026-09-04T22:00:00Z').kind).toBe(
            'vorbei',
        );
    });

    it('is planned before Von starts in the zone', () => {
        expect(lageOf('kalendertage', day('2026-09-05'), day('2026-09-07'), '2026-09-04T21:59:00Z')).toEqual({
            kind: 'geplant',
            start: Date.parse('2026-09-04T22:00:00Z'),
            end: Date.parse('2026-09-07T22:00:00Z'),
        });
    });
});

describe('the Lage of Zeitpunkte', () => {
    const von = moment('2026-09-04T10:00:00Z');
    const bis = moment('2026-09-04T14:00:00Z');

    it('is planned, runs and is past; Bis does not count in', () => {
        expect(lageOf('zeitpunkte', von, bis, '2026-09-04T09:59:00Z').kind).toBe('geplant');
        expect(lageOf('zeitpunkte', von, bis, '2026-09-04T10:00:00Z')).toEqual({
            kind: 'laeuft',
            start: Date.parse('2026-09-04T10:00:00Z'),
            end: Date.parse('2026-09-04T14:00:00Z'),
        });
        expect(lageOf('zeitpunkte', von, bis, '2026-09-04T14:00:00Z').kind).toBe('vorbei');
    });
});

describe('the Lage of Tageszeiten', () => {
    it('runs 22–6 over midnight, on through Fr. 23:59 → Sa. 00:00', () => {
        const nacht = { start: Date.parse('2026-09-04T20:00:00Z'), end: Date.parse('2026-09-05T04:00:00Z') };
        expect(lageOf('tageszeiten', time('22:00'), time('06:00'), '2026-09-04T21:59:00Z')).toEqual({
            kind: 'laeuft',
            ...nacht,
        });
        expect(lageOf('tageszeiten', time('22:00'), time('06:00'), '2026-09-04T22:00:00Z')).toEqual({
            kind: 'laeuft',
            ...nacht,
        });
    });

    it('runs 22–00:00 until midnight, then is planned for the next evening', () => {
        expect(lageOf('tageszeiten', time('22:00'), time('00:00'), '2026-09-04T21:30:00Z')).toEqual({
            kind: 'laeuft',
            start: Date.parse('2026-09-04T20:00:00Z'),
            end: Date.parse('2026-09-04T22:00:00Z'),
        });
        expect(lageOf('tageszeiten', time('22:00'), time('00:00'), '2026-09-04T22:00:00Z')).toEqual({
            kind: 'geplant',
            start: Date.parse('2026-09-05T20:00:00Z'),
            end: Date.parse('2026-09-05T22:00:00Z'),
        });
    });

    it('counts the Wochentag for the beginning: Fr. 22–6 and „Mo–Fr 22–6“ run Sa. 03:00, not Mo. 03:00', () => {
        expect(
            lageOf('tageszeiten', time('22:00'), time('06:00'), '2026-09-05T01:00:00Z', { weekdays: [5] }).kind,
        ).toBe('laeuft');
        const werktags = [1, 2, 3, 4, 5];
        expect(
            lageOf('tageszeiten', time('22:00'), time('06:00'), '2026-09-05T01:00:00Z', { weekdays: werktags }).kind,
        ).toBe('laeuft');
        expect(
            lageOf('tageszeiten', time('22:00'), time('06:00'), '2026-09-07T01:00:00Z', { weekdays: werktags }),
        ).toEqual({
            kind: 'geplant',
            start: Date.parse('2026-09-07T20:00:00Z'),
            end: Date.parse('2026-09-08T04:00:00Z'),
        });
    });

    it('runs on no day with Wochentage []', () => {
        expect(lageOf('tageszeiten', time('22:00'), time('06:00'), '2026-09-04T21:00:00Z', { weekdays: [] })).toEqual({
            kind: 'keinTag',
        });
    });

    it('does not run 02:00–03:00 in the night the clocks spring forward', () => {
        for (const iso of ['2026-03-29T00:30:00Z', '2026-03-29T00:59:00Z', '2026-03-29T01:00:00Z']) {
            expect(lageOf('tageszeiten', time('02:00'), time('03:00'), iso)).toEqual({
                kind: 'geplant',
                start: Date.parse('2026-03-30T00:00:00Z'),
                end: Date.parse('2026-03-30T01:00:00Z'),
            });
        }
    });

    it('runs 01:30–02:30 an hour longer in the night the clocks fall back: while the clock shows a time in it', () => {
        const herbst = { start: Date.parse('2026-10-24T23:30:00Z'), end: Date.parse('2026-10-25T01:30:00Z') };
        expect(lageOf('tageszeiten', time('01:30'), time('02:30'), '2026-10-24T23:30:00Z')).toEqual({
            kind: 'laeuft',
            ...herbst,
        });
        // 02:15 the second time round, on winter time.
        expect(lageOf('tageszeiten', time('01:30'), time('02:30'), '2026-10-25T01:15:00Z')).toEqual({
            kind: 'laeuft',
            ...herbst,
        });
        expect(lageOf('tageszeiten', time('01:30'), time('02:30'), '2026-10-25T01:30:00Z').kind).toBe('geplant');
    });
});

describe('the order of the Lagen', () => {
    it('puts ungültig before nicht gesetzt and aus, nicht gesetzt before aus', () => {
        expect(lageOf('tageszeiten', time('10:00'), time('10:00'), '2026-09-04T12:05:00Z', { off: true })).toEqual({
            kind: 'ungueltig',
            cause: 'gleich',
        });
        expect(lageOf('tageszeiten', LEER, time('10:00'), '2026-09-04T12:05:00Z', { off: true })).toEqual({
            kind: 'nichtGesetzt',
        });
        expect(lageOf('tageszeiten', time('22:00'), time('06:00'), '2026-09-04T12:05:00Z', { off: true })).toEqual({
            kind: 'aus',
        });
    });

    it('puts aus before an keinem Tag', () => {
        expect(
            lageOf('tageszeiten', time('22:00'), time('06:00'), '2026-09-04T12:05:00Z', { off: true, weekdays: [] }),
        ).toEqual({ kind: 'aus' });
    });

    it('keeps the Lagen that need no clock without a known now, and has none of the others', () => {
        expect(lageOf('zeitpunkte', moment('2026-09-04T10:00:00Z'), moment('2026-09-04T09:00:00Z'), undefined)).toEqual(
            {
                kind: 'ungueltig',
                cause: 'bisVorVon',
            },
        );
        expect(lageOf('zeitpunkte', LEER, LEER, undefined)).toEqual({ kind: 'nichtGesetzt' });
        expect(lageOf('tageszeiten', time('22:00'), time('06:00'), undefined, { off: true })).toEqual({ kind: 'aus' });
        expect(lageOf('tageszeiten', time('22:00'), time('06:00'), undefined, { weekdays: [] })).toEqual({
            kind: 'ohneJetzt',
        });
        expect(lageOf('kalendertage', day('2026-09-04'), day('2026-09-04'), undefined)).toEqual({ kind: 'ohneJetzt' });
    });
});
