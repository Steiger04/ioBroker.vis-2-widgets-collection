/**
 * The Gerätesuche: which lamps, windows, smoke detectors, locks and temperatures somebody has made known as devices
 * in ioBroker, and which devices of the garden there are (ADR-0147). A suggestion for the user, made in „Haus einrichten“ alone; no widget searches.
 *
 * @module widgets/families/house/shared/setup/deviceSearch
 * @remarks
 * Carries the ioBroker Type-Detector: load it with `import()` when the search starts, never statically.
 *
 * Known is what a room or a function reaches or what has a smart name, for every Geräteart, and as a lamp what its
 * adapter calls one by the role of the channel or device. Anything else would bring in keys and valves.
 *
 * What is looked through are *places*: a channel, a device or a folder with those of its own states that are known,
 * or a single state that is so itself. A place yields one device per Geräteart at most, so a
 * lamp that fits several patterns is one lamp. What the detector names is then looked at once more, because it goes
 * by type and function where a role says nothing:
 *
 * - A window needs a word of its own for it: a role, a value list, or the function „Fenster“. A key or a valve has
 *   none. What a thermostat says of the window beside it is no window.
 * - A value list that can only be a window handle, a smoke detector or a lock counts without role and function; the
 *   detector takes smoke from a boolean alone.
 * - A lock may report itself at one data point and take its commands at another: the one that can only be read
 *   reports.
 * - A group of lamps is none. The virtual channels of one Homematic actuator are one device, and so is what its
 *   adapter calls one lamp, whatever channels it has.
 *
 * The garden is searched another way, by adapter (`gardenSearch`): neither roles nor the detector know a Beet, a
 * mower or a Regentonne.
 *
 * Pure.
 */
import ChannelDetectorModule, { Types, type PatternControl } from '@iobroker/type-detector';

import { ancestorsOf, textOf } from '@/widgets/families/shared/objectName';
import type { HouseKind, LockCommand, MappedKind } from '../deviceList';
import { recogniseCommand, recogniseMapping, type DeviceMapping } from '../deviceRecognition';
import { inListOrder, type GardenFind, type HouseFind, type SearchResult } from './deviceFinds';
import { searchGarden } from './gardenSearch';
import { HOUSE_KINDS } from './houseDraft';
import type { SearchObjects } from './searchObjects';

/** The package is CommonJS in one of its builds: there the class arrives below `default`. */
const ChannelDetector =
    (ChannelDetectorModule as unknown as { default?: typeof ChannelDetectorModule }).default ?? ChannelDetectorModule;

/** The names the detector gives the states a lamp is switched or dimmed with, the best first. */
const LAMP = ['ON', 'ON_SET', 'SET', 'DIMMER', 'BRIGHTNESS', 'ON_ACTUAL', 'ACTUAL'] as const;

/** What a type of the detector is for the house, and which of its states reports it, the best first. */
const KIND_OF: Readonly<Partial<Record<Types, readonly [kind: HouseKind, states: readonly string[]]>>> = {
    [Types.light]: ['light', LAMP],
    [Types.dimmer]: ['light', LAMP],
    [Types.ct]: ['light', LAMP],
    [Types.hue]: ['light', LAMP],
    [Types.cie]: ['light', LAMP],
    [Types.rgb]: ['light', LAMP],
    [Types.rgbSingle]: ['light', LAMP],
    [Types.rgbwSingle]: ['light', LAMP],
    [Types.window]: ['window', ['ACTUAL']],
    [Types.windowTilt]: ['window', ['ACTUAL']],
    [Types.door]: ['window', ['ACTUAL']],
    [Types.contact]: ['window', ['ACTUAL']],
    [Types.fireAlarm]: ['smoke', ['ACTUAL']],
    [Types.lock]: ['lock', ['ACTUAL', 'SET']],
    [Types.temperature]: ['temperature', ['ACTUAL']],
    [Types.thermostat]: ['temperature', ['ACTUAL']],
    [Types.airCondition]: ['temperature', ['ACTUAL']],
};

/** The functions „Fenster“ and „Türen“, by any of their names. */
const WINDOW_FUNCTION = /window|fenster|\bdoors?\b|t(ü|ue)r(en)?\b|окн|двер/i;

/** The roles that report a window or a door. */
const WINDOW_ROLE = /^(state|sensor|value|indicator)\.(window|door)$/;

