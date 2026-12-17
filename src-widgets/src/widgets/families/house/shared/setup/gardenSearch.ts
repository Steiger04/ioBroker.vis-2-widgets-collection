/**
 * The devices of the garden in the Gerätesuche: which Beete, mowers and Regentonnen the adapters of ioBroker have
 * (ADR-0147).
 *
 * @module widgets/families/house/shared/setup/gardenSearch
 * @remarks
 * Goes by adapter and id, not by role, room or function: the roles say nothing (`value`, `state`, `text`), the
 * Type-Detector knows none of these devices, and some adapters make no channel for them. Every entry of
 * {@link ADAPTERS} was read in the source of its adapter; what is not known for certain is left out and can be set up
 * by hand. A data point is named only where its object is there.
 *
 * Guard rail „no false reassurance“: a value that does not say where a mower is, is never „in the station“; one that
 * sleeps or idles is `ready`.
 *
 * Guard rail „no water without a safe end“: `ends` is set only where the duration goes to the device, its cloud or an
 * adapter that closes the valve itself. Where that is not proven, the Beet is found without it: the widget shows and
 * stops, and the user has to say that the water ends by itself.
 *
 * A switch, a socket, a heating valve and a distance are never found: nothing tells what they are used for.
 *
 * Only `deviceSearch` uses it, so it is loaded with the search and not with the widgets. Pure.
 */
import { textOf } from '@/widgets/families/shared/objectName';
import type { DeviceValue, ValueMapping } from '@/widgets/families/shared/valueMapping';
import {
    gardenPointsOf,
    TOO_LONG_MINUTES,
    WATERING_MINUTES,
    type BedDevice,
    type BedMoisture,
    type GardenStateOf,
    type MowerDevice,
    type ValueCommand,
    type WateringStart,
    type WrittenDuration,
} from '../gardenDevices';
import { given } from '../storedParts';
import type { GardenFind, GardenParts } from './deviceFinds';
import type { SearchObjects } from './searchObjects';

/** A device of the garden as the search of its adapter knows it: how it is named may be left to its objects. */
export type GardenHit = Omit<GardenFind, 'name' | 'room'> & {
    readonly name?: string;
    /** The object that names it otherwise. */
    readonly place: string;
};

/** Where the data points of one device stand. */
interface Stand {
    /** What the ids of its data points begin with. */
    readonly root: string;
    /** The id of the data point it was recognised by. */
    readonly id: string;
    /** The id of a data point below {@link root}; `undefined` where there is none. */
    readonly at: (path: string) => string | undefined;
    /** The id of one elsewhere. */
    readonly is: (id: string) => string | undefined;
    /** The id of one in a neighbour of {@link root}, by what its id has behind their common parent. */
    readonly beside: (path: RegExp) => string | undefined;
    /** What the object of a data point says. */
    readonly common: (id: string) => ioBroker.StateCommon;
}

/** How the devices of an adapter are recognised. */
interface Adapter {
    /** The id of the data point every device of it has; the first group is the {@link Stand.root}. */
    readonly mark: RegExp;
    /** What its object has to say besides, where the id alone is not enough. */
    readonly counts?: (common: ioBroker.StateCommon) => boolean;
    readonly parts: (stand: Stand) => GardenParts;
    /** The object that names it, where that is not the one at {@link Stand.root}. */
    readonly place?: (root: string) => string;
    /** Its name, where the object at {@link Stand.root} does not say it: the text, or the data point that holds it. */
    readonly named?: (stand: Stand) => Pick<GardenHit, 'name' | 'nameAt'>;
}

/** A Beet with what is known of it. */
const bed = (parts: Partial<BedDevice>): GardenParts => ({
    kind: 'bed',
    ...parts,
    minutes: WATERING_MINUTES.standard,
    tooLongAfter: TOO_LONG_MINUTES.standard,
});

/** A Beet of which only the moisture is known, as a number. */
const onlyMoist = (oid: string | undefined): GardenParts => bed({ ...given('moisture', oid ? { oid } : undefined) });

