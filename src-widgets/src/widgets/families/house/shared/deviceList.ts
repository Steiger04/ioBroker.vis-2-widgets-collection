/**
 * The device list of the house family (ADR-0147): its stored form and the one place that reads it.
 *
 * @module widgets/families/house/shared/deviceList
 * @remarks
 * One list for the whole installation, JSON text in the data point {@link HOUSE_STATE_ID} beside the
 * theme. Every house widget and the window that sets the house up read it through {@link readDeviceList}.
 *
 * Read by the Rückfall-Regel (ADR-0115): an unusable entry is left out and counted, an unusable
 * setting reads as unset, the rest counts. Four cases stay apart: no value at all (the house is not set
 * up), a value that is no list, a list of a newer version (read as far as it is known, never written
 * over) and a list with entries left out. Whether the data point could be read at all is the reader's
 * to say (`widgets/families/house/shared/houseWatch`).
 *
 * A device value becomes a neutral state by the stored Wertezuordnung alone (ADR-0119, ADR-0120):
 * nothing is guessed at runtime. A dimmer reports a number, which no list of values covers; it stores
 * the rule `{ dimmer: true }` instead: above 0 is on. A temperature needs none, it is its number.
 *
 * Stored in user installations from the first release on: keys and values stay. Pure.
 */
import { isRecord, OBJECT_BLOB, readUsableJson } from '@/core/util/usableJson';
import { readValueMapping, type ValueMapping } from '@/widgets/families/shared/valueMapping';
import { GARDEN_KINDS, gardenPointsOf, readGardenDevice, valvePointsOf, type GardenDevice } from './gardenDevices';
import { given, oidOf, shapeOf, textOf } from './storedParts';

/** The id of the data point with the device list; the adapter creates it (`io-package.json`). */
export const HOUSE_STATE_ID = 'vis-2-widgets-collection.0.house';

/**
 * The version this code writes and knows.
 *
 * @remarks
 * 2 since there are garden devices. Version 1 has none, and code that knows only that one would leave them out when
 * storing; it never writes over a list with a higher version. A list of version 1 reads whole.
 */
export const DEVICE_LIST_VERSION = 2;

/** The Bauformen the house can be drawn in, the default first. */
export const BUILDINGS = ['house', 'bungalow', 'flat'] as const;

/** A Bauform. */
export type Building = (typeof BUILDINGS)[number];

/** What is drawn of an installation that has no house yet. */
export const NOT_SET_UP = { rooms: [], building: BUILDINGS[0] } as const;

/** Stored as the Platz of a room the user has taken out of the picture; nothing stored: nobody has chosen. */
export const NO_PLACE = 'none';

/** The emergency number while none is set. */
export const STANDARD_EMERGENCY_NUMBER = '112';

/** How many hours after the last snowfall snow may lie without a snow depth: range and default. */
export const SNOW_HOURS = { min: 0, max: 72, standard: 12 } as const;

/** The neutral states of each Geräteart that reads through a Wertezuordnung, in panel order. */
export const DEVICE_STATES = {
    light: ['on', 'off'],
    window: ['closed', 'tilted', 'open'],
    smoke: ['clear', 'smoke'],
    lock: ['locked', 'unlocked'],
} as const;

/** The neutral weather states the weather data point maps onto. */
export const WEATHER_STATES = ['clear', 'clouds', 'rain', 'snow', 'hail'] as const;

/** A Geräteart whose state comes from a Wertezuordnung. */
export type MappedKind = keyof typeof DEVICE_STATES;

/** A neutral state of a Geräteart. */
export type DeviceStateOf<K extends MappedKind> = (typeof DEVICE_STATES)[K][number];

/** A neutral weather state. */
export type WeatherState = (typeof WEATHER_STATES)[number];

/** The units a snow depth is read in. */
export const SNOW_DEPTH_UNITS = ['m', 'cm', 'mm'] as const;

/** A unit of the snow depth. */
export type SnowDepthUnit = (typeof SNOW_DEPTH_UNITS)[number];

/** The stored rule of a dimmer: its number above 0 reads as on, 0 as off. */
export interface DimmerRule {
    readonly dimmer: true;
}