/** The roles of a contact that does not say what it is fixed to: the function „Fenster“ does. */
const CONTACT_ROLES: readonly string[] = ['state', 'sensor', 'sensor.contact'];

/** The role of a set temperature: where one is, the window state belongs to the heating. */
const SET_TEMPERATURE = /^level\.temperature(\.|$)/;

/** The role of a channel or a device that its adapter calls a lamp. */
const LAMP_ROLE = /^light(\.|$)/;

/** The states a group of lamps has beside those of a lamp, and how adapters call such a group. */
const GROUP_ROLE = /^(group|lightgroup|room|zone)$/i;
const GROUP_STATE = /\.(any|all)_?on$/i;
const GROUP_ID = /(^|\.)groups?(_[^.]+|\.[^.]+)?$/i;

/** A room or a function. */
interface Membership {
    readonly id: string;
    /** Its names, in every language it has one. */
    readonly names: readonly string[];
    readonly members: ReadonlySet<string>;
}

/** Where a device is looked for, see the module's remarks. */
interface Place {
    readonly id: string;
    readonly states: string[];
    /** Those of them that a room or a function reaches or that have a smart name; the others are a lamp's alone. */
    readonly known: Set<string>;
    /** The channel or device its adapter calls a lamp. */
    readonly lamp: string | undefined;
}

/** What the detector found at a place: the data points by Geräteart, the best first. */
type Picks = Partial<Record<HouseKind, readonly string[]>>;

const commonOf = (objects: SearchObjects, id: string): ioBroker.StateCommon =>
    objects[id].common as ioBroker.StateCommon;

const isReadable = ({ read }: ioBroker.StateCommon): boolean => read !== false;
const isWritable = ({ write }: ioBroker.StateCommon): boolean => write !== false;

/** The rooms or functions, by id. */
const membershipsOf = (objects: SearchObjects, prefix: string): readonly Membership[] =>
    Object.keys(objects)
        .filter(id => id.startsWith(prefix) && objects[id].type === 'enum')
        .sort()
        .map(id => {
            const { name, members } = objects[id].common as ioBroker.EnumCommon;
            return {
                id,
                names: [
                    id.slice(id.lastIndexOf('.') + 1),
                    ...(typeof name === 'object' ? Object.values(name) : [name]),
                ].filter(Boolean),
                members: new Set(members),
            };
        });

/** Those an object is in, itself or through what it stands below. */
const reaching = (id: string, memberships: readonly Membership[]): readonly Membership[] => {
    const line = [id, ...ancestorsOf(id)];
    return memberships.filter(({ members }) => line.some(one => members.has(one)));
};

/** The room nearest to an object: its own, else the one of its channel, then of its device. */
const roomOf = (id: string, rooms: readonly Membership[]): string | undefined => {
    for (const one of [id, ...ancestorsOf(id)]) {
        const room = rooms.find(({ members }) => members.has(one));
        if (room) {
            return room.id;
        }
    }
    return undefined;
};

/** The nearest channel, device or folder above an object. */
const containerOf = (objects: SearchObjects, id: string): string | undefined =>
    ancestorsOf(id).find(above => ['channel', 'device', 'folder'].includes(objects[above]?.type));

/** The device an object belongs to, else its container. */
const deviceOf = (objects: SearchObjects, id: string): string =>
    [id, ...ancestorsOf(id)].find(one => objects[one]?.type === 'device') ?? containerOf(objects, id) ?? id;

/** The places of the states that are known, see the module's remarks. */
function placesOf(objects: SearchObjects, memberships: readonly Membership[]): readonly Place[] {
    const ids = Object.keys(objects).sort();
    const known = new Set(memberships.flatMap(one => [...one.members]));
    const lamps = new Set<string>();
    for (const id of ids) {
        const { type, common } = objects[id];
        const { role, smartName } = common as { role?: string; smartName?: ioBroker.SmartName };
        if (smartName && type !== 'enum') {
            known.add(id);
        }
        if ((type === 'channel' || type === 'device') && LAMP_ROLE.test(role ?? '')) {
            lamps.add(id);
        }
    }
    const places = new Map<string, Place>();
    for (const id of ids) {
        if (objects[id].type !== 'state') {
            continue;
        }
        const line = [id, ...ancestorsOf(id)];
        const isKnown = line.some(one => known.has(one));
        const lamp = line.find(one => lamps.has(one));
        if (!isKnown && !lamp) {
            continue;
        }
        const container = containerOf(objects, id);
        // In a folder, a state that is known itself is a device of its own.
        const alone = !container || (objects[container].type === 'folder' && known.has(id));
        const at = alone ? id : container;
        const place = places.get(at) ?? { id: at, states: [], known: new Set(), lamp };
        places.set(at, place);
        place.states.push(id);
        if (isKnown) {
            place.known.add(id);
        }
    }
    return [...places.values()];
}