/** A Regentonne that reports its level in percent. */
const barrel = (oid: string | undefined): GardenParts => ({
    kind: 'barrel',
    ...given('level', oid ? { oid } : undefined),
});

/** Whether a number is a percentage: one without a unit may count to 1000. */
const inPercent = ({ type, unit }: ioBroker.StateCommon): boolean => type === 'number' && unit === '%';

/** A data point with its Wertezuordnung. */
const mapped = <State extends string>(
    oid: string | undefined,
    mapping: ValueMapping<State>,
): { readonly oid: string; readonly mapping: ValueMapping<State> } | undefined => (oid ? { oid, mapping } : undefined);

/** A data point with the value that is written to it. */
const command = (oid: string | undefined, value: DeviceValue): ValueCommand | undefined =>
    oid ? { oid, value } : undefined;

/** A duration that has a data point of its own, with the button that starts. */
const separately = (
    button: string | undefined,
    durationAt: string | undefined,
    duration: WrittenDuration,
): WateringStart | undefined =>
    button && durationAt
        ? { form: 'separate', oid: button, value: true, duration: { oid: durationAt, ...duration } }
        : undefined;

/** A start with the duration as the command, for an adapter that is known to see to its end. */
const timed = (oid: string | undefined, duration: WrittenDuration): WateringStart | undefined =>
    oid ? { ends: 'adapter', form: 'duration', oid, duration } : undefined;

/** How long the water still runs. */
const left = (
    oid: string | undefined,
    form: NonNullable<BedDevice['remaining']>['form'],
): BedDevice['remaining'] | undefined => (oid ? { oid, form } : undefined);

/** The steps fyta puts the moisture of a plant in: far too dry, too dry, right, moist, too wet. */
const STEPS_OF_FYTA: ValueMapping<GardenStateOf<'moisture'>> = { dry: [1, 2], moist: [3, 4, 5] };

/** A valve that says with a boolean whether it is open. */
const OPEN_IF_TRUE: ValueMapping<GardenStateOf<'valve'>> = { open: [true], closed: [false] };

/** The name a value holds; nothing better is known where its data point is missing. */
const heldAt = (oid: string | undefined): Pick<GardenHit, 'name' | 'nameAt'> => ({ name: '', ...given('nameAt', oid) });

/** The device of a channel of hmip: the channels are only numbered. */
const hmipDevice = (root: string): string => root.replace(/\.channels\..*$/, '');

/** The longest a valve of smartgarden runs (s), one of an Irrigation Control and any other. */
const IRRIGATION_CONTROL_MAX = 5400;
const WATER_CONTROL_MAX = 36_000;

/**
 * The moisture sprinklecontrol reckons with: a percentage, or what the sensor says alone, which waters with `true`. With
 * one of its methods the same data point holds the day of the week instead.
 */
function moistureOfCircle({ at, common }: Stand): BedMoisture | undefined {
    const oid = at('actualSoilMoisture');
    if (!oid) {
        return undefined;
    }
    const { type, unit, states } = common(oid);
    if (type === 'boolean') {
        return { oid, mapping: { dry: [true], moist: [false] } };
    }
    return type === 'number' && unit === '%' && !states ? { oid } : undefined;
}

/** The name of a sensor or a mower of smartgarden; a valve has its own. */
const nameOfSmartgarden = ({ beside }: Stand): Pick<GardenHit, 'name' | 'nameAt'> =>
    heldAt(beside(/^SERVICE_COMMON_[^.]+\.name_value$/));

/** What „error“ of worx is a fault: all but none (0), a break for the rain (5) and an empty battery (12). */
const FAULTS_OF_WORX: readonly number[] = [
    ...[1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 13, 14, 15, 16, 17, 18, 19, 20],
    ...Array.from({ length: 21 }, (_, n) => 100 + n),
];

/**
 * What the states of sunseeker mean. Its two series number them differently, and only the value list tells which one a
 * mower is of. The adapter adds a number the list does not have under itself: that says nothing of the series.
 */
