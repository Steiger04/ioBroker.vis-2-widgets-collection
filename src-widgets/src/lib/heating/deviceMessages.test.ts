/**
 * The Meldungs-Regel of a device at its interface: the Meldungen and the state rows of a
 * Gerätelesung (stage-3 spec „Gemeinsame Bausteine“ Nr. 3; ADR-0119 Nachtrag
 * 2026-11-29).
 *
 * @module lib/heating/deviceMessages.test
 * @remarks
 * Runs in the dom project (`DOM_TS_TESTS`). An own host class: `t` joins key and arguments, so a
 * text with a value shows it. The HmIP-WTH-2 of the installation extract is bound as its pick
 * stores it (`mainPickPatchAsync` over the test devices' object database); its values are the
 * extract's — every maintenance value still the substitute value (`q = 0x20`) — with the reports a
 * test names on top.
 */
import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
    (window as unknown as { visRxWidget: unknown }).visRxWidget = class {
        static t(key: string, ...args: string[]): string {
            return [key, ...args].join('|');
        }

        static getLanguage(): string {
            return 'en';
        }
    };
});

import { ANLAGE_WTH2, HEATING_TEST_PREFIX, heatingTestDevices, valuesOf } from '../testing/heatingTestDevices';
import {
    circuitMessagesOf,
    deviceRows,
    messageChip,
    messagesOf,
    worstMessage,
    type MessageLevel,
} from './deviceMessages';
import { readDevice } from './deviceReading';
import { mainPickPatchAsync } from './mainPickPrefill';
import { DEVICE } from './meaningCatalog';

import type { StateValues } from './zoneReading';
import type { Connection } from '@iobroker/gui-components';
import type { WidgetData } from '@iobroker/types-vis-2';

const WTH2 = `${HEATING_TEST_PREFIX}${ANLAGE_WTH2.id}`;
const DEVICES = heatingTestDevices();

/** A fake object database: `getObject` and the object view over the test devices. */
const SOCKET = {
    getObject: (id: string): Promise<unknown> => Promise.resolve(DEVICES.objects[id]),
    getObjectView: (start: string, end: string, type: string): Promise<unknown> =>
        Promise.resolve(
            Object.fromEntries(
                Object.entries(DEVICES.objects).filter(
                    ([id, object]) => object.type === type && id >= start && id <= end,
                ),
            ),
        ),
} as unknown as Connection;

/** The WTH-2 as the pick of its reachability stores it, unnumbered or as entry `entry`. */
const wth2 = async (entry?: number): Promise<WidgetData> =>
    (await mainPickPatchAsync(SOCKET, DEVICE, {}, `${WTH2}.0.UNREACH`, entry)).patch;

/**
 * The extract's values with the given data points reported (`q = 0`): each with its value, or with
 * `[value, lc]` for its own `lc` (default 1000).
 */
const reports = (reported: Record<string, unknown>): StateValues => {
    const values = valuesOf(DEVICES.states);
    for (const [name, report] of Object.entries(reported)) {
        const [val, lc] = Array.isArray(report) ? report : [report, 1_000];
        const id = `${WTH2}.${name}`;
        Object.assign(values, { [`${id}.val`]: val, [`${id}.q`]: 0, [`${id}.lc`]: lc, [`${id}.ts`]: lc });
    }
    return values as StateValues;
};

describe('the Meldungen of the HmIP-WTH-2', () => {
    it('reports unreachable as a Störung and the pending configuration as a Hinweis, each since its lc', async () => {
        const data = await wth2();
        const values = reports({ '0.UNREACH': [true, 1_000], '0.CONFIG_PENDING': [true, 2_000] });

        expect(messagesOf(readDevice(data, values))).toEqual([
            {
                cause: 'unerreichbar',
                level: 'störung',
                text: 'heating_hinweis_keine_verbindung',
                shortText: 'heating_status_unerreichbar',
                since: 1_000,
            },
            {
                cause: 'konfigurationAusstehend',
                level: 'hinweis',
                text: 'heating_meldung_konfiguration',
                shortText: 'heating_kurz_konfiguration',
                since: 2_000,
            },
        ]);
    });

    it('reports nothing once both are reset', async () => {
        const values = reports({ '0.UNREACH': false, '0.CONFIG_PENDING': false });

        expect(messagesOf(readDevice(await wth2(), values))).toEqual([]);
    });

    it('reports nothing for a value the device has not reported yet (its substitute value)', async () => {
        const values = valuesOf(DEVICES.states) as StateValues;
        Object.assign(values, { [`${WTH2}.0.LOW_BAT.val`]: true, [`${WTH2}.0.UNREACH.val`]: true });

        expect(messagesOf(readDevice(await wth2(), values))).toEqual([]);
    });

    it('reports a reached duty cycle at the device as a Hinweis', async () => {
        const messages = messagesOf(readDevice(await wth2(), reports({ '0.DUTY_CYCLE': true })));

        expect(messages.map(({ cause, level }) => [cause, level])).toEqual([['dutyCycle', 'hinweis']]);
    });

    it('lists the Meldungen by precedence: Störung first, then the Hinweise in the table’s order', async () => {
        const values = reports({
            '0.DUTY_CYCLE': true,
            '0.CONFIG_PENDING': true,
            '0.LOW_BAT': true,
            '0.UNREACH': true,
        });

        expect(messagesOf(readDevice(await wth2(), values)).map(({ cause }) => cause)).toEqual([
            'unerreichbar',
            'batterieSchwach',
            'konfigurationAusstehend',
            'dutyCycle',
        ]);
    });

    it('gives entry n the same Meldungen as the unnumbered device', async () => {
        const values = reports({ '0.UNREACH': [true, 1_000], '0.CONFIG_PENDING': [true, 2_000] });
        const numbered = await wth2(3);

        expect(numbered.erreichbarkeit3).toBe(`${WTH2}.0.UNREACH`);
        expect(messagesOf(readDevice(numbered, values, 3))).toEqual(messagesOf(readDevice(await wth2(), values)));
    });
});

