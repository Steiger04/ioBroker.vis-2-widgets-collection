/**
 * Gerätelesung — what the bound data of one device say, at the module's interface (stage-3 spec
 * „Gemeinsame Bausteine“ Nr. 3, ADR-0119 Nachtrag 2026-11-29).
 *
 * @module lib/heating/deviceReading.test
 * @remarks
 * Runs in the dom project (`DOM_TS_TESTS`): the display text of a neutral value is translated, and
 * the stub's `t` returns the key. Widget data and values are written by hand, as the host stores
 * and spreads them: `<id>.val`, `.q`, `.lc`, `.ts`.
 */
import { describe, expect, it } from 'vitest';

import { readDevice } from './deviceReading';

import type { StateValues } from './zoneReading';
import type { WidgetData } from '@iobroker/types-vis-2';

const UNREACH = 'dev.0.thermostat.0.UNREACH';
const RSSI = 'dev.0.thermostat.0.RSSI_DEVICE';

/** One reported value: `val`, `q = 0`, `lc`. */
const reported = (id: string, val: unknown, lc = 10): StateValues =>
    ({ [`${id}.val`]: val, [`${id}.q`]: 0, [`${id}.lc`]: lc }) as StateValues;

describe('the Bedeutungen of a device', () => {
    const DATA: WidgetData = {
        erreichbarkeit: UNREACH,
        erreichbarkeitObject: { _id: UNREACH },
        erreichbarkeitZuordnung: { erreichbar: [false], unerreichbar: [true] },
        funkGeraet: RSSI,
        funkGeraetObject: { _id: RSSI, unit: 'dBm' },
    };

    it('reads value, object, neutral value and lc of each bound Bedeutung', () => {
        const device = readDevice(DATA, { ...reported(UNREACH, true, 42), ...reported(RSSI, -67) });

        expect(device.meaning('erreichbarkeit')).toMatchObject({
            kind: 'reported',
            value: true,
            neutral: 'unerreichbar',
            lc: 42,
            object: { _id: UNREACH },
        });
        expect(device.meaning('funkGeraet')).toMatchObject({ kind: 'reported', number: -67, unit: 'dBm' });
        expect(device.meaning('fehlercode').kind).toBe('unbound');
    });

    it('reads the device’s substitute value as not reported', () => {
        const device = readDevice(DATA, { [`${UNREACH}.val`]: false, [`${UNREACH}.q`]: 0x20 });

        expect(device.meaning('erreichbarkeit')).toMatchObject({ kind: 'notReported', neutral: undefined });
    });

    it('reads entry n from its numbered keys, like the unnumbered device', () => {
        const numbered: WidgetData = {
            erreichbarkeit3: UNREACH,
            erreichbarkeit3Zuordnung: { erreichbar: [false], unerreichbar: [true] },
        };
        const values = reported(UNREACH, true, 42);

        expect(readDevice(numbered, values, 3).meaning('erreichbarkeit')).toMatchObject({
            neutral: 'unerreichbar',
            lc: 42,
        });
        expect(readDevice(numbered, values).meaning('erreichbarkeit').kind).toBe('unbound');
    });
});

describe('the valves of a device', () => {
    it('reads every bound valve of a single device, in valve order', () => {
        const data: WidgetData = { ventilAnzahl: 3, ventil1: 'dev.0.v1', ventil3: 'dev.0.v3' };
        const device = readDevice(data, { ...reported('dev.0.v1', 40), ...reported('dev.0.v3', 0) });

        expect(device.valves.map(({ m, level }) => [m, level])).toEqual([
            [1, 40],
            [3, 0],
        ]);
    });

    it('reads only the valves of entry n by the Kreiszuordnung', () => {
        const data: WidgetData = {
            eintragAnzahl: 2,
            ventilAnzahl: 2,
            ventil1: 'dev.0.v1',
            ventil1Zone: 2,
            ventil2: 'dev.0.v2',
            ventil2Zone: 1,
        };
        const values = { ...reported('dev.0.v1', 40), ...reported('dev.0.v2', 10) };

        expect(readDevice(data, values, 2).valves.map(({ m }) => m)).toEqual([1]);
        expect(readDevice(data, values, 1).valves.map(({ m }) => m)).toEqual([2]);
    });
});