/** A room of the house. */
export interface HouseRoom {
    /** Its id in the list; devices and the room widget name it. */
    readonly id: string;
    readonly name: string;
    /** The ioBroker room it was taken from. */
    readonly source?: string;
    /** Its Platz in the drawing, per Bauform, or {@link NO_PLACE}. */
    readonly places: Readonly<Partial<Record<Building, string>>>;
}

/** What every device has. */
interface DeviceBase {
    readonly id: string;
    /** The id of its room; a room the list does not have leaves the device without one. */
    readonly room: string;
    readonly name: string;
    /** The id of its data point; empty while it has none. */
    readonly oid: string;
}

/** A lamp. */
export interface LightDevice extends DeviceBase {
    readonly kind: 'light';
    readonly mapping?: ValueMapping<DeviceStateOf<'light'>> | DimmerRule;
    /** „Bleibt an“: neither switched off with the others nor counted as open. */
    readonly staysOn?: true;
}

/** A window. */
export interface WindowDevice extends DeviceBase {
    readonly kind: 'window';
    readonly mapping?: ValueMapping<DeviceStateOf<'window'>>;
}

/** A smoke detector. */
export interface SmokeDevice extends DeviceBase {
    readonly kind: 'smoke';
    readonly mapping?: ValueMapping<DeviceStateOf<'smoke'>>;
}

/** Where a lock takes its commands, when that is not the data point that reports it. */
export interface LockCommand {
    /** The id of the data point. */
    readonly oid: string;
    /** What is written there; a value that opens the latch stands for none of the states. */
    readonly mapping?: ValueMapping<DeviceStateOf<'lock'>>;
    /** Whether the user checked at the door that {@link mapping} is right, as {@link LockDevice.checked}. */
    readonly checked?: true;
}

/** A door lock. */
export interface LockDevice extends DeviceBase {
    readonly kind: 'lock';
    readonly mapping?: ValueMapping<DeviceStateOf<'lock'>>;
    /**
     * Whether the user checked at the door that what the lock reports with {@link mapping} is right. Where the object
     * of the data point does not say what its values mean, nothing operates the lock without it.
     */
    readonly checked?: true;
    /** Its command point; without one the data point that reports it is written. */
    readonly command?: LockCommand;
}

/** A room temperature. */
export interface TemperatureDevice extends DeviceBase {
    readonly kind: 'temperature';
}

/** A device of the house: one data point reports it. */
export type HouseDevice = LightDevice | WindowDevice | SmokeDevice | LockDevice | TemperatureDevice;

/** A device of the list: of the house or of the garden. */
export type ListedDevice = HouseDevice | GardenDevice;

/**
 * Whether a device is one of the garden: it has no data point that speaks for all of it.
 *
 * @param device - The device.
 * @returns Whether it is.
 */
export const isGardenDevice = (device: ListedDevice): device is GardenDevice =>
    (GARDEN_KINDS as readonly string[]).includes(device.kind);

/**
 * The data points of a device: the one that reports it, and for a lock the one that takes its commands; those of a
 * garden device.
 *
 * @param device - The device.
 * @returns Their ids; none for a device without a data point.
 */
export const pointsOf = (device: ListedDevice): readonly string[] =>
    isGardenDevice(device)
        ? gardenPointsOf(device)
        : [device.oid, device.kind === 'lock' && device.command ? device.command.oid : ''].filter(Boolean);

/**
 * The data points of devices that nothing said of the house goes by: what the garden has beyond its valves, such as the
 * moisture of a Beet, a mower or a Regentonne. Who waits for the house does not wait for them.
 *
 * @param devices - The devices.
 * @returns Their ids, each once.
 */
export function asideOf(devices: readonly ListedDevice[]): readonly string[] {
    const judged = new Set(
        devices.flatMap(device => (isGardenDevice(device) ? valvePointsOf(device) : pointsOf(device))),
    );
    return [...new Set(devices.flatMap(pointsOf))].filter(oid => !judged.has(oid));
}

/**
 * The data points that stop the water of devices. When one was told so counts: as long as nobody has confirmed it, the
 * valve has its time to answer from then on (`bedWater`).
 *
 * @param devices - The devices.
 * @returns Their ids.
 */