describe('the Fehlercode', () => {
    const ERROR = 'dev.0.device.0.ERROR_CODE';
    /** A bound Fehlercode with its preset mapping, reporting `val`; `states` its object's value list. */
    const errorDevice = (val: number, states?: Record<string, string>): ReturnType<typeof readDevice> =>
        readDevice(
            {
                fehlercode: ERROR,
                fehlercodeObject: { _id: ERROR, ...(states ? { commonStates: states } : {}) },
                fehlercodeZuordnung: { keiner: [0] },
            },
            { [`${ERROR}.val`]: val, [`${ERROR}.q`]: 0, [`${ERROR}.lc`]: 5 },
        );

    it('is no Meldung at „keiner“ (0)', () => {
        expect(messagesOf(errorDevice(0))).toEqual([]);
    });

    it('is a Störung at any other value, named by its number', () => {
        expect(messagesOf(errorDevice(3))).toEqual([
            {
                cause: 'fehlercode',
                level: 'störung',
                text: 'heating_meldung_fehlercode|3',
                shortText: 'heating_kurz_fehlercode|3',
                since: 5,
            },
        ]);
    });

    it('is named by its value-list label where the object has one', () => {
        expect(messagesOf(errorDevice(3, { 0: 'NO_ERROR', 3: 'VALVE_JAMMED' }))[0]).toMatchObject({
            text: 'VALVE_JAMMED',
            shortText: 'VALVE_JAMMED',
        });
    });

    it('says nothing without a mapping: a value without it means nothing', () => {
        const device = readDevice({ fehlercode: ERROR }, { [`${ERROR}.val`]: 3, [`${ERROR}.q`]: 0 });

        expect(messagesOf(device)).toEqual([]);
    });
});

describe('the state rows of the HmIP-WTH-2', () => {
    it('shows each bound Bedeutung as a displayable value, the Meldungen toned, nothing for the unbound', async () => {
        const values = reports({
            '0.UNREACH': true,
            '0.RSSI_DEVICE': -67,
            '0.OPERATING_VOLTAGE': 2.9,
            '0.UPDATE_PENDING': false,
            '1.FROST_PROTECTION': false,
        });

        expect(deviceRows(readDevice(await wth2(), values), 'en')).toEqual([
            { field: 'erreichbarkeit', text: 'heating_neutral_unerreichbar', message: 'störung' },
            { field: 'funkGeraet', text: '-67 dBm' },
            { field: 'funkZentrale', text: '–' },
            { field: 'dutyCycle', text: '–' },
            { field: 'batterieSchwach', text: '–' },
            { field: 'batteriestand', text: '2.9 V' },
            { field: 'konfigurationAusstehend', text: '–' },
            { field: 'firmware', text: 'heating_neutral_aktuell' },
            { field: 'frostschutz', text: 'heating_neutral_aus' },
        ]);
    });

    it('writes a radio level without a stored unit in dBm, a battery level as reported', () => {
        const device = readDevice(
            { funkZentrale: 'dev.0.rssi', batteriestand: 'dev.0.battery', batteriestandObject: { unit: '%' } },
            {
                'dev.0.rssi.val': -80,
                'dev.0.rssi.q': 0,
                'dev.0.battery.val': 85,
                'dev.0.battery.q': 0,
            },
        );

        expect(deviceRows(device, 'en')).toEqual([
            { field: 'funkZentrale', text: '-80 dBm' },
            { field: 'batteriestand', text: '85 %' },
        ]);
    });
});

