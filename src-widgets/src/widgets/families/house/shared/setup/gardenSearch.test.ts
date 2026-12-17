import { describe, expect, it } from 'vitest';

import { holder, inFunction, room, type Common, type Objects } from '@/testing/houseObjects';
import { readDeviceList, type ListedDevice } from '../deviceList';
import type { DeviceReports } from '../deviceReports';
import { startOf, stopOf } from '../gardenCommands';
import type { MowerDevice } from '../gardenDevices';
import { dockOf, goOf } from '../mowerCommands';
import { findsView, firstChoice, type DeviceFind, type GardenParts } from './deviceFinds';
import { searchDevices } from './deviceSearch';
import { EMPTY_HOUSE } from './houseDraft';

const WRITE: Common = { write: true };

const found = (...sets: Objects[]): readonly DeviceFind[] => searchDevices(Object.assign({}, ...sets) as Objects).finds;
/** What a find is set up with. */
const partsOf = (find: DeviceFind | undefined): GardenParts | undefined =>
    find && 'parts' in find ? find.parts : undefined;
/** States that stand in no channel, by their whole id. */
const states = (all: Record<string, readonly [role: string, type: ioBroker.CommonType, more?: Common]>): Objects =>
    Object.fromEntries(
        Object.entries(all).flatMap(([id, state]) => {
            const cut = id.lastIndexOf('.');
            const { [id]: made } = holder(id.slice(0, cut), 'channel', '', { [id.slice(cut + 1)]: state });
            return [[id, made]];
        }),
    );

describe('hydrawise', () => {
    const ZONE = {
        running: ['indicator', 'boolean'],
        remaining: ['value', 'number', { unit: 'seconds' }],
        runZone: ['level', 'number', { write: true, unit: 'seconds' }],
        runDefault: ['button.start', 'boolean', WRITE],
        stopZone: ['button.stop', 'boolean', WRITE],
        suspendZone: ['level', 'number', WRITE],
    } as const;

    it('gives a Beet for every zone, whatever its instance, with the safe end that the cloud counts', () => {
        const finds = found(
            holder('hydrawise.0.zones.1', 'channel', 'Roses', ZONE),
            holder('hydrawise.2.zones.1', 'channel', 'Hedge', ZONE),
        );

        expect(finds.map(({ name }) => name)).toEqual(['Hedge', 'Roses']);
        expect(finds[1]).toEqual({
            kind: 'bed',
            oid: 'hydrawise.0.zones.1.running',
            states: [
                'hydrawise.0.zones.1.running',
                'hydrawise.0.zones.1.runZone',
                'hydrawise.0.zones.1.stopZone',
                'hydrawise.0.zones.1.remaining',
            ],
            name: 'Roses',
            parts: {
                kind: 'bed',
                valve: { oid: 'hydrawise.0.zones.1.running', mapping: { open: [true], closed: [false] } },
                start: {
                    ends: 'adapter',
                    form: 'duration',
                    oid: 'hydrawise.0.zones.1.runZone',
                    duration: { unit: 's', written: 'number', step: 1 },
                },
                stop: { oid: 'hydrawise.0.zones.1.stopZone', value: true },
                remaining: { oid: 'hydrawise.0.zones.1.remaining', form: 's' },
                minutes: 15,
                tooLongAfter: 60,
            },
        });
    });

    it('is found once with its room, also where a room and a function reach it', () => {
        const finds = found(
            holder('hydrawise.0.zones.1', 'channel', 'Roses', ZONE),
            room('garden', 'Garden', 'hydrawise.0.zones.1'),
            inFunction('watering', 'Watering', 'hydrawise.0.zones.1', 'hydrawise.0.zones.1.running'),
        );

        expect(finds).toHaveLength(1);
        expect(finds[0]).toMatchObject({ kind: 'bed', room: 'enum.rooms.garden' });
    });
});

describe('linktap', () => {
    it('gives a Beet with a separate duration for every taplinker', () => {
        const id = 'linktap.0.GW1.TL1';
        const finds = found(
            holder('linktap.0.GW1', 'device', 'Gateway', { status: ['value', 'string'] }),
            holder(id, 'channel', 'Lawn', {
                watering: ['value', 'boolean'],
                onDuration: ['value', 'number', { unit: 'min' }],
                InstantModeDuration: ['state argument in', 'number', { write: true, unit: 'min', min: 1, max: 1439 }],
                StartInstantMode: ['button', 'boolean', WRITE],
                StopInstantMode: ['button', 'boolean', WRITE],
            }),
        );

        expect(finds).toHaveLength(1);
        expect(finds[0]).toMatchObject({ kind: 'bed', oid: `${id}.watering`, name: 'Lawn' });
        expect(partsOf(finds[0])).toMatchObject({
            valve: { oid: `${id}.watering`, mapping: { open: [true], closed: [false] } },
            start: {
                ends: 'adapter',
                form: 'separate',
                oid: `${id}.StartInstantMode`,
                value: true,
                duration: { oid: `${id}.InstantModeDuration`, unit: 'min', written: 'number', max: 1439, step: 1 },
            },
            stop: { oid: `${id}.StopInstantMode`, value: true },
            remaining: { oid: `${id}.onDuration`, form: 'min' },
        });
    });
});