export const stopPointsOf = (devices: readonly ListedDevice[]): readonly string[] =>
    devices.flatMap(device => (device.kind === 'bed' && device.stop ? [device.stop.oid] : []));

/** A Geräteart of the house. */
export type HouseKind = HouseDevice['kind'];

/** A Geräteart. */
export type DeviceKind = ListedDevice['kind'];

/** The data points around the weather. */
export interface HouseWeather {
    /** The weather with its Wertezuordnung. */
    readonly condition?: { readonly oid: string; readonly mapping?: ValueMapping<WeatherState> };
    /** The data point of the snow depth; its unit is the data point's. */
    readonly snowDepth?: string;
    /** The unit of the snow depth as the user gave it, for a data point that names none. */
    readonly snowDepthUnit?: SnowDepthUnit;
    /** The data point of the temperature outside. */
    readonly outdoorTemperature?: string;
    /** See {@link SNOW_HOURS}. */
    readonly snowHours: number;
}

/** The device list. */
export interface DeviceList {
    readonly version: number;
    readonly building: Building;
    readonly emergencyNumber: string;
    /** Whether a widget may unlock the front door (always after asking). */
    readonly unlockAllowed: boolean;
    readonly rooms: readonly HouseRoom[];
    readonly devices: readonly ListedDevice[];
    readonly weather: HouseWeather;
    /** Whether the water of the garden is turned off for the winter; only the user says so. */
    readonly winterBreak?: true;
    /**
     * Whether the pictures of the house are to stay drawn (ADR-0148). Only that is stored: a version that does not know
     * it reads the list whole and leaves it out when storing, so the pictures are rendered again.
     */
    readonly renderedPictures?: false;
}

/** What the stored value reads as. */
export type DeviceListReading =
    /** No value: nobody has set the house up. */
    | { readonly kind: 'missing' }
    /** A value that is no device list. */
    | { readonly kind: 'unreadable' }
    | {
          readonly kind: 'list';
          readonly list: DeviceList;
          /** Whether a later version wrote it: shown as far as it is known, never written over. */
          readonly newer: boolean;
          /** How many entries were unusable and left out. */
          readonly dropped: number;
      };

/** Reads a room; `undefined` without an id. */
function readRoom(stored: unknown): HouseRoom | undefined {
    if (!isRecord(stored) || !textOf(stored.id)) {
        return undefined;
    }
    const places = isRecord(stored.places) ? stored.places : {};
    return {
        id: textOf(stored.id),
        name: textOf(stored.name),
        ...given('source', textOf(stored.source)),
        places: Object.assign({}, ...BUILDINGS.map(building => given(building, textOf(places[building])))),
    };
}

/** What is stored of a data point of a lock: its Wertezuordnung, and the word of the user on it. */
const readLockPoint = ({ mapping, checked }: Record<string, unknown>): Pick<LockCommand, 'mapping' | 'checked'> => ({
    ...given('mapping', readValueMapping(mapping, shapeOf(DEVICE_STATES.lock))),
    ...(checked === true ? { checked: true as const } : {}),
});

/** Reads the command point of a lock; `undefined` without a data point. */
function readLockCommand(stored: unknown): LockCommand | undefined {
    const oid = isRecord(stored) ? oidOf(stored.oid) : '';
    return oid ? { oid, ...readLockPoint(stored as Record<string, unknown>) } : undefined;
}

/** Reads a device; `undefined` without an id or of an unknown Geräteart. */
function readDevice(stored: unknown): ListedDevice | undefined {
    if (!isRecord(stored) || !textOf(stored.id)) {
        return undefined;
    }
    const { kind, mapping } = stored;
    const entry = { id: textOf(stored.id), room: textOf(stored.room), name: textOf(stored.name) };
    const gardenKind = GARDEN_KINDS.find(one => one === kind);
    if (gardenKind) {
        return readGardenDevice(gardenKind, entry, stored);
    }
    const base = { ...entry, oid: oidOf(stored.oid) };
    switch (kind) {
        case 'light':
            return {
                ...base,
                kind,
                ...given(
                    'mapping',
                    isRecord(mapping) && mapping.dimmer === true
                        ? ({ dimmer: true } as const)
                        : readValueMapping(mapping, shapeOf(DEVICE_STATES.light)),
                ),
                ...(stored.staysOn === true ? { staysOn: true as const } : {}),
            };
        case 'window':
            return { ...base, kind, ...given('mapping', readValueMapping(mapping, shapeOf(DEVICE_STATES.window))) };
        case 'smoke':
            return { ...base, kind, ...given('mapping', readValueMapping(mapping, shapeOf(DEVICE_STATES.smoke))) };
        case 'lock':
            return { ...base, kind, ...readLockPoint(stored), ...given('command', readLockCommand(stored.command)) };
        case 'temperature':
            return { ...base, kind };
        default:
            return undefined;
    }
}