describe('the Ventilzustand (stage-3 spec)', () => {
    /** Two valves with a mapped Ventilzustand each, the device reachable flag bound. */
    const DATA: WidgetData = {
        erreichbarkeit: 'dev.0.unreach',
        erreichbarkeitZuordnung: { erreichbar: [false], unerreichbar: [true] },
        ventilAnzahl: 2,
        ventil1: 'dev.0.1.LEVEL',
        ventilZustand1: 'dev.0.1.VALVE_STATE',
        ventilZustand1Zuordnung: { justiert: [4], adaption: [1, 2, 3], stoerung: [5, 6, 7] },
        ventil2: 'dev.0.2.LEVEL',
        ventilZustand2: 'dev.0.2.VALVE_STATE',
        ventilZustand2Zuordnung: { justiert: [4], adaption: [1, 2, 3], stoerung: [5, 6, 7] },
    };
    /** The values: the device reachable unless said, each valve state with its own lc. */
    const values = (one: number, two: number, unreachable = false): StateValues => ({
        'dev.0.unreach.val': unreachable,
        'dev.0.unreach.lc': 1,
        'dev.0.1.VALVE_STATE.val': one,
        'dev.0.1.VALVE_STATE.lc': 30,
        'dev.0.2.VALVE_STATE.val': two,
        'dev.0.2.VALVE_STATE.lc': 20,
    });
    const causes = (one: number, two: number, unreachable?: boolean): string[] =>
        messagesOf(readDevice(DATA, values(one, two, unreachable))).map(({ cause }) => cause);

    it('reports a valve in adaption as a Störung „Ventil-Adaption läuft“', () => {
        expect(messagesOf(readDevice(DATA, values(3, 4)))).toEqual([
            {
                cause: 'ventilAdaption',
                level: 'störung',
                text: 'heating_meldung_ventil_adaption',
                shortText: 'heating_kurz_ventil_adaption',
                since: 30,
            },
        ]);
    });

    it('reports a faulty valve as „Ventil gestört“, since the first of them changed', () => {
        expect(messagesOf(readDevice(DATA, values(5, 7)))).toEqual([
            {
                cause: 'ventilStoerung',
                level: 'störung',
                text: 'heating_meldung_ventil_stoerung',
                shortText: 'heating_kurz_ventil_stoerung',
                since: 20,
            },
        ]);
    });

    it('is no Meldung while not available (0, unmapped) or adjusted (4)', () => {
        expect(causes(0, 4)).toEqual([]);
    });

    it('ranks right behind unreachable: unreachable, fault, adaption', () => {
        expect(causes(3, 6, true)).toEqual(['unerreichbar', 'ventilStoerung', 'ventilAdaption']);
    });

    it('names a circuit’s Meldung by its circuit number, from the cause table (the Fußbodenheizung’s bars)', () => {
        const [first, second] = readDevice(DATA, values(5, 2)).valves;

        expect(circuitMessagesOf(first).map(({ level, text }) => [level, text])).toEqual([
            ['störung', 'heating_kreis_stoerung|1'],
        ]);
        expect(circuitMessagesOf(second).map(({ level, text }) => [level, text])).toEqual([
            ['störung', 'heating_kreis_adaption|2'],
        ]);
        expect(circuitMessagesOf(readDevice(DATA, values(4, 0)).valves[0])).toEqual([]);
    });

    it('says nothing without a Ventilzustand: the valves of a binding without it report nothing', () => {
        const plain = { ventilAnzahl: 1, ventil1: 'dev.0.1.LEVEL' };

        expect(messagesOf(readDevice(plain, { 'dev.0.1.LEVEL.val': 30 }))).toEqual([]);
    });
});

describe('the worst Meldung and the Meldungs-Chip of a set of Meldungen (ADR-0123 Nachtrag 2026-11-30)', () => {
    /** A row of a list: its level, its name and — for a Servicemeldung — whether it was acknowledged. */
    const row = (
        level: MessageLevel,
        name: string,
        status?: 'offen' | 'quittiert',
    ): { level: MessageLevel; name: string; status?: string } => ({
        level,
        name,
        ...(status ? { status } : {}),
    });

    it.each([
        { set: 'an empty set', messages: [], worst: undefined, chip: undefined },
        {
            set: 'one Hinweis',
            messages: [row('hinweis', 'battery')],
            worst: 'battery',
            chip: { text: 'heating_meldungen_eine', tone: 'hinweis' },
        },
        {
            set: 'only Hinweise',
            messages: [row('hinweis', 'battery'), row('hinweis', 'config')],
            worst: 'battery',
            chip: { text: 'heating_meldungen|2', tone: 'hinweis' },
        },
        {
            set: 'a Störung beside Hinweise',
            messages: [row('hinweis', 'battery'), row('störung', 'unreachable'), row('störung', 'valve')],
            worst: 'unreachable',
            chip: { text: 'heating_meldungen|3', tone: 'störung' },
        },
        {
            set: 'acknowledged rows: their cause holds, they count',
            messages: [row('störung', 'unreachable', 'quittiert'), row('hinweis', 'battery', 'offen')],
            worst: 'unreachable',
            chip: { text: 'heating_meldungen|2', tone: 'störung' },
        },
    ])('for $set', ({ messages, worst, chip }) => {
        expect(worstMessage(messages)?.name).toBe(worst);
        expect(messageChip(messages)).toEqual(chip);
    });
});
