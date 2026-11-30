/**
 * Kern-Meldungen and Servicemeldungen of one device merged into its rows: one row per cause, the
 * Servicemeldung of a bound Bedeutung joins the Meldung of its cause, the rest stand alone.
 *
 * @module lib/heating/mergedMessages.test
 */
import { describe, expect, it } from 'vitest';

import { mergeMessages, type MergeableServiceMessage } from './mergedMessages';

import type { DeviceMessage } from './deviceMessages';

const DEVICE = 'hm.000A';
const T0 = Date.UTC(2026, 10, 20, 7, 0);
const T1 = Date.UTC(2026, 10, 22, 7, 0);
const T2 = Date.UTC(2026, 10, 24, 7, 0);

/** The Meldung „not reachable“ of the core, since `since`. */
const unreachable = (since: number | undefined): DeviceMessage => ({
    cause: 'unerreichbar',
    level: 'störung',
    text: 'heating_hinweis_keine_verbindung',
    shortText: 'heating_status_unerreichbar',
    since,
});

/** A Servicemeldung of the device. */
const alarm = (
    name: string,
    status: MergeableServiceMessage['status'],
    seit: number | undefined,
): MergeableServiceMessage => ({
    id: `${DEVICE}.0.${name}_ALARM`,
    name,
    text: name === 'UNREACH' ? 'heating_servicemeldung_unreach' : name,
    status,
    seit,
});

/** The bound reachability of the device. */
const BOUND = { erreichbarkeit: `${DEVICE}.0.UNREACH` };

describe('mergeMessages', () => {
    it('keeps the core alone without the Zusatz', () => {
        expect(mergeMessages([unreachable(T1)], [], BOUND)).toEqual([
            {
                key: 'unerreichbar',
                cause: 'unerreichbar',
                level: 'störung',
                text: 'heating_hinweis_keine_verbindung',
                shortText: 'heating_status_unerreichbar',
                since: T1,
            },
        ]);
    });

    it('makes the Meldung and the Servicemeldung of its bound Bedeutung one row, since the earlier', () => {
        expect(mergeMessages([unreachable(T2)], [alarm('UNREACH', 'offen', T1)], BOUND)).toEqual([
            {
                key: 'unerreichbar',
                cause: 'unerreichbar',
                level: 'störung',
                text: 'heating_hinweis_keine_verbindung',
                shortText: 'heating_status_unerreichbar',
                since: T1,
                serviceMessage: { id: `${DEVICE}.0.UNREACH_ALARM`, status: 'offen' },
            },
        ]);
        expect(mergeMessages([unreachable(T0)], [alarm('UNREACH', 'quittiert', T1)], BOUND)[0]?.since).toBe(T0);
        expect(mergeMessages([unreachable(undefined)], [alarm('UNREACH', 'offen', T1)], BOUND)[0]?.since).toBe(T1);
    });

    it('gives a Servicemeldung without a bound Bedeutung a row of its own, after the core', () => {
        const rows = mergeMessages([unreachable(T2)], [alarm('LOW_BAT', 'offen', T1)], BOUND);
        expect(rows.map(row => [row.key, row.text, row.level, row.since, row.serviceMessage?.status])).toEqual([
            ['unerreichbar', 'heating_hinweis_keine_verbindung', 'störung', T2, undefined],
            [`zentrale:${DEVICE}.0.LOW_BAT_ALARM`, 'LOW_BAT', 'hinweis', T1, 'offen'],
        ]);
    });

    it('keeps the cause of a bound Servicemeldung whose Meldung the core does not report (any more)', () => {
        expect(mergeMessages([], [alarm('UNREACH', 'quittiert', T1)], BOUND)).toEqual([
            {
                key: 'unerreichbar',
                cause: 'unerreichbar',
                level: 'störung',
                text: 'heating_servicemeldung_unreach',
                shortText: 'heating_servicemeldung_unreach',
                since: T1,
                serviceMessage: { id: `${DEVICE}.0.UNREACH_ALARM`, status: 'quittiert' },
            },
        ]);
    });

    it('tones a Servicemeldung of a foreign device by the cause of its known name, else as a Hinweis', () => {
        const rows = mergeMessages(
            [],
            [alarm('UNREACH', 'offen', T0), alarm('STICKY_UNREACH', 'offen', T1), alarm('ODD', 'offen', T2)],
            {},
        );
        expect(rows.map(row => [row.key, row.cause, row.level])).toEqual([
            [`zentrale:${DEVICE}.0.UNREACH_ALARM`, undefined, 'störung'],
            [`zentrale:${DEVICE}.0.STICKY_UNREACH_ALARM`, undefined, 'hinweis'],
            [`zentrale:${DEVICE}.0.ODD_ALARM`, undefined, 'hinweis'],
        ]);
    });
});