/** Tells whether a place is a group of lamps: switching it switches lamps that are there themselves. */
function groupsIn(objects: SearchObjects): (place: string) => boolean {
    const parentOf = (id: string): string => id.slice(0, id.lastIndexOf('.'));
    const grouped = new Set(
        Object.keys(objects)
            .filter(id => GROUP_STATE.test(id))
            .map(parentOf),
    );
    const isGroup = (id: string): boolean =>
        GROUP_ID.test(id) ||
        grouped.has(id) ||
        (objects[id]?.type as string) === 'group' ||
        GROUP_ROLE.test((objects[id]?.common as { role?: string } | undefined)?.role ?? '');
    return place => isGroup(place) || (objects[place].type === 'state' && isGroup(parentOf(place)));
}

/** The kind of a Homematic channel. */
function channelTypeOf(objects: SearchObjects, id: string): string {
    const type: unknown = (objects[id].native as { TYPE?: unknown } | undefined)?.TYPE;
    return typeof type === 'string' ? type : '';
}

/**
 * Makes the detector ready for a set of objects. It reads the function of an object from the id of its enum and
 * looks for it no further up than the device: here it gets the names of the functions as well, with every state
 * they reach.
 *
 * @param objects - The objects.
 * @param functions - The functions.
 * @param states - The states of all places.
 * @returns Looks at one place.
 */
function detectorOver(
    objects: SearchObjects,
    functions: readonly Membership[],
    states: readonly string[],
): (place: Place) => Picks {
    const enums: Record<string, ioBroker.Object> = {};
    for (const one of functions) {
        const members = states.filter(id => reaching(id, [one]).length > 0);
        for (const name of one.names) {
            const id = `enum.functions.${one.id}.${name.replaceAll('.', ' ')}`;
            enums[id] = { _id: id, type: 'enum', common: { name, members }, native: {} };
        }
    }
    const enumIds = Object.keys(enums);
    const all = { ...objects, ...enums };
    const detector = new ChannelDetector();

    return ({ id, states: own }) => {
        const controls: readonly PatternControl[] =
            detector.detect({
                objects: all,
                id,
                // All it sees of the place: no state of a channel below, which is a place of its own.
                _keysOptional: [...enumIds, ...own].sort(),
                _keysOptionalSorted: true,
                ignoreCache: true,
                allowedTypes: Object.keys(KIND_OF) as Types[],
            }) ?? [];
        const picks: Partial<Record<HouseKind, string[]>> = {};
        for (const kind of HOUSE_KINDS) {
            const found = controls.flatMap(control => {
                const [meant, names] = KIND_OF[control.type] ?? [];
                return meant === kind
                    ? control.states.flatMap(state =>
                          state.id && names?.includes(state.name)
                              ? [{ id: state.id, rank: names.indexOf(state.name) }]
                              : [],
                      )
                    : [];
            });
            picks[kind] = [...new Set(found.sort((a, b) => a.rank - b.rank).map(state => state.id))];
        }
        return picks;
    };
}

/**
 * Whether a state says itself that it reports a window: by its role, or by a value list. One without „tilted“ may
 * be that of a valve, so there the function has to say it too.
 */
const reportsWindow = (common: ioBroker.StateCommon, atWindows: boolean): boolean => {
    const values = recogniseMapping('window', { ...common, role: '' });
    return WINDOW_ROLE.test(common.role ?? '') || (values !== undefined && (atWindows || 'tilted' in values));
};

/** The Wertezuordnung of a find: a lamp the detector switches by this state is switched, whatever its role. */
const mappingOf = (kind: MappedKind, common: ioBroker.StateCommon): DeviceMapping | undefined =>
    recogniseMapping(kind, common) ??
    (kind === 'light'
        ? recogniseMapping(kind, { ...common, role: common.type === 'number' ? 'level.dimmer' : 'switch.light' })
        : undefined);

