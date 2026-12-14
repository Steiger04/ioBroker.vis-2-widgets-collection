/**
 * The Gerätebefund at its interface: the rows of a device — its Meldungen and Servicemeldungen, one
 * row per cause —, where a Servicemeldung stands, the worst row and the device's name (ADR-0119
 * Nachtrag 2026-11-30 K1).
 *
 * @module widgets/families/heating/shared/deviceFinding.test
 * @remarks
 * Runs in the dom project (`DOM_TS_TESTS`): the Meldungs-Regel translates, and the dom project's stub
 * returns the key. Each device reads through the one reading of a binding (`readZone`) over stored
 * data with its Wertezuordnung.
 */
import { describe, expect, it } from 'vitest';

import { deviceFindings, type FindingDevice } from './deviceFinding';
import { readZone, type StateValues } from './zoneReading';

import type { CentralServiceMessage } from './useCentralServiceMessages';
import type { WidgetData } from '@iobroker/types-vis-2';

const DEV = 'hm.000A';
const OTHER = 'hm.000B';
const T0 = Date.UTC(2026, 10, 20, 7, 0);
const T1 = Date.UTC(2026, 10, 22, 7, 0);
const T2 = Date.UTC(2026, 10, 24, 7, 0);

/** Reachability reported as `UNREACH`: `true` is unreachable. */
const UNREACH = { erreichbar: [false], unerreichbar: [true] };

/** The values of the given ids, each reported (`q = 0`) as `[val, lc]`. */
const valuesOf = (reports: Record<string, [unknown, number | undefined]>): StateValues =>
    Object.fromEntries(
        Object.entries(reports).flatMap(([id, [val, lc]]) => [
            [`${id}.val`, val],
            [`${id}.ack`, true],
            [`${id}.q`, 0],
            ...(lc === undefined ? [] : [[`${id}.lc`, lc]]),
        ]),
    ) as StateValues;

/**
 * A device bound to its reachability (and its battery where given), reachable unless `unreachableSince`.
 *
 * @param device - The device id.
 * @param options - Its reachability, its battery and its names.
 * @param options.unreachableSince - Not reachable since then; reachable where left out.
 * @param options.battery - Whether its battery is bound.
 * @param options.bezeichnung - Its Bezeichnung.
 * @param options.objectName - The name of its device object.
 */
const device = (
    device: string,
    {
        unreachableSince,
        battery = false,
        bezeichnung,
        objectName,
    }: { unreachableSince?: number | null; battery?: boolean; bezeichnung?: string; objectName?: string } = {},
): FindingDevice => {
    const unreach = `${device}.0.UNREACH`;
    const data = {
        erreichbarkeit: unreach,
        erreichbarkeitZuordnung: UNREACH,
        ...(battery ? { batterieSchwach: `${device}.0.LOW_BAT` } : {}),
    } as WidgetData;
    const unreachable = unreachableSince !== undefined;
    const values = valuesOf({ [unreach]: [unreachable, unreachableSince ?? T0] });
    return {
        reading: readZone(data, values),
        bound: { erreichbarkeit: unreach, ...(battery ? { batterieSchwach: `${device}.0.LOW_BAT` } : {}) },
        ...(bezeichnung ? { bezeichnung } : {}),
        ...(objectName ? { objectName } : {}),
        typeName: 'type name',
    };
};

/** A Servicemeldung of a device. */
const alarm = (
    at: string,
    name: string,
    status: CentralServiceMessage['status'],
    seit: number | undefined,
): CentralServiceMessage => ({
    id: `${at}.0.${name}_ALARM`,
    name,
    text: name === 'UNREACH' ? 'heating_servicemeldung_unreach' : name,
    device: { id: at, name: `Central ${at}` },
    status,
    seit,
});

/** The Gerätebefund of the one device. */
const findingOf = (one: FindingDevice, messages: CentralServiceMessage[] = []): ReturnType<typeof deviceFindings> =>
    deviceFindings([one], messages);

