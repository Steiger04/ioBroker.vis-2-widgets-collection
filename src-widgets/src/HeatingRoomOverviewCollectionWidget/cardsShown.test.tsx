/**
 * What the Raumübersicht's cards show for their entries, at the cards' derivations (ADR-0122 Nachtrag
 * 2026-11-29 K7): the plan's input, by the rule the cards draw with.
 *
 * @module HeatingRoomOverviewCollectionWidget/cardsShown.test
 * @remarks
 * Entries are read from widget data and values written by hand, as the pick stores them and the host
 * spreads them (`<id>.val`, `.q`); the dom project's stub translates to the key. The drawing itself is
 * pinned at the widget seam.
 */
import { describe, expect, it } from 'vitest';

import { readZone, type StateValues } from '../lib/heating/zoneReading';
import { zoneStatus } from '../lib/heating/zoneStatus';
import { compactCardsShown } from './CompactEntryCard';
import { entryCardsShown, type CardEntry } from './EntryCard';

import type { WidgetData } from '@iobroker/types-vis-2';

/** A zone with a set-point; the rest as a case binds it. */
const SETPOINT: WidgetData = { soll: 'dev.0.z.setpoint' };

/** The values of the zone's states, all reported; the set-point at 21 °C. */
const reported = (values: Record<string, unknown> = {}): StateValues =>
    Object.fromEntries(
        Object.entries({ setpoint: 21, ...values }).flatMap(([name, val]) => [
            [`dev.0.z.${name}.val`, val],
            [`dev.0.z.${name}.q`, 0],
        ]),
    ) as unknown as StateValues;

/** One entry read from its data and values. */
const entryOf = (data: WidgetData, values: Record<string, unknown> = {}): CardEntry => {
    const zone = readZone({ ...SETPOINT, ...data }, reported(values));
    return { zone, status: zoneStatus(zone, { now: 0, lang: 'en' }) };
};

/** A set-point only: no chip, no short line, no readings. */
const BARE = entryOf({});
/** Actual temperature and humidity bound. */
const READINGS = entryOf({ ist: 'dev.0.z.actual', luftfeuchte: 'dev.0.z.humidity' }, { actual: 20.5, humidity: 48 });
/** A valve of 23 %: the chip „Heizt“ and the quiet short line „Ventil 23 %“. */
const VALVE = entryOf({ ventilAnzahl: 1, ventil1: 'dev.0.z.valve' }, { valve: 23 });
/** Unreachable: the chip „Nicht erreichbar“ and the short line as Störung. */
const UNREACHABLE = entryOf(
    { erreichbarkeit: 'dev.0.z.unreach', erreichbarkeitZuordnung: { erreichbar: [false], unerreichbar: [true] } },
    { unreach: true },
);
/** A valve with a low battery: the chip „Heizt“ and the short line as Hinweis. */
const BATTERY = entryOf(
    {
        ventilAnzahl: 1,
        ventil1: 'dev.0.z.valve',
        batterieSchwach: 'dev.0.z.battery',
        batterieSchwachZuordnung: { schwach: [true], ok: [false] },
    },
    { valve: 23, battery: true },
);

describe('entryCardsShown: what the entry cards (Voll) show for the entries', () => {
    it.each<[string, CardEntry[], ReturnType<typeof entryCardsShown>]>([
        ['no entry', [], { chips: [], line: 'none', actual: false, humidity: false }],
        ['a set-point only', [BARE], { chips: [], line: 'none', actual: false, humidity: false }],
        ['actual temperature and humidity', [READINGS], { chips: [], line: 'none', actual: true, humidity: true }],
        [
            'a valve: its chip and the quiet short line',
            [VALVE],
            { chips: ['heating_status_heizt'], line: 'line', actual: false, humidity: false },
        ],
        [
            'unreachable: its chip and the short line as Störung',
            [UNREACHABLE],
            { chips: ['heating_status_unerreichbar'], line: 'message', actual: false, humidity: false },
        ],
        [
            'a Meldung beside a quiet line, a reading beside none: the strongest counts',
            [VALVE, BATTERY, READINGS, BARE],
            {
                chips: ['heating_status_heizt', 'heating_status_heizt'],
                line: 'message',
                actual: true,
                humidity: true,
            },
        ],
    ])('%s', (_case, entries, shown) => {
        expect(entryCardsShown(entries, 'en')).toEqual(shown);
    });
});

describe('compactCardsShown: what the compact cards (Einfach) show for the entries', () => {
    it.each<[string, CardEntry[], ReturnType<typeof compactCardsShown>]>([
        ['no entry', [], { chips: [], actual: false }],
        ['a set-point only', [BARE], { chips: [], actual: false }],
        ['an actual temperature', [READINGS], { chips: [], actual: true }],
        ['a valve: its chip', [VALVE], { chips: ['heating_status_heizt'], actual: false }],
        ['unreachable: the triangle in place of its chip', [UNREACHABLE], { chips: [], actual: false }],
        ['a low battery: the triangle in place of its chip „Heizt“', [BATTERY], { chips: [], actual: false }],
        [
            'a chip beside a triangle, a reading beside none',
            [VALVE, UNREACHABLE, READINGS],
            { chips: ['heating_status_heizt'], actual: true },
        ],
    ])('%s', (_case, entries, shown) => {
        expect(compactCardsShown(entries, 'en')).toEqual(shown);
    });
});