/** The name of what stands at a place: the channel's where it has one of its own, else the device's. */
function nameOf(objects: SearchObjects, place: string): string {
    const nameAt = (id: string): string => textOf(objects[id]?.common.name).trim();
    const own = nameAt(place);
    const device = objects[place]?.type === 'channel' ? deviceOf(objects, place) : place;
    // „Switch Pantry:1“: Homematic numbers the channels nobody has named.
    const named = own && !/:\d+$/.test(own) ? own : nameAt(device) || own;
    return named || place.slice(place.lastIndexOf('.') + 1);
}

/** A find with the place it comes from. */
interface Placed extends HouseFind {
    readonly place: Place;
}

/** Leaves out the further channels of what its adapter calls one lamp. */
function withoutLampTwins(finds: readonly Placed[]): readonly Placed[] {
    const isKnown = ({ place }: Placed): boolean => place.known.size > 0;
    const kept = finds.filter(isKnown);
    for (const find of finds.filter(one => !isKnown(one))) {
        const twin = kept.findIndex(({ kind, place }) => kind === 'light' && place.lamp === find.place.lamp);
        if (twin < 0) {
            kept.push(find);
        } else {
            kept[twin] = { ...kept[twin], states: [...kept[twin].states, ...find.states] };
        }
    }
    return kept;
}

/** Leaves out the further virtual channels of an actuator: three of them switch the one lamp. */
function withoutVirtualTwins(objects: SearchObjects, finds: readonly Placed[]): readonly Placed[] {
    const numberOf = (place: string): number => Number(place.slice(place.lastIndexOf('.') + 1));
    const kept: { find: Placed; last: number }[] = [];
    for (const find of [...finds].sort((a, b) => numberOf(a.place.id) - numberOf(b.place.id))) {
        const number = numberOf(find.place.id);
        const twin =
            channelTypeOf(objects, find.place.id).includes('VIRTUAL') &&
            kept.find(
                ({ find: other, last }) =>
                    other.kind === find.kind &&
                    last === number - 1 &&
                    deviceOf(objects, other.place.id) === deviceOf(objects, find.place.id),
            );
        if (twin) {
            twin.last = number;
            twin.find = { ...twin.find, states: [...twin.find.states, ...find.states] };
        } else {
            kept.push({ find, last: number });
        }
    }
    return kept.map(({ find }) => find);
}

/** Leaves out what an alias stands for where the alias is found too: the user has made it to be used instead. */
function withoutAliased(objects: SearchObjects, finds: readonly Placed[]): readonly Placed[] {
    const targetsOf = ({ states }: Placed): readonly string[] =>
        states.flatMap(id => {
            const target = commonOf(objects, id).alias?.id;
            return typeof target === 'object' ? [target.read, target.write] : (target ?? []);
        });
    const originals = new Map<Placed, readonly Placed[]>();
    for (const alias of finds) {
        const targets = targetsOf(alias);
        originals.set(
            alias,
            finds.filter(
                one => one !== alias && one.kind === alias.kind && one.states.some(id => targets.includes(id)),
            ),
        );
    }
    const replaced = new Set([...originals.values()].flat());
    return finds
        .filter(find => !replaced.has(find))
        .map(find => {
            const behind = originals.get(find) ?? [];
            const room = find.room ?? behind.find(one => one.room)?.room;
            return {
                ...find,
                ...(room ? { room } : {}),
                states: [...find.states, ...behind.flatMap(({ states }) => states)],
            };
        });
}

/**
 * Searches for the devices of the house.
 *
 * @param given - The states, channels, devices, folders, rooms and functions of ioBroker.
 * @returns What was found, by Geräteart and name, and the rooms of ioBroker.
 */