describe('deviceFindings: the rows of a device', () => {
    it('keeps the core alone without the Zusatz', () => {
        const { devices, foreign } = findingOf(device(DEV, { unreachableSince: T1 }));

        expect(devices[0]?.rows).toEqual([
            {
                key: 'unerreichbar',
                cause: 'unerreichbar',
                level: 'störung',
                text: 'heating_hinweis_keine_verbindung',
                shortText: 'heating_status_unerreichbar',
                since: T1,
            },
        ]);
        expect(foreign).toEqual([]);
    });

    it('makes the Meldung and the Servicemeldung of its bound Bedeutung one row, since the earlier', () => {
        expect(
            findingOf(device(DEV, { unreachableSince: T2 }), [alarm(DEV, 'UNREACH', 'offen', T1)]).devices[0]?.rows,
        ).toEqual([
            {
                key: 'unerreichbar',
                cause: 'unerreichbar',
                level: 'störung',
                text: 'heating_hinweis_keine_verbindung',
                shortText: 'heating_status_unerreichbar',
                since: T1,
                serviceMessage: { id: `${DEV}.0.UNREACH_ALARM`, status: 'offen' },
            },
        ]);
        expect(
            findingOf(device(DEV, { unreachableSince: T0 }), [alarm(DEV, 'UNREACH', 'quittiert', T1)]).devices[0]
                ?.rows[0]?.since,
        ).toBe(T0);
    });

    it('gives a Servicemeldung without a bound Bedeutung a row of its own, after the core', () => {
        const [finding] = findingOf(device(DEV, { unreachableSince: T2 }), [alarm(DEV, 'ODD', 'offen', T1)]).devices;

        expect(finding?.rows.map(row => [row.key, row.text, row.level, row.since, row.serviceMessage?.status])).toEqual(
            [
                ['unerreichbar', 'heating_hinweis_keine_verbindung', 'störung', T2, undefined],
                [`zentrale:${DEV}.0.ODD_ALARM`, 'ODD', 'hinweis', T1, 'offen'],
            ],
        );
    });

    it('keeps the cause of a bound Servicemeldung whose Meldung the core does not report (any more)', () => {
        expect(findingOf(device(DEV), [alarm(DEV, 'UNREACH', 'quittiert', T1)]).devices[0]?.rows).toEqual([
            {
                key: 'unerreichbar',
                cause: 'unerreichbar',
                level: 'störung',
                text: 'heating_servicemeldung_unreach',
                shortText: 'heating_servicemeldung_unreach',
                since: T1,
                serviceMessage: { id: `${DEV}.0.UNREACH_ALARM`, status: 'quittiert' },
            },
        ]);
    });

    it('joins a Servicemeldung of a bound Bedeutung other than the main one with its cause', () => {
        const [finding] = findingOf(device(DEV, { battery: true }), [alarm(DEV, 'LOW_BAT', 'offen', T1)]).devices;

        expect(finding?.rows.map(row => [row.key, row.cause, row.level])).toEqual([
            ['batterieSchwach', 'batterieSchwach', 'hinweis'],
        ]);
    });
});

describe('deviceFindings: where a Servicemeldung stands', () => {
    it('stands at the first device one of whose bound ids lies below its device', () => {
        const message = { ...alarm(DEV, 'LOW_BAT', 'offen', T1), device: { id: `${DEV}.0`, name: 'Channel' } };
        const { devices, foreign } = deviceFindings(
            [device(OTHER), device(DEV, { battery: true }), device(DEV, { battery: true })],
            [message],
        );

        expect(devices.map(({ rows }) => rows.map(row => row.key))).toEqual([[], ['batterieSchwach'], []]);
        expect(foreign).toEqual([]);
    });

    it('stands at its foreign device otherwise, named from the central unit, toned by its known name', () => {
        const { devices, foreign } = deviceFindings(
            [device(DEV)],
            [
                alarm(OTHER, 'UNREACH', 'offen', T0),
                alarm(OTHER, 'STICKY_UNREACH', 'offen', T1),
                alarm(OTHER, 'ODD', 'offen', T2),
            ],
        );

        expect(devices[0]?.rows).toEqual([]);
        expect(
            foreign.map(({ id, name, rows }) => [id, name, rows.map(row => [row.key, row.cause, row.level])]),
        ).toEqual([
            [
                OTHER,
                `Central ${OTHER}`,
                [
                    [`zentrale:${OTHER}.0.UNREACH_ALARM`, undefined, 'störung'],
                    [`zentrale:${OTHER}.0.STICKY_UNREACH_ALARM`, undefined, 'hinweis'],
                    [`zentrale:${OTHER}.0.ODD_ALARM`, undefined, 'hinweis'],
                ],
            ],
        ]);
    });
});

describe('deviceFindings: the worst row and the name', () => {
    it('answers the worst row: a Störung before a Hinweis, none without a row', () => {
        const [finding] = findingOf(device(DEV, { unreachableSince: T2 }), [alarm(DEV, 'ODD', 'offen', T1)]).devices;

        expect(finding?.worst?.key).toBe('unerreichbar');
        expect(findingOf(device(DEV)).devices[0]?.worst).toBeUndefined();
    });

    it('names a device by its Bezeichnung, else its device object, else the type name in a Gerätestatus', () => {
        const names = [
            device(DEV, { bezeichnung: 'Bath', objectName: 'Thermostat' }),
            device(DEV, { objectName: 'Thermostat' }),
            device(DEV),
        ].map(one => findingOf(one).devices[0]);

        expect(names.map(finding => [finding?.name, finding?.ownName])).toEqual([
            ['Bath', 'Bath'],
            ['Thermostat', 'Thermostat'],
            ['type name', undefined],
        ]);
    });

    it('names an entry of a list without both „Gerät n“', () => {
        const { devices } = deviceFindings([
            { ...device(DEV, { objectName: 'Thermostat' }), entry: 1 },
            { ...device(OTHER), entry: 2 },
        ]);

        // The dom project's stub translates to the key.
        expect(devices.map(({ name }) => name)).toEqual(['Thermostat', 'heating_geraet']);
    });
});
