/**
 * The Kreiszuordnung read by one rule (ADR-0121 Nachtrag 2026-11-29, K5; CONTEXT „Kreiszuordnung“):
 * a valve names the Eintragsnummer of its zone; a reference with no list entry behind it counts as
 * none — the valve is „ohne Zone“.
 *
 * @module widgets/families/heating/shared/valveListShape.test
 * @remarks
 * Pure function at its interface: the widget data and the entry count in, per valve its zone, per
 * zone its valves and the valves without a zone out.
 */
import { describe, expect, it } from 'vitest';

import type { WidgetData } from '@iobroker/types-vis-2';

import { circuitAssignmentOf } from './valveListShape';

/** Three list entries; one valve per reference case. */
const ENTRIES = 3;

describe('Kreiszuordnung — the zone of one valve', () => {
    it.each<[string, unknown, number | undefined]>([
        ['a missing reference', undefined, undefined],
        ['reference 0', 0, undefined],
        ['a negative reference', -2, undefined],
        ['a reference that is no whole number', 1.5, undefined],
        ['a reference that is no number', 'x', undefined],
        ['a reference beyond the entries', 4, undefined],
        ['the first entry', 1, 1],
        ['the last entry', 3, 3],
        ['a reference stored as text', '2', 2],
    ])('%s', (_case, reference, zone) => {
        const data: WidgetData = {
            ventilAnzahl: 1,
            ventil1: 'v.1',
            ...(reference === undefined ? {} : { ventil1Zone: reference }),
        };

        expect(circuitAssignmentOf(data, ENTRIES).zoneOf(1)).toBe(zone);
    });
});

describe('Kreiszuordnung — the valves of a zone and the valves without a zone', () => {
    /** Six valves: two in zone 2, one in zone 3, three without a zone (none, beyond, 0). */
    const DATA: WidgetData = {
        ventilAnzahl: 6,
        ventil1Zone: 2,
        ventil2Zone: 3,
        ventil3Zone: 4,
        ventil5Zone: 2,
        ventil6Zone: 0,
        // Beyond the counter: no valve.
        ventil7Zone: 1,
    };

    it('lists the valves of each zone in valve order', () => {
        const assignment = circuitAssignmentOf(DATA, ENTRIES);

        expect([1, 2, 3].map(zone => assignment.valvesOf(zone))).toEqual([[], [1, 5], [2]]);
    });

    it('lists the valves without a zone in valve order, those of a removed entry included', () => {
        expect(circuitAssignmentOf(DATA, ENTRIES).unassigned).toEqual([3, 4, 6]);
    });

    it('takes every valve for „ohne Zone“ while there are no entries', () => {
        const assignment = circuitAssignmentOf(DATA, 0);

        expect(assignment.unassigned).toEqual([1, 2, 3, 4, 5, 6]);
        expect(assignment.valvesOf(2)).toEqual([]);
    });

    it('reads nothing without valves', () => {
        expect(circuitAssignmentOf({ ventil1Zone: 1 }, ENTRIES).unassigned).toEqual([]);
        expect(circuitAssignmentOf({ ventil1Zone: 1 }, ENTRIES).valvesOf(1)).toEqual([]);
    });
});