describe('rainbird', () => {
    const station = (instance: number, n: number, name = `Station ${n} irrigation`): Objects => {
        const id = `rainbird.${instance}.device.stations.${n}`;
        return states({
            [`${id}.irrigation`]: ['indicator.active', 'boolean', { name }],
            [`${id}.remaining`]: ['value', 'number', { unit: 's' }],
            [`${id}.runZone`]: ['level', 'number', WRITE],
            [`rainbird.${instance}.device.commands.stopIrrigation`]: ['button.stop', 'boolean', WRITE],
        });
    };

    it('gives a Beet for every station, though it has no channel; the stop is that of all of them', () => {
        const finds = found(station(0, 1), station(0, 2), station(1, 2));
        const id = 'rainbird.0.device.stations.2';

        expect(finds.map(({ oid, name }) => [oid, name])).toEqual([
            ['rainbird.0.device.stations.1.irrigation', 'Station 1'],
            ['rainbird.0.device.stations.2.irrigation', 'Station 2'],
            ['rainbird.1.device.stations.2.irrigation', 'Station 2'],
        ]);
        expect(finds[1].states).toEqual([`${id}.irrigation`, `${id}.runZone`, `${id}.remaining`]);
        expect(partsOf(finds[1])).toMatchObject({
            valve: { oid: `${id}.irrigation`, mapping: { open: [true], closed: [false] } },
            start: {
                ends: 'adapter',
                form: 'duration',
                oid: `${id}.runZone`,
                duration: { unit: 'min', written: 'number', max: 120, step: 1 },
            },
            stop: { oid: 'rainbird.0.device.commands.stopIrrigation', value: true, stopsAll: true },
            remaining: { oid: `${id}.remaining`, form: 's' },
        });
    });

    it('takes the name a user has given the station, and the room one of its states is in', () => {
        const [find] = found(
            station(0, 3, 'Dahlias'),
            room('garden', 'Garden', 'rainbird.0.device.stations.3.remaining'),
        );

        expect(find).toMatchObject({ name: 'Dahlias', room: 'enum.rooms.garden' });
    });
});

describe('smartgarden', () => {
    const DEVICE = 'smartgarden.0.LOCATION_a1.DEVICE_b2';
    const valve = (device: string, id: string): Objects =>
        holder(`${device}.${id}`, 'channel', id, {
            activity_value: ['info.status', 'string'],
            duration_value: ['text', 'string', WRITE],
            duration_leftover_i: ['text', 'string'],
            name_value: ['text', 'string'],
            state_value: ['info.status', 'string'],
        });

    it('gives a Beet for a valve, told in seconds as text and stopped at the same data point', () => {
        const id = `${DEVICE}.SERVICE_VALVE_c3`;
        const finds = found(holder(DEVICE, 'device', 'DEVICE_b2'), valve(DEVICE, 'SERVICE_VALVE_c3'));

        expect(finds).toHaveLength(1);
        expect(finds[0]).toMatchObject({ oid: `${id}.activity_value`, nameAt: `${id}.name_value`, name: '' });
        expect(partsOf(finds[0])).toMatchObject({
            valve: {
                oid: `${id}.activity_value`,
                mapping: { open: ['MANUAL_WATERING', 'SCHEDULED_WATERING'], closed: ['CLOSED'] },
            },
            start: {
                ends: 'adapter',
                form: 'duration',
                oid: `${id}.duration_value`,
                duration: { unit: 's', written: 'text', max: 36000, step: 60 },
            },
            stop: { oid: `${id}.duration_value`, value: 'STOP_UNTIL_NEXT_TASK' },
            remaining: { oid: `${id}.duration_leftover_i`, form: 'min' },
        });
    });

    it('lets a valve of an Irrigation Control run for 90 minutes at most; the whole set of valves is no Beet', () => {
        const finds = found(
            valve(DEVICE, 'SERVICE_VALVE_c3'),
            valve(DEVICE, 'SERVICE_VALVE_c4'),
            valve(DEVICE, 'SERVICE_VALVE_SET_b2'),
        );

        expect(finds.map(({ oid }) => oid)).toEqual([
            `${DEVICE}.SERVICE_VALVE_c3.activity_value`,
            `${DEVICE}.SERVICE_VALVE_c4.activity_value`,
        ]);
        expect(partsOf(finds[0])).toMatchObject({ start: { duration: { max: 5400 } } });
    });

    it('takes no socket for a valve, though both say the same', () => {
        expect(found(valve(DEVICE, 'SERVICE_POWER_SOCKET_d4'))).toEqual([]);
    });
});