function mappingOfSunseeker({ states }: ioBroker.StateCommon): ValueMapping<GardenStateOf<'mower'>> | undefined {
    const list = (typeof states === 'object' ? states : {}) as Readonly<Record<string, string | number>>;
    const lists = (value: string): boolean => list[value] !== undefined && String(list[value]) !== value;
    if (lists('20')) {
        return {
            mowing: [2, 14],
            returning: [7],
            docked: [8, 9, 10],
            ready: [0, 1, 12],
            paused: [3],
            stuck: [6, 17, 18],
            off: [13, 20],
        };
    }
    return lists('10')
        ? { mowing: [1, 7], returning: [2], docked: [3], ready: [0, 10], stuck: [4, 8], off: [5] }
        : undefined;
}

/** The two commands of a mower that has a button for each. */
const remoteOf = (at: Stand['at']): Pick<MowerDevice, 'go' | 'dock'> => ({
    ...given('go', command(at('remote.start'), true)),
    ...given('dock', command(at('remote.dock'), true)),
});

/**
 * What „sprinklerState“ of sprinklecontrol says of a circle that has an order and a closed valve: its turn has not come
 * (not enough pressure or flow for one more), the break between two intervals, one that is boosted goes before, no
 * watering at this time of the day, and the break the user has made. Whether the valve is open it does not say reliably:
 * it turns „off“ as soon as the automatic is turned off, before the valve has closed.
 */
const WAITS_IN_SPRINKLECONTROL = ['wait', 'break', 'off(Boost)', 'Irrigation ban', 'extBreak'];