/**
 * Reads the entries of a stored list: the unusable ones and those that repeat an id are left out.
 *
 * @param stored - What is stored.
 * @param read - Reads one entry.
 * @returns The entries and how many were left out; a value that is no list counts as one.
 */
function readEntries<T extends { readonly id: string }>(
    stored: unknown,
    read: (entry: unknown) => T | undefined,
): { readonly entries: readonly T[]; readonly dropped: number } {
    if (stored === undefined || stored === null) {
        return { entries: [], dropped: 0 };
    }
    if (!Array.isArray(stored)) {
        return { entries: [], dropped: 1 };
    }
    const byId = new Map<string, T>();
    for (const entry of stored.map(read)) {
        if (entry && !byId.has(entry.id)) {
            byId.set(entry.id, entry);
        }
    }
    return { entries: [...byId.values()], dropped: stored.length - byId.size };
}

/** Reads the data points around the weather. */
function readWeather(stored: unknown): HouseWeather {
    const weather = isRecord(stored) ? stored : {};
    const condition = isRecord(weather.condition) ? weather.condition : {};
    const { snowHours } = weather;
    const oid = oidOf(condition.oid);
    return {
        ...(oid
            ? {
                  condition: {
                      oid,
                      ...given('mapping', readValueMapping(condition.mapping, shapeOf(WEATHER_STATES))),
                  },
              }
            : {}),
        ...given('snowDepth', oidOf(weather.snowDepth)),
        ...given(
            'snowDepthUnit',
            SNOW_DEPTH_UNITS.find(unit => unit === weather.snowDepthUnit),
        ),
        ...given('outdoorTemperature', oidOf(weather.outdoorTemperature)),
        snowHours:
            typeof snowHours === 'number' && snowHours >= SNOW_HOURS.min && snowHours <= SNOW_HOURS.max
                ? snowHours
                : SNOW_HOURS.standard,
    };
}

/**
 * Reads the stored device list.
 *
 * @param stored - The value of the data point.
 * @returns The list as far as it is usable, or why there is none.
 */
export function readDeviceList(stored: unknown): DeviceListReading {
    if (stored === undefined || stored === null || stored === '') {
        return { kind: 'missing' };
    }
    const parsed = readUsableJson(OBJECT_BLOB, stored);
    if (!parsed) {
        return { kind: 'unreadable' };
    }
    const version = typeof parsed.version === 'number' ? parsed.version : DEVICE_LIST_VERSION;
    const { emergencyNumber } = parsed;
    const rooms = readEntries(parsed.rooms, readRoom);
    const devices = readEntries(parsed.devices, readDevice);
    return {
        kind: 'list',
        list: {
            version,
            building: BUILDINGS.find(building => building === parsed.building) ?? BUILDINGS[0],
            emergencyNumber:
                textOf(typeof emergencyNumber === 'number' ? String(emergencyNumber) : emergencyNumber) ||
                STANDARD_EMERGENCY_NUMBER,
            unlockAllowed: parsed.unlockAllowed === true,
            rooms: rooms.entries,
            devices: devices.entries,
            weather: readWeather(parsed.weather),
            ...(parsed.winterBreak === true ? { winterBreak: true as const } : {}),
            ...(parsed.renderedPictures === false ? { renderedPictures: false as const } : {}),
        },
        newer: version > DEVICE_LIST_VERSION,
        dropped: rooms.dropped + devices.dropped,
    };
}