describe('sprinklecontrol', () => {
    const circle = (moisture?: [string, ioBroker.CommonType, Common?]): Objects => ({
        ...holder('sprinklecontrol.0.sprinkle.Tomatoes', 'channel', 'Tomatoes', {
            valveOn: ['state', 'boolean'],
            runningTime: ['state', 'string', WRITE],
            countdown: ['state', 'string'],
            sprinklerState: ['state', 'string'],
            ...(moisture ? { actualSoilMoisture: moisture } : {}),
        }),
        ...holder('sprinklecontrol.0.sprinkle.Tomatoes.history', 'channel', 'history', {
            lastRunningTime: ['state', 'string'],
        }),
    });
    const ID = 'sprinklecontrol.0.sprinkle.Tomatoes';

    it('gives a Beet with its moisture, told in minutes as text', () => {
        const finds = found(circle(['state', 'number', { unit: '%' }]));

        expect(finds).toHaveLength(1);
        expect(finds[0]).toMatchObject({ oid: `${ID}.valveOn`, name: 'Tomatoes' });
        expect(partsOf(finds[0])).toEqual({
            kind: 'bed',
            moisture: { oid: `${ID}.actualSoilMoisture` },
            valve: { oid: `${ID}.valveOn`, mapping: { open: [true], closed: [false] } },
            start: {
                ends: 'adapter',
                form: 'duration',
                oid: `${ID}.runningTime`,
                duration: { unit: 'min', written: 'text' },
            },
            stop: { oid: `${ID}.runningTime`, value: '0' },
            remaining: { oid: `${ID}.countdown`, form: 'clock' },
            queue: {
                oid: `${ID}.sprinklerState`,
                mapping: { waiting: ['wait', 'break', 'off(Boost)', 'Irrigation ban', 'extBreak'] },
            },
            minutes: 15,
            tooLongAfter: 60,
        });
    });

    it('reads a sensor that only says whether it is dry: true waters', () => {
        const [find] = found(circle(['state', 'boolean']));

        expect(partsOf(find)).toMatchObject({
            moisture: { oid: `${ID}.actualSoilMoisture`, mapping: { dry: [true], moist: [false] } },
        });
    });

    it('takes a weekday for no moisture', () => {
        const [find] = found(circle(['state', 'number', { states: { 0: 'Sun', 1: 'Mon' } }]));

        expect(partsOf(find)).not.toHaveProperty('moisture');
    });
});

describe('the watering actuator of Homematic IP over the cloud (hmip)', () => {
    it('gives a Beet that is shown and stopped; that it closes by itself is for the user to say', () => {
        const id = 'hmip.0.devices.3014F7.channels.1';
        const finds = found(
            holder('hmip.0.devices.3014F7', 'device', 'Herbs'),
            holder(id, 'channel', 'Channel 1', {
                wateringActive: ['indicator', 'boolean'],
                setWateringSwitchState: ['switch', 'boolean', WRITE],
                controlOnTime: ['level.timer', 'number', { write: true, unit: 's' }],
                wateringOnTime: ['value', 'number', { unit: 's' }],
                waterFlow: ['value', 'number', { unit: 'l/min' }],
            }),
        );

        expect(finds).toHaveLength(1);
        expect(finds[0]).toMatchObject({ oid: `${id}.wateringActive`, name: 'Herbs' });
        expect(partsOf(finds[0])).toEqual({
            kind: 'bed',
            valve: { oid: `${id}.wateringActive`, mapping: { open: [true], closed: [false] } },
            start: {
                form: 'separate',
                oid: `${id}.setWateringSwitchState`,
                value: true,
                duration: { oid: `${id}.controlOnTime`, unit: 's', written: 'number' },
            },
            stop: { oid: `${id}.setWateringSwitchState`, value: false, resetsDuration: true },
            minutes: 15,
            tooLongAfter: 60,
        });
    });
});

describe('an adapter of valves that lacks some of its objects', () => {
    it('gives a Beet with the rest, never with a data point that is not there', () => {
        const [find] = found(
            holder('linktap.0.GW1.TL1', 'channel', 'Lawn', {
                watering: ['value', 'boolean'],
                StartInstantMode: ['button', 'boolean', WRITE],
            }),
        );

        expect(partsOf(find)).toEqual({
            kind: 'bed',
            valve: { oid: 'linktap.0.GW1.TL1.watering', mapping: { open: [true], closed: [false] } },
            minutes: 15,
            tooLongAfter: 60,
        });
    });
});