/** The adapters, each with what its source says. */
const ADAPTERS: readonly Adapter[] = [
    {
        // The second interface of hydrawise alone: the first one does not say whether the water runs. The cloud counts
        // the time; a 0 would start it for the default time.
        mark: /^(hydrawise\.\d+\.zones\.[^.]+)\.running$/,
        parts: ({ at }) =>
            bed({
                ...given('valve', mapped(at('running'), OPEN_IF_TRUE)),
                ...given('start', timed(at('runZone'), { unit: 's', written: 'number', step: 1 })),
                ...given('stop', command(at('stopZone'), true)),
                ...given('remaining', left(at('remaining'), 's')),
            }),
    },
    {
        // The device counts the time; the adapter reads it where it stands when the button is pressed.
        mark: /^(linktap\.\d+\.[^.]+\.[^.]+)\.watering$/,
        parts: ({ at }) => {
            const start = separately(at('StartInstantMode'), at('InstantModeDuration'), {
                unit: 'min',
                written: 'number',
                max: 1439,
                step: 1,
            });
            return bed({
                ...given('valve', mapped(at('watering'), OPEN_IF_TRUE)),
                ...given('start', start && { ends: 'adapter', ...start }),
                ...given('stop', command(at('StopInstantMode'), true)),
                ...given('remaining', left(at('onDuration'), 'min')),
            });
        },
    },
    {
        // The controller counts the time. There is no channel, and one stop for all stations.
        mark: /^(rainbird\.\d+\.device\.stations\.[^.]+)\.irrigation$/,
        parts: ({ root, at, is }) => {
            const [device] = root.split('.stations.');
            const stop = command(is(`${device}.commands.stopIrrigation`), true);
            return bed({
                ...given('valve', mapped(at('irrigation'), OPEN_IF_TRUE)),
                ...given('start', timed(at('runZone'), { unit: 'min', written: 'number', max: 120, step: 1 })),
                ...given('stop', stop && { ...stop, stopsAll: true }),
                ...given('remaining', left(at('remaining'), 's')),
            });
        },
        named: ({ root, common }) => ({
            name: textOf(common(`${root}.irrigation`).name)
                .replace(/ irrigation$/, '')
                .trim(),
        }),
    },
    {
        // The valve counts the time, and a pump is told the same way. A socket says the same things, and the set of all
        // valves is none.
        mark: /^(smartgarden\.\d+\.[^.]+\.[^.]+\.SERVICE_VALVE_(?!SET_)[^.]+)\.activity_value$/,
        parts: ({ at, beside }) =>
            bed({
                ...given(
                    'valve',
                    mapped(at('activity_value'), {
                        open: ['MANUAL_WATERING', 'SCHEDULED_WATERING'],
                        closed: ['CLOSED'],
                    }),
                ),
                ...given(
                    'start',
                    timed(at('duration_value'), {
                        unit: 's',
                        written: 'text',
                        max: beside(/^SERVICE_VALVE_SET_/) ? IRRIGATION_CONTROL_MAX : WATER_CONTROL_MAX,
                        step: 60,
                    }),
                ),
                ...given('stop', command(at('duration_value'), 'STOP_UNTIL_NEXT_TASK')),
                ...given('remaining', left(at('duration_leftover_i'), 'min')),
            }),
        named: ({ at }) => heldAt(at('name_value')),
    },
    {
        // The adapter counts the time and closes the valve, whatever adapter that belongs to. It has the only
        // moisture that is known to belong to a valve.
        mark: /^(sprinklecontrol\.\d+\.sprinkle\.[^.]+)\.valveOn$/,
        parts: stand => {
            const { at } = stand;
            return bed({
                ...given('moisture', moistureOfCircle(stand)),
                ...given('valve', mapped(at('valveOn'), OPEN_IF_TRUE)),
                ...given('start', timed(at('runningTime'), { unit: 'min', written: 'text' })),
                ...given('stop', command(at('runningTime'), '0')),
                ...given('remaining', left(at('countdown'), 'clock')),
                ...given('queue', mapped(at('sprinklerState'), { waiting: WAITS_IN_SPRINKLECONTROL })),
            });
        },
    },
    {
        // Homematic IP over its cloud. The adapter sends a duration, but also when it closes, and what that does is not
        // known: so it is 0 before the stop, and the start is not safe.
        mark: /^(hmip\.\d+\.devices\.[^.]+\.channels\.[^.]+)\.wateringActive$/,
        parts: ({ at }) => {
            const start = separately(at('setWateringSwitchState'), at('controlOnTime'), {
                unit: 's',
                written: 'number',
            });
            const stop = command(at('setWateringSwitchState'), false);
            return bed({
                ...given('valve', mapped(at('wateringActive'), OPEN_IF_TRUE)),
                ...given('start', start),
                ...given('stop', stop && (start ? { ...stop, resetsDuration: true as const } : stop)),
            });
        },
        place: hmipDevice,
    },
    {
        // How the moisture is for this very plant. 0 is „no data“.
        mark: /^(fyta\.\d+\.[^.]+\.[^.]+)\.moisture_status$/,
        parts: ({ at }) => bed({ ...given('moisture', mapped(at('moisture_status'), STEPS_OF_FYTA)) }),
    },
    {
        // A sensor of smartgarden is a device of its own; which valve waters what it feels, only the user knows.
        mark: /^(smartgarden\.\d+\.[^.]+\.[^.]+\.SERVICE_SENSOR_[^.]+)\.soilHumidity_value$/,
        parts: ({ at }) => onlyMoist(at('soilHumidity_value')),
        named: nameOfSmartgarden,
    },
    {
        mark: /^((?:zigbee|zigbee2mqtt)\.\d+\.[^.]+)\.soil_moisture$/,
        counts: inPercent,
        parts: ({ at }) => onlyMoist(at('soil_moisture')),
    },
    {
        mark: /^(hmip\.\d+\.devices\.[^.]+\.channels\.[^.]+)\.soilMoisture$/,
        counts: inPercent,
        parts: ({ at }) => onlyMoist(at('soilMoisture')),
        place: hmipDevice,
    },
    {
        mark: /^(hm-rpc\.\d+\.[^.]+\.[^.]+)\.SOIL_MOISTURE$/,
        counts: inPercent,
        parts: ({ at }) => onlyMoist(at('SOIL_MOISTURE')),
    },
    {
        mark: /^(hm-rpc\.\d+\.[^.]+\.[^.]+)\.FILLING_LEVEL$/,
        counts: inPercent,
        parts: ({ at }) => barrel(at('FILLING_LEVEL')),
    },
    {
        mark: /^((?:zigbee|zigbee2mqtt)\.\d+\.[^.]+)\.liquid_level_percent$/,
        counts: inPercent,
        parts: ({ at }) => barrel(at('liquid_level_percent')),
    },
    {
        // tuya numbers its data points and names them by what they are.
        mark: /^(tuya\.\d+\.[^.]+)\.\d+$/,
        counts: common => textOf(common.name) === 'liquid_level_percent' && inPercent(common),
        parts: ({ id }) => barrel(id),
    },
    {
        // What it does and what is wrong are two texts. „Resume the schedule“ needs no duration, and the user's
        // schedule holds. The device is named after its model.
        mark: /^(husqvarna-automower-connect\.\d+\.[^.]+)\.mower\.activity$/,
        parts: ({ at }) => ({
            kind: 'mower',
            ...given(
                'state',
                mapped(at('mower.activity'), {
                    mowing: ['MOWING', 'LEAVING'],
                    returning: ['GOING_HOME'],
                    docked: ['CHARGING', 'PARKED_IN_CS'],
                    stuck: ['STOPPED_IN_GARDEN'],
                }),
            ),
            ...given(
                'error',
                mapped(at('mower.state'), {
                    paused: ['PAUSED'],
                    stuck: ['ERROR', 'FATAL_ERROR', 'ERROR_AT_POWER_UP', 'STOPPED'],
                    off: ['OFF'],
                }),
            ),
            ...given('battery', at('battery.batteryPercent')),
            ...given('go', command(at('ACTIONS.RESUMESCHEDULE'), true)),
            ...given('dock', command(at('ACTIONS.PARKUNTILNEXTSCHEDULE'), true)),
        }),
        named: ({ at }) => given('nameAt', at('system.name')),
    },
    {
        // `mower.state` is a switch that the adapter resets by itself; it neither reports nor commands.
        mark: /^(worx\.\d+\.[^.]+)\.mower\.status$/,
        parts: ({ at }) => ({
            kind: 'mower',
            ...given(
                'state',
                mapped(at('mower.status'), {
                    mowing: [2, 3, 4, 6, 7, 12, 31, 32, 33, 103, 110, 111],
                    returning: [5, 30, 104],
                    docked: [1],
                    ready: [0],
                    paused: [34],
                    stuck: [8, 9, 10],
                }),
            ),
            ...given('error', mapped(at('mower.error'), { stuck: FAULTS_OF_WORX })),
            ...given('battery', at('mower.batteryState')),
            ...given('go', command(at('mower.sendCommand'), 1)),
            ...given('dock', command(at('mower.sendCommand'), 3)),
        }),
    },
    {
        // One mower for an instance, without a channel. Its mode is the command: „Auto“ and „Home“.
        mark: /^(robonect\.\d+)\.status\.status$/,
        parts: ({ at }) => ({
            kind: 'mower',
            ...given(
                'state',
                mapped(at('status.status'), {
                    mowing: [2],
                    returning: [3],
                    docked: [1, 4],
                    ready: [17],
                    stuck: [7, 8],
                    off: [16],
                }),
            ),
            ...given('battery', at('status.battery')),
            ...given('go', command(at('status.mode'), 0)),
            ...given('dock', command(at('status.mode'), 2)),
        }),
        named: ({ at }) => heldAt(at('name')),
    },
    {
        // Both commands are values of one data point, the battery is at a neighbour.
        mark: /^(smartgarden\.\d+\.[^.]+\.[^.]+\.SERVICE_MOWER_[^.]+)\.activity_value$/,
        parts: ({ at, beside }) => ({
            kind: 'mower',
            ...given(
                'state',
                mapped(at('activity_value'), {
                    mowing: ['OK_CUTTING', 'OK_CUTTING_TIMER_OVERRIDDEN', 'OK_LEAVING'],
                    returning: ['OK_SEARCHING'],
                    docked: ['OK_CHARGING', 'PARKED_TIMER', 'PARKED_PARK_SELECTED', 'PARKED_AUTOTIMER'],
                    paused: ['PAUSED'],
                }),
            ),
            ...given('battery', beside(/^SERVICE_COMMON_[^.]+\.batteryLevel_value$/)),
            ...given('go', command(at('activity_control_i'), 'START_DONT_OVERRIDE')),
            ...given('dock', command(at('activity_control_i'), 'PARK_UNTIL_NEXT_TASK')),
        }),
        named: nameOfSmartgarden,
    },
    {
        // `isIdel` is what some models send.
        mark: /^(navimow\.\d+\.[^.]+)\.status\.vehicleState$/,
        parts: ({ at }) => ({
            kind: 'mower',
            ...given(
                'state',
                mapped(at('status.vehicleState'), {
                    mowing: ['isRunning'],
                    returning: ['isDocking'],
                    docked: ['isDocked'],
                    ready: ['isIdle', 'isIdel'],
                    paused: ['isPaused'],
                    stuck: ['isLifted', 'Error', 'error'],
                }),
            ),
            ...given('battery', at('status.battery')),
            ...remoteOf(at),
        }),
    },
    {
        mark: /^(sunseeker\.\d+\.[^.]+)\.mower_raw\.status$/,
        parts: ({ id, at, common }) => ({
            kind: 'mower',
            state: { oid: id, ...given('mapping', mappingOfSunseeker(common(id))) },
            ...given('battery', at('mower_raw.elec')),
            ...remoteOf(at),
        }),
    },
    {
        mark: /^(anthbot-genie\.\d+\.[^.]+)\.metrics\.status\.mower$/,
        parts: ({ at }) => ({
            kind: 'mower',
            ...given(
                'state',
                mapped(at('metrics.status.mower'), {
                    mowing: ['mowing'],
                    returning: ['returning_to_dock'],
                    docked: ['charging'],
                    ready: ['standby', 'sleeping'],
                    paused: ['paused'],
                    off: ['shutdown'],
                }),
            ),
            ...given('error', mapped(at('metrics.error.active'), { stuck: [true] })),
            ...given('battery', at('metrics.batteryLevel')),
            ...given('go', command(at('commands.mowing.startFullMap'), true)),
            ...given('dock', command(at('commands.docking.startReturn'), true)),
        }),
    },
];