export function searchDevices(given: SearchObjects): SearchResult {
    // An object without `common` is broken; one of them must not end the search.
    const objects: SearchObjects = Object.fromEntries(Object.entries(given).filter(([, object]) => object?.common));
    const rooms = membershipsOf(objects, 'enum.rooms.');
    const functions = membershipsOf(objects, 'enum.functions.');
    const places = placesOf(objects, [...rooms, ...functions]);
    const pick = detectorOver(
        objects,
        functions,
        places.flatMap(({ states }) => states),
    );

    const heated = new Set(
        Object.keys(objects)
            .filter(id => objects[id].type === 'state' && SET_TEMPERATURE.test(commonOf(objects, id).role ?? ''))
            .map(id => deviceOf(objects, id)),
    );

    const isGroup = groupsIn(objects);

    /** The states that report a device of this kind, the best first; none where there is no such device. */
    const statesOf = (
        kind: HouseKind,
        place: Place,
        readable: readonly string[],
        picked: readonly string[],
    ): readonly string[] => {
        const common = (id: string): ioBroker.StateCommon => commonOf(objects, id);
        const isHeating = heated.has(deviceOf(objects, place.id));
        switch (kind) {
            case 'light':
                return isGroup(place.id) ? [] : picked;
            case 'window': {
                const atWindows = reaching(place.id, functions).some(({ names }) =>
                    names.some(name => WINDOW_FUNCTION.test(name)),
                );
                const contacts = atWindows
                    ? picked.filter(id => common(id).type === 'boolean' && CONTACT_ROLES.includes(common(id).role))
                    : [];
                return isHeating
                    ? []
                    : [...new Set([...readable.filter(id => reportsWindow(common(id), atWindows)), ...contacts])];
            }
            case 'lock':
            case 'smoke':
                if (kind === 'lock' && isHeating) {
                    // The child lock of a thermostat.
                    return [];
                }
                return picked.length
                    ? picked
                    : readable
                          .filter(id => recogniseMapping(kind, common(id)))
                          // What can only be read reports; what can be written may be no more than the last command.
                          .sort((a, b) => Number(isWritable(common(a))) - Number(isWritable(common(b))));
            default:
                return picked;
        }
    };

    /** Where a lock takes its commands, when its report can only be read: what the place has with the words for it. */
    const commandOf = (place: Place, report: string): LockCommand | undefined => {
        if (isWritable(commonOf(objects, report))) {
            return undefined;
        }
        for (const oid of place.states) {
            const common = commonOf(objects, oid);
            const mapping = place.known.has(oid) && isWritable(common) ? recogniseCommand(common) : undefined;
            if (mapping) {
                return { oid, mapping };
            }
        }
        return undefined;
    };

    const finds = places.flatMap(place => {
        if (channelTypeOf(objects, place.id) === 'MAINTENANCE') {
            return [];
        }
        const readable = place.states.filter(id => isReadable(commonOf(objects, id)));
        const picks = pick({ ...place, states: readable });
        return HOUSE_KINDS.flatMap((kind): Placed[] => {
            // What is only called a lamp is one, and nothing else that stands beside it.
            const counts = (id: string): boolean => kind === 'light' || place.known.has(id);
            const states = statesOf(kind, place, readable.filter(counts), (picks[kind] ?? []).filter(counts));
            if (states.length === 0) {
                return [];
            }
            const [oid] = states;
            const room = states.map(id => roomOf(id, rooms)).find(Boolean);
            const mapping = kind === 'temperature' ? undefined : mappingOf(kind, commonOf(objects, oid));
            const command = kind === 'lock' ? commandOf(place, oid) : undefined;
            return [
                {
                    place,
                    kind,
                    oid,
                    states: command ? [...new Set([...states, command.oid])] : states,
                    name: nameOf(objects, place.id),
                    ...(room ? { room } : {}),
                    ...(mapping ? { mapping } : {}),
                    ...(command ? { command } : {}),
                },
            ];
        });
    });

    const garden = searchGarden(objects).map(({ place, states, name, ...find }): GardenFind => {
        const at = states.map(id => roomOf(id, rooms)).find(Boolean);
        return { ...find, states, name: name ?? nameOf(objects, place), ...(at ? { room: at } : {}) };
    });

    return {
        finds: [
            ...withoutAliased(objects, withoutVirtualTwins(objects, withoutLampTwins(finds))).map(
                ({ place: _place, ...find }) => find,
            ),
            ...garden,
        ].sort(inListOrder),
        rooms: rooms
            .map(({ id, names }) => ({ id, name: textOf(objects[id].common.name) || names[0] }))
            .sort((a, b) => a.name.localeCompare(b.name)),
    };
}