describe('a sensor in the soil', () => {
    const PERCENT: Common = { unit: '%' };

    it('of fyta gives a Beet that says whether it is dry, by the five steps of the plant', () => {
        const finds = found(
            holder('fyta.0.Balcony', 'folder', 'Balcony', { garden_name: ['text', 'string'] }),
            holder('fyta.0.Balcony.Basil', 'folder', 'Basil', {
                moisture_status: ['info.status', 'number', { states: { 0: 'No Data', 1: 'Too Low' } }],
                light_status: ['info.status', 'number'],
                'rawValues.moisture_current': ['value', 'number'],
            }),
        );
        const oid = 'fyta.0.Balcony.Basil.moisture_status';

        expect(finds).toEqual([
            {
                kind: 'bed',
                oid,
                states: [oid],
                name: 'Basil',
                parts: {
                    kind: 'bed',
                    moisture: { oid, mapping: { dry: [1, 2], moist: [3, 4, 5] } },
                    minutes: 15,
                    tooLongAfter: 60,
                },
            },
        ]);
    });

    it('of smartgarden is a Beet of its own, apart from the valve, named as its device', () => {
        const device = 'smartgarden.0.LOCATION_a1.DEVICE_s1';
        const finds = found(
            holder(`${device}.SERVICE_SENSOR_s1`, 'channel', 'SERVICE_SENSOR_s1', {
                soilHumidity_value: ['value.humidity', 'number', PERCENT],
                soilTemperature_value: ['value.temperature', 'number', { unit: '°C' }],
            }),
            holder(`${device}.SERVICE_COMMON_s1`, 'channel', 'SERVICE_COMMON_s1', {
                name_value: ['text', 'string'],
                batteryLevel_value: ['value.battery', 'number', PERCENT],
            }),
        );

        expect(finds).toHaveLength(1);
        expect(finds[0]).toMatchObject({
            oid: `${device}.SERVICE_SENSOR_s1.soilHumidity_value`,
            nameAt: `${device}.SERVICE_COMMON_s1.name_value`,
            parts: { moisture: { oid: `${device}.SERVICE_SENSOR_s1.soilHumidity_value` } },
        });
    });

    it.each([
        ['zigbee.1.00158d', 'device', 'zigbee.1.00158d.soil_moisture'],
        ['zigbee2mqtt.0.0xa4c1', 'device', 'zigbee2mqtt.0.0xa4c1.soil_moisture'],
        ['hmip.0.devices.30AA', 'device', 'hmip.0.devices.30AA.channels.1.soilMoisture'],
        ['hm-rpc.1.00AA.1', 'channel', 'hm-rpc.1.00AA.1.SOIL_MOISTURE'],
    ] as const)('at %s gives a Beet with its percentage', (holding, type, oid) => {
        const finds = found(
            holder(holding, type, 'Beans'),
            states({ [oid]: ['value', 'number', PERCENT] }),
            room('garden', 'Garden', holding),
        );

        expect(finds).toEqual([
            {
                kind: 'bed',
                oid,
                states: [oid],
                name: 'Beans',
                room: 'enum.rooms.garden',
                parts: { kind: 'bed', moisture: { oid }, minutes: 15, tooLongAfter: 60 },
            },
        ]);
    });

    it('without the unit percent is left to the user: it may count to 1000', () => {
        expect(
            found(
                holder('tuya.0.bf12', 'device', 'Beans', {
                    3: ['value', 'number', { name: 'soil_moisture', max: 1000 }],
                }),
                holder('hm-rpc.1.00AA.1', 'channel', 'Beans', { SOIL_MOISTURE: ['value', 'number'] }),
            ),
        ).toEqual([]);
    });
});

describe('a level', () => {
    it.each([
        'hm-rpc.0.LEQ1.1.FILLING_LEVEL',
        'zigbee.0.00ab.liquid_level_percent',
        'zigbee2mqtt.0.0x00ab.liquid_level_percent',
    ])('in percent at %s gives a Regentonne', oid => {
        const finds = found(
            holder(oid.slice(0, oid.lastIndexOf('.')), 'device', 'Tank'),
            states({ [oid]: ['value', 'number', { unit: '%' }] }),
        );

        expect(finds).toEqual([
            { kind: 'barrel', oid, states: [oid], name: 'Tank', parts: { kind: 'barrel', level: { oid } } },
        ]);
    });

    it('in percent from tuya is recognised by the name of its data point: the ids are numbers', () => {
        const finds = found(
            holder('tuya.0.bf77', 'device', 'Tank', {
                2: ['value', 'number', { name: 'liquid_depth', unit: 'm' }],
                22: ['value', 'number', { name: 'liquid_level_percent', unit: '%' }],
            }),
        );

        expect(finds).toMatchObject([
            { kind: 'barrel', name: 'Tank', parts: { kind: 'barrel', level: { oid: 'tuya.0.bf77.22' } } },
        ]);
    });

    it('that is a distance or a depth is none: small would mean full', () => {
        expect(
            found(
                holder('zigbee.0.00ab', 'device', 'Tank', { liquid_depth: ['value', 'number', { unit: 'm' }] }),
                holder('shelly.0.ble.aa', 'device', 'Tank', {
                    distance_mm: ['value.distance', 'number', { unit: 'mm' }],
                }),
                holder('sonoff.0.Tank', 'channel', 'Tank', { SR04_Distance: ['value', 'number', { unit: 'cm' }] }),
            ),
        ).toEqual([]);
    });
});