/** The data points that stand for a device; not one that belongs to several. */
function statesOf(parts: GardenParts): readonly string[] {
    const shared = parts.kind === 'bed' && parts.stop?.stopsAll ? parts.stop.oid : undefined;
    return gardenPointsOf({ id: '', room: '', name: '', ...parts }).filter(oid => oid !== shared);
}

/**
 * Searches for the devices of the garden.
 *
 * @param objects - The objects of ioBroker, all of them with `common`.
 * @returns What was found, each by a data point of its own.
 */
export function searchGarden(objects: SearchObjects): readonly GardenHit[] {
    const ids = Object.keys(objects).filter(id => objects[id].type === 'state');
    const known = new Set(ids);
    const commonOf = (id: string): ioBroker.StateCommon => objects[id].common as ioBroker.StateCommon;
    const is = (id: string): string | undefined => (known.has(id) ? id : undefined);
    const standAt = (root: string, id: string): Stand => ({
        root,
        id,
        is,
        at: path => is(`${root}.${path}`),
        beside: path => {
            const parent = root.slice(0, root.lastIndexOf('.') + 1);
            return ids.find(id => id.startsWith(parent) && path.test(id.slice(parent.length)));
        },
        common: commonOf,
    });
    return ids.flatMap((id): GardenHit[] => {
        for (const { mark, counts, parts: partsAt, place = (one: string) => one, named } of ADAPTERS) {
            const root = mark.exec(id)?.[1];
            if (root !== undefined && (!counts || counts(commonOf(id)))) {
                const stand = standAt(root, id);
                const parts = partsAt(stand);
                return [
                    {
                        kind: parts.kind,
                        oid: id,
                        states: statesOf(parts),
                        place: place(root),
                        parts,
                        ...named?.(stand),
                    },
                ];
            }
        }
        return [];
    });
}