describe('what is no device of the garden', () => {
    it('is not found, also where a room or the function „Garten“ reaches it', () => {
        const sets = [
            holder('hm-rpc.0.AIR.1', 'channel', 'Air', {
                HUMIDITY: ['value.humidity', 'number', { unit: '%' }],
            }),
            holder('zigbee.0.air', 'device', 'Air', { humidity: ['value.humidity', 'number', { unit: '%' }] }),
            holder('hm-rpc.0.HEAT.4', 'channel', 'Heating', {
                VALVE_STATE: ['value.valve', 'number', { unit: '%' }],
                LEVEL: ['level.valve', 'number', { unit: '%', write: true }],
            }),
            holder('hm-rpc.0.ACT.3', 'channel', 'Actuator', {
                STATE: ['switch', 'boolean', WRITE],
                ON_TIME: ['timer.off', 'number', WRITE],
            }),
            holder('zigbee.0.plug', 'device', 'Plug', { state: ['switch', 'boolean', WRITE] }),
            holder('shelly.0.plug.Relay0', 'channel', 'Plug', {
                Switch: ['switch', 'boolean', WRITE],
                Timer: ['level.timer', 'number', WRITE],
            }),
            holder('hm-rpc.0.KEY.1', 'channel', 'Key', { PRESS_SHORT: ['button', 'boolean', WRITE] }),
            holder('lock.0.door', 'device', 'Door key', { key: ['state', 'boolean'] }),
        ];
        const ids = sets.flatMap(set => Object.keys(set));

        expect(
            found(...sets, room('garden', 'Garden', ...ids), inFunction('garden', 'Garten', ...ids)).filter(
                ({ kind }) => ['bed', 'mower', 'barrel'].includes(kind),
            ),
        ).toEqual([]);
    });

    it.each([
        ['hydrawise', 'hydrawise.0.schedule.12', { runZone: ['level', 'number', WRITE] }],
        ['netro', 'netro.0.ab12.sensor-data', { moisture: ['value', 'number'] }],
        ['anthbot', 'anthbot.0.ab12.status', { mode: ['text', 'string'] }],
        ['boschindego', 'boschindego.0.ab12.state', { state: ['value', 'number'] }],
        ['al-ko', 'al-ko.0.ab12', { operationState: ['state', 'string', WRITE] }],
        ['imow', 'imow.0.ab12', { state: ['value', 'number'] }],
    ] as const)('but has to be set up by hand, is not found: %s', (_adapter, id, values) => {
        expect(found(holder(id, 'channel', 'Garden thing', values))).toEqual([]);
    });
});

describe('a mower', () => {
    const TEXT = ['text', 'string'] as const;
    const NUMBER = ['value', 'number'] as const;
    const BUTTON = ['button', 'boolean', WRITE] as const;
    const LEVEL = ['value.battery', 'number', { unit: '%' }] as const;

    it('of husqvarna says with a second data point what is wrong; its name is a value', () => {
        const id = 'husqvarna-automower-connect.0.7c1a';
        const finds = found(
            holder(id, 'device', 'AUTOMOWER 315X', {
                'system.name': TEXT,
                'mower.activity': TEXT,
                'mower.state': TEXT,
                'mower.mode': TEXT,
                'battery.batteryPercent': LEVEL,
                'ACTIONS.RESUMESCHEDULE': BUTTON,
                'ACTIONS.PARKUNTILNEXTSCHEDULE': BUTTON,
            }),
        );

        expect(finds).toEqual([
            {
                kind: 'mower',
                oid: `${id}.mower.activity`,
                states: [
                    `${id}.mower.activity`,
                    `${id}.mower.state`,
                    `${id}.battery.batteryPercent`,
                    `${id}.ACTIONS.RESUMESCHEDULE`,
                    `${id}.ACTIONS.PARKUNTILNEXTSCHEDULE`,
                ],
                name: 'AUTOMOWER 315X',
                nameAt: `${id}.system.name`,
                parts: {
                    kind: 'mower',
                    state: {
                        oid: `${id}.mower.activity`,
                        mapping: {
                            mowing: ['MOWING', 'LEAVING'],
                            returning: ['GOING_HOME'],
                            docked: ['CHARGING', 'PARKED_IN_CS'],
                            stuck: ['STOPPED_IN_GARDEN'],
                        },
                    },
                    error: {
                        oid: `${id}.mower.state`,
                        mapping: {
                            paused: ['PAUSED'],
                            stuck: ['ERROR', 'FATAL_ERROR', 'ERROR_AT_POWER_UP', 'STOPPED'],
                            off: ['OFF'],
                        },
                    },
                    battery: `${id}.battery.batteryPercent`,
                    go: { oid: `${id}.ACTIONS.RESUMESCHEDULE`, value: true },
                    dock: { oid: `${id}.ACTIONS.PARKUNTILNEXTSCHEDULE`, value: true },
                },
            },
        ]);
    });

    it('of worx is told both at one data point; rain and an empty battery are no fault', () => {
        const id = 'worx.0.20AB';
        const [find] = found(
            holder(id, 'device', 'Shaun', {
                'mower.status': NUMBER,
                'mower.error': NUMBER,
                'mower.state': ['switch', 'boolean', WRITE],
                'mower.batteryState': LEVEL,
                'mower.sendCommand': ['value', 'number', WRITE],
            }),
        );
        const parts = partsOf(find);

        expect(find).toMatchObject({ kind: 'mower', name: 'Shaun' });
        expect(find?.states).not.toContain(`${id}.mower.state`);
        expect(parts).toMatchObject({
            state: {
                oid: `${id}.mower.status`,
                mapping: {
                    mowing: [2, 3, 4, 6, 7, 12, 31, 32, 33, 103, 110, 111],
                    returning: [5, 30, 104],
                    docked: [1],
                    ready: [0],
                    paused: [34],
                    stuck: [8, 9, 10],
                },
            },
            battery: `${id}.mower.batteryState`,
            go: { oid: `${id}.mower.sendCommand`, value: 1 },
            dock: { oid: `${id}.mower.sendCommand`, value: 3 },
        });
        const faults = (parts?.kind === 'mower' && parts.error?.mapping?.stuck) || [];
        expect(faults).toEqual(expect.arrayContaining([1, 4, 11, 20, 100, 120]));
        [0, 5, 12].forEach(harmless => expect(faults).not.toContain(harmless));
    });

    it('of robonect stands in no channel and is one for every instance', () => {
        const robonect = (instance: number): Objects =>
            states({
                [`robonect.${instance}.name`]: TEXT,
                [`robonect.${instance}.status.status`]: NUMBER,
                [`robonect.${instance}.status.mode`]: ['level', 'number', WRITE],
                [`robonect.${instance}.status.battery`]: LEVEL,
            });
        const finds = found(robonect(0), robonect(1));

        expect(finds.map(({ oid }) => oid)).toEqual(['robonect.0.status.status', 'robonect.1.status.status']);
        expect(finds[1]).toMatchObject({
            name: '',
            nameAt: 'robonect.1.name',
            parts: {
                kind: 'mower',
                state: {
                    oid: 'robonect.1.status.status',
                    mapping: { mowing: [2], returning: [3], docked: [1, 4], ready: [17], stuck: [7, 8], off: [16] },
                },
                battery: 'robonect.1.status.battery',
                go: { oid: 'robonect.1.status.mode', value: 0 },
                dock: { oid: 'robonect.1.status.mode', value: 2 },
            },
        });
    });

    it('of smartgarden has its battery and its name at a neighbour', () => {
        const device = 'smartgarden.0.LOCATION_a1.DEVICE_m1';
        const id = `${device}.SERVICE_MOWER_m1`;
        const finds = found(
            holder(id, 'channel', 'SERVICE_MOWER_m1', {
                activity_value: TEXT,
                activity_control_i: ['text', 'string', WRITE],
            }),
            holder(`${device}.SERVICE_COMMON_m1`, 'channel', 'SERVICE_COMMON_m1', {
                name_value: TEXT,
                batteryLevel_value: LEVEL,
            }),
        );

        expect(finds).toMatchObject([
            {
                name: '',
                nameAt: `${device}.SERVICE_COMMON_m1.name_value`,
                parts: {
                    kind: 'mower',
                    state: {
                        oid: `${id}.activity_value`,
                        mapping: {
                            mowing: ['OK_CUTTING', 'OK_CUTTING_TIMER_OVERRIDDEN', 'OK_LEAVING'],
                            returning: ['OK_SEARCHING'],
                            docked: ['OK_CHARGING', 'PARKED_TIMER', 'PARKED_PARK_SELECTED', 'PARKED_AUTOTIMER'],
                            paused: ['PAUSED'],
                        },
                    },
                    battery: `${device}.SERVICE_COMMON_m1.batteryLevel_value`,
                    go: { oid: `${id}.activity_control_i`, value: 'START_DONT_OVERRIDE' },
                    dock: { oid: `${id}.activity_control_i`, value: 'PARK_UNTIL_NEXT_TASK' },
                },
            },
        ]);
    });

    it('of navimow is found with its texts', () => {
        const id = 'navimow.0.NV1';
        const [find] = found(
            holder(id, 'device', 'Navi', {
                'status.vehicleState': TEXT,
                'status.battery': LEVEL,
                'remote.start': BUTTON,
                'remote.dock': BUTTON,
            }),
        );

        expect(find).toMatchObject({
            name: 'Navi',
            parts: {
                kind: 'mower',
                state: {
                    oid: `${id}.status.vehicleState`,
                    mapping: {
                        mowing: ['isRunning'],
                        returning: ['isDocking'],
                        docked: ['isDocked'],
                        ready: ['isIdle', 'isIdel'],
                        paused: ['isPaused'],
                        stuck: ['isLifted', 'Error', 'error'],
                    },
                },
                battery: `${id}.status.battery`,
                go: { oid: `${id}.remote.start`, value: true },
                dock: { oid: `${id}.remote.dock`, value: true },
            },
        });
    });

    describe('of sunseeker', () => {
        const id = 'sunseeker.0.SN1';
        /** A value list of so many entries, in whatever language. */
        const list = (last: number): Record<string, string> =>
            Object.fromEntries(Array.from({ length: last + 1 }, (_, n) => [String(n), `Zustand ${n}`]));
        const sunseeker = (common: Common): DeviceFind | undefined =>
            found(
                holder(id, 'device', 'Sunny', {
                    'mower_raw.status': ['value', 'number', common],
                    'mower_raw.elec': LEVEL,
                    'remote.start': BUTTON,
                    'remote.dock': BUTTON,
                }),
            )[0];

        it('is read by the value list of its series', () => {
            expect(partsOf(sunseeker({ states: list(10) }))).toMatchObject({
                state: {
                    oid: `${id}.mower_raw.status`,
                    mapping: {
                        mowing: [1, 7],
                        returning: [2],
                        docked: [3],
                        ready: [0, 10],
                        stuck: [4, 8],
                        off: [5],
                    },
                },
                battery: `${id}.mower_raw.elec`,
                go: { oid: `${id}.remote.start`, value: true },
                dock: { oid: `${id}.remote.dock`, value: true },
            });
            expect(partsOf(sunseeker({ states: list(20) }))).toMatchObject({
                state: {
                    mapping: {
                        mowing: [2, 14],
                        returning: [7],
                        docked: [8, 9, 10],
                        ready: [0, 1, 12],
                        paused: [3],
                        stuck: [6, 17, 18],
                        off: [13, 20],
                    },
                },
            });
        });

        it('goes by the list, not by a number the adapter has added because the mower sent it', () => {
            expect(
                partsOf(sunseeker({ states: { ...list(10), 20: 20 } as unknown as Record<string, string> })),
            ).toMatchObject({
                state: { mapping: { mowing: [1, 7] } },
            });
        });

        it('is left to the user without a list: the same number means mowing or returning', () => {
            const parts = partsOf(sunseeker({}));

            expect(parts).toMatchObject({ state: { oid: `${id}.mower_raw.status` } });
            expect(parts).not.toHaveProperty('state.mapping');
        });
    });

    it('of anthbot-genie says with a boolean that something is wrong', () => {
        const id = 'anthbot-genie.0.AG1';
        const [find] = found(
            holder(id, 'device', 'Genie', {
                'metrics.status.mower': TEXT,
                'metrics.status.robotRaw': TEXT,
                'metrics.error.active': ['indicator.maintenance', 'boolean'],
                'metrics.batteryLevel': LEVEL,
                'commands.mowing.startFullMap': BUTTON,
                'commands.docking.startReturn': BUTTON,
            }),
        );

        expect(find).toMatchObject({
            name: 'Genie',
            parts: {
                kind: 'mower',
                state: {
                    oid: `${id}.metrics.status.mower`,
                    mapping: {
                        mowing: ['mowing'],
                        returning: ['returning_to_dock'],
                        docked: ['charging'],
                        ready: ['standby', 'sleeping'],
                        paused: ['paused'],
                        off: ['shutdown'],
                    },
                },
                error: { oid: `${id}.metrics.error.active`, mapping: { stuck: [true] } },
                battery: `${id}.metrics.batteryLevel`,
                go: { oid: `${id}.commands.mowing.startFullMap`, value: true },
                dock: { oid: `${id}.commands.docking.startReturn`, value: true },
            },
        });
    });
});

describe('a find that is taken over', () => {
    /** The search, its finds in their rooms taken over, stored and read again, with what their data points are. */
    const takenOver = (
        objects: Objects,
    ): { readonly devices: readonly ListedDevice[]; readonly reports: DeviceReports } => {
        const result = searchDevices(objects);
        const { list } = findsView(result, firstChoice(result, EMPTY_HOUSE), EMPTY_HOUSE, ({ oid }) => `id of ${oid}`);
        const reading = readDeviceList(JSON.stringify(list));
        if (reading.kind !== 'list') {
            throw new Error('The list can not be read.');
        }
        expect(reading.list).toEqual(list);
        return {
            devices: reading.list.devices,
            reports: Object.fromEntries(
                Object.entries(objects).map(([id, { common }]) => [
                    id,
                    { state: null, exists: true, common: common as ioBroker.StateCommon },
                ]),
            ),
        };
    };
    const watering = (...sets: Objects[]): unknown => {
        const { devices, reports } = takenOver(Object.assign({}, ...sets) as Objects);
        return devices.map(device =>
            device.kind === 'bed' ? [startOf(device, reports, devices), stopOf(device, reports, devices)] : undefined,
        );
    };

    it('waters and stops without anything to be set up', () => {
        const rain = 'rainbird.0.device.stations.4';
        const garden = 'smartgarden.0.LOCATION_a1.DEVICE_b2.SERVICE_VALVE_c3';
        const circle = 'sprinklecontrol.0.sprinkle.Tomatoes';

        expect(
            watering(
                states({
                    [`${rain}.irrigation`]: ['indicator.active', 'boolean'],
                    [`${rain}.runZone`]: ['level', 'number', WRITE],
                    'rainbird.0.device.commands.stopIrrigation': ['button.stop', 'boolean', WRITE],
                }),
                room('garden', 'Garden', rain),
            ),
        ).toEqual([
            [
                { command: { command: { oid: `${rain}.runZone`, value: 15 }, lasts: 15 } },
                { command: { command: { oid: 'rainbird.0.device.commands.stopIrrigation', value: true } } },
            ],
        ]);
        expect(
            watering(
                holder(garden, 'channel', 'SERVICE_VALVE_c3', {
                    activity_value: ['info.status', 'string'],
                    duration_value: ['text', 'string', WRITE],
                }),
                room('garden', 'Garden', garden),
            ),
        ).toEqual([
            [
                { command: { command: { oid: `${garden}.duration_value`, value: '900' }, lasts: 15 } },
                { command: { command: { oid: `${garden}.duration_value`, value: 'STOP_UNTIL_NEXT_TASK' } } },
            ],
        ]);
        expect(
            watering(
                holder(circle, 'channel', 'Tomatoes', {
                    valveOn: ['state', 'boolean'],
                    runningTime: ['state', 'string', WRITE],
                }),
                room('garden', 'Garden', circle),
            ),
        ).toEqual([
            [
                { command: { command: { oid: `${circle}.runningTime`, value: '15' }, lasts: 15 } },
                { command: { command: { oid: `${circle}.runningTime`, value: '0' } } },
            ],
        ]);
    });

    it('only stops where the safe end is not proven, with the duration set back before', () => {
        const id = 'hmip.0.devices.3014F7.channels.1';

        expect(
            watering(
                holder(id, 'channel', 'Channel 1', {
                    wateringActive: ['indicator', 'boolean'],
                    setWateringSwitchState: ['switch', 'boolean', WRITE],
                    controlOnTime: ['level.timer', 'number', { write: true, unit: 's' }],
                }),
                room('garden', 'Garden', id),
            ),
        ).toEqual([
            [
                { lacks: 'unsafe' },
                {
                    command: {
                        first: { oid: `${id}.controlOnTime`, value: 0 },
                        command: { oid: `${id}.setWateringSwitchState`, value: false },
                    },
                },
            ],
        ]);
    });

    it('sends a mower off and home', () => {
        const id = 'robonect.0.status';
        const { devices, reports } = takenOver({
            ...states({
                [`${id}.status`]: ['state', 'number'],
                [`${id}.mode`]: ['level', 'number', WRITE],
            }),
            ...room('garden', 'Garden', `${id}.status`),
        });
        const [mower] = devices as readonly MowerDevice[];

        expect(goOf(mower, reports, devices)).toEqual({ command: { command: { oid: `${id}.mode`, value: 0 } } });
        expect(dockOf(mower, reports, devices)).toEqual({ command: { command: { oid: `${id}.mode`, value: 2 } } });
    });
});
