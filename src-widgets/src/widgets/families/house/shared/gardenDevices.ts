/**
 * The garden devices of the device list (ADR-0147): Beet, mower and Regentonne, their stored form and reading it.
 *
 * @module widgets/families/house/shared/gardenDevices
 * @remarks
 * Unlike a lamp or a window, a garden device has several data points, each of them optional and none the one that
 * speaks for all: a Beet may have nothing but its moisture, another nothing but its valve. So there is no `oid` of the
 * device; every part names its own, and {@link gardenPointsOf} names them all.
 *
 * Guard rail „no water without a safe end“: the widgets run in a browser and can not close a valve once the tablet is
 * off. Whether the end of a start is safe is stored with it (`ends`) and never concluded from a duration being there,
 * which a device may ignore. A start of which a part can not be used is none at all: a valve told to open, without the
 * duration that was meant, would stay open.
 *
 * Stored in user installations from the first release on: keys and values stay. Pure.
 */
import { isRecord } from '@/core/util/usableJson';
import {
    readValueMapping,
    UNITS,
    type DeviceValue,
    type MappingUnit,
    type ValueMapping,
} from '@/widgets/families/shared/valueMapping';
import { given, oidOf, shapeOf } from './storedParts';

/** The Gerätearten of the garden, in panel order. */
export const GARDEN_KINDS = ['bed', 'mower', 'barrel'] as const;

/** The neutral states of the data points of a garden device that read through a Wertezuordnung, in panel order. */
export const GARDEN_STATES = {
    moisture: ['dry', 'moist'],
    valve: ['open', 'closed'],
    /** Its valve is closed and opens as soon as the adapter has come to it. Every other value says nothing. */
    queue: ['waiting'],
    /** `ready`: it idles and does not say where. `docked`: in the station, charging or not. */
    mower: ['mowing', 'returning', 'docked', 'ready', 'paused', 'stuck', 'off'],
} as const;

/** A neutral state of one of them. */
export type GardenStateOf<Part extends keyof typeof GARDEN_STATES> = (typeof GARDEN_STATES)[Part][number];

/** What a mower does. */
export type MowerState = GardenStateOf<'mower'>;

/** How long a Beet is watered, and from when on that is too long (min): range and default. */
export const WATERING_MINUTES = { min: 1, max: 240, standard: 15 } as const;
export const TOO_LONG_MINUTES = { min: 1, max: 1440, standard: 60 } as const;

/** How long a mower mows that has to be told (min): what the window offers, and the default. */
export const MOWING_MINUTES = { min: 1, max: 720, standard: 60 } as const;

/** What every garden device has. */
interface GardenDeviceBase {
    readonly id: string;
    /** The id of its room; a room the list does not have leaves the device without one. */
    readonly room: string;
    readonly name: string;
}

/** A data point with the Wertezuordnung of what it reports. */
export interface MappedPoint<State extends string> {
    readonly oid: string;
    readonly mapping?: ValueMapping<State>;
}

/**
 * The moisture of the soil: a number, or with a {@link mapping} only whether it is dry — with an empty one, too: which
 * value means what is still to be said then, and no number is read from it.
 */
export interface BedMoisture extends MappedPoint<GardenStateOf<'moisture'>> {
    /** Below which number the soil is dry; left out, the default for percent (`gardenSituation`). */
    readonly dryBelow?: number;
}

/** A data point with the value that is written to it. */
export interface ValueCommand {
    readonly oid: string;
    readonly value: DeviceValue;
}

/** How a duration is written. */
export interface WrittenDuration {
    /** Missing only in the working copy of the window, as long as nobody has said it: nothing is written then. */
    readonly unit?: MappingUnit;
    /** Whether the number is written as such or as text. */
    readonly written: (typeof WRITTEN)[number];
    /** The longest the device takes, and the steps it counts in (both in {@link unit}). */
    readonly max?: number;
    readonly step?: number;
}

/** A duration with a data point of its own; it is written before the command it belongs to. */
export interface SeparateDuration extends WrittenDuration {
    readonly oid: string;
}

/**
 * Why a start ends without this browser: the user has confirmed that the device or its adapter closes by itself, or
 * the search has set it up for an adapter that is known to.
 */
export type SafeEnd = (typeof SAFE_ENDS)[number];

/** How the water of a Beet is started. Without {@link SafeEnd} nothing starts it. */
export type WateringStart = { readonly ends?: SafeEnd } & (
    | {
          /** The duration is the command. */
          readonly form: 'duration';
          readonly oid: string;
          readonly duration: WrittenDuration;
      }
    | ({
          /** The duration has a data point of its own. */
          readonly form: 'separate';
          readonly duration: SeparateDuration;
      } & ValueCommand)
    | ({
          /** There is no duration. */
          readonly form: 'open';
      } & ValueCommand)
);

/** How the water of a Beet is stopped. */
export interface WateringStop extends ValueCommand {
    /** Whether the separate duration of the start is set to 0 before, because it would stay. */
    readonly resetsDuration?: true;
    /** Whether it stops every Beet of the device. */
    readonly stopsAll?: true;
}

/** A Beet. */
export interface BedDevice extends GardenDeviceBase {
    readonly kind: 'bed';
    readonly moisture?: BedMoisture;
    /** What the valve reports. */
    readonly valve?: MappedPoint<GardenStateOf<'valve'>>;
    readonly start?: WateringStart;
    readonly stop?: WateringStop;
    /** How long the water still runs. */
    readonly remaining?: {
        readonly oid: string;
        /**
         * In seconds, minutes, or as „mm:ss“ or „h:mm:ss“. Missing only in the working copy of the window, as long as
         * nobody has said it: nothing is read then.
         */
        readonly form?: (typeof REMAINING_FORMS)[number];
    };
    /**
     * What an adapter that waters one after the other reports of that. It never says whether the valve is open: only of
     * a closed one that water is still to come.
     */
    readonly queue?: MappedPoint<GardenStateOf<'queue'>>;
    /** How long it is watered, see {@link WATERING_MINUTES}. */
    readonly minutes: number;
    /** From when on water runs too long, see {@link TOO_LONG_MINUTES}. */
    readonly tooLongAfter: number;
}

/** What sends a mower off. */
export interface MowerStart extends ValueCommand {
    /** How long it is to mow, where that has a data point of its own. */
    readonly duration?: SeparateDuration & { readonly minutes: number };
}

/** A robotic mower. */
export interface MowerDevice extends GardenDeviceBase {
    readonly kind: 'mower';
    readonly state?: MappedPoint<MowerState>;
    /** A second data point onto the same states; it comes first, and a value it does not map leaves {@link state}. */
    readonly error?: MappedPoint<MowerState>;
    /** The data point of its battery (%). */
    readonly battery?: string;
    readonly go?: MowerStart;
    /** What sends it to its station; the data point may be that of {@link go}. */
    readonly dock?: ValueCommand;
}

/** A Regentonne. */
export interface BarrelDevice extends GardenDeviceBase {
    readonly kind: 'barrel';
    /** The level: in percent, or by what is reported when empty and when full; the latter may be the smaller number. */
    readonly level?: { readonly oid: string; readonly empty?: number; readonly full?: number };
}

/** A device of the garden. */
export type GardenDevice = BedDevice | MowerDevice | BarrelDevice;

/** A Geräteart of the garden. */
export type GardenKind = GardenDevice['kind'];

const WRITTEN = ['number', 'text'] as const;
const SAFE_ENDS = ['confirmed', 'adapter'] as const;
const REMAINING_FORMS = ['s', 'min', 'clock'] as const;

type Stored = Record<string, unknown>;

const recordOf = (stored: unknown): Stored => (isRecord(stored) ? stored : {});
const oneOf = <Option extends string>(options: readonly Option[], stored: unknown): Option | undefined =>
    options.find(option => option === stored);
const numberOf = (stored: unknown): number | undefined =>
    typeof stored === 'number' && Number.isFinite(stored) ? stored : undefined;
const positiveOf = (stored: unknown): number | undefined => {
    const number = numberOf(stored);
    return number !== undefined && number > 0 ? number : undefined;
};
const minutesOf = (stored: unknown, { min, max, standard }: { min: number; max: number; standard: number }): number => {
    const minutes = numberOf(stored);
    return minutes !== undefined && minutes >= min && minutes <= max ? minutes : standard;
};

/** Reads a data point with its Wertezuordnung; `undefined` without a data point. */
function readMapped<State extends string>(stored: unknown, states: readonly State[]): MappedPoint<State> | undefined {
    const { oid, mapping } = recordOf(stored);
    return oidOf(oid)
        ? { oid: oidOf(oid), ...given('mapping', readValueMapping(mapping, shapeOf(states))) }
        : undefined;
}

/** Reads the moisture of a Beet. */
function readMoisture(stored: unknown): BedMoisture | undefined {
    const point = readMapped(stored, GARDEN_STATES.moisture);
    const { mapping, dryBelow } = recordOf(stored);
    return (
        point && {
            ...point,
            ...(isRecord(mapping) ? { mapping: point.mapping ?? {} } : {}),
            ...given('dryBelow', numberOf(dryBelow)),
        }
    );
}

/** Reads a data point with the value to write; `undefined` without one of them. */
function readCommand(stored: unknown): ValueCommand | undefined {
    const { oid, value } = recordOf(stored);
    const isValue = typeof value === 'boolean' || numberOf(value) !== undefined || (typeof value === 'string' && value);
    return oidOf(oid) && isValue ? { oid: oidOf(oid), value: value as DeviceValue } : undefined;
}

/** Reads how a duration is written; `undefined` when that is not known. */
function readDuration(stored: unknown): WrittenDuration | undefined {
    const { unit, written, max, step } = recordOf(stored);
    const known = { unit: oneOf(UNITS, unit), written: oneOf(WRITTEN, written) };
    return known.unit && known.written
        ? {
              unit: known.unit,
              written: known.written,
              ...given('max', positiveOf(max)),
              ...given('step', positiveOf(step)),
          }
        : undefined;
}

/** Reads a duration with a data point of its own. */
function readSeparateDuration(stored: unknown): SeparateDuration | undefined {
    const duration = readDuration(stored);
    const oid = oidOf(recordOf(stored).oid);
    return duration && oid ? { oid, ...duration } : undefined;
}

/** Reads the start of a Beet; `undefined` unless every part of it can be used. */
function readStart(stored: unknown): WateringStart | undefined {
    const { form, oid, duration, ends } = recordOf(stored);
    const safe = given('ends', oneOf(SAFE_ENDS, ends));
    const command = readCommand(stored);
    switch (form) {
        case 'duration': {
            const written = readDuration(duration);
            return oidOf(oid) && written ? { form, oid: oidOf(oid), duration: written, ...safe } : undefined;
        }
        case 'separate': {
            const separate = readSeparateDuration(duration);
            return command && separate ? { form, ...command, duration: separate, ...safe } : undefined;
        }
        case 'open':
            return command && { form, ...command, ...safe };
        default:
            return undefined;
    }
}

/** Reads the stop of a Beet. */
function readStop(stored: unknown): WateringStop | undefined {
    const command = readCommand(stored);
    const { resetsDuration, stopsAll } = recordOf(stored);
    return (
        command && {
            ...command,
            ...(resetsDuration === true ? { resetsDuration } : {}),
            ...(stopsAll === true ? { stopsAll } : {}),
        }
    );
}

/** Reads what sends a mower off; `undefined` with a duration that can not be used. */
function readGo(stored: unknown): MowerStart | undefined {
    const command = readCommand(stored);
    const { duration } = recordOf(stored);
    if (!command || duration === undefined) {
        return command;
    }
    const separate = readSeparateDuration(duration);
    const minutes = positiveOf(recordOf(duration).minutes);
    return separate && minutes !== undefined ? { ...command, duration: { ...separate, minutes } } : undefined;
}

/**
 * Reads a garden device.
 *
 * @param kind - Its Geräteart.
 * @param base - What every device has, as it was read.
 * @param stored - What is stored of it.
 * @returns The device, as far as it can be used.
 */
export function readGardenDevice(kind: GardenKind, base: GardenDeviceBase, stored: Stored): GardenDevice {
    switch (kind) {
        case 'bed': {
            const remaining = recordOf(stored.remaining);
            const form = oneOf(REMAINING_FORMS, remaining.form);
            return {
                ...base,
                kind,
                ...given('moisture', readMoisture(stored.moisture)),
                ...given('valve', readMapped(stored.valve, GARDEN_STATES.valve)),
                ...given('start', readStart(stored.start)),
                ...given('stop', readStop(stored.stop)),
                ...(form && oidOf(remaining.oid) ? { remaining: { oid: oidOf(remaining.oid), form } } : {}),
                ...given('queue', readMapped(stored.queue, GARDEN_STATES.queue)),
                minutes: minutesOf(stored.minutes, WATERING_MINUTES),
                tooLongAfter: minutesOf(stored.tooLongAfter, TOO_LONG_MINUTES),
            };
        }
        case 'mower':
            return {
                ...base,
                kind,
                ...given('state', readMapped(stored.state, GARDEN_STATES.mower)),
                ...given('error', readMapped(stored.error, GARDEN_STATES.mower)),
                ...given('battery', oidOf(stored.battery)),
                ...given('go', readGo(stored.go)),
                ...given('dock', readCommand(stored.dock)),
            };
        case 'barrel': {
            const { oid, empty, full } = recordOf(stored.level);
            return {
                ...base,
                kind,
                ...(oidOf(oid)
                    ? {
                          level: {
                              oid: oidOf(oid),
                              ...given('empty', numberOf(empty)),
                              ...given('full', numberOf(full)),
                          },
                      }
                    : {}),
            };
        }
    }
}

/** The data points of a garden device as they are stored, the missing ones and those still to be chosen too. */
function partsOf(device: GardenDevice): readonly (string | undefined)[] {
    switch (device.kind) {
        case 'bed': {
            const { moisture, valve, start, stop, remaining, queue } = device;
            return [
                moisture?.oid,
                valve?.oid,
                start?.oid,
                start?.form === 'separate' ? start.duration.oid : undefined,
                stop?.oid,
                remaining?.oid,
                queue?.oid,
            ];
        }
        case 'mower': {
            const { state, error, battery, go, dock } = device;
            return [state?.oid, error?.oid, battery, go?.oid, go?.duration?.oid, dock?.oid];
        }
        case 'barrel':
            return [device.level?.oid];
    }
}

/**
 * The data points of a garden device.
 *
 * @param device - The device.
 * @returns Their ids, each once; none while it has none.
 */
export const gardenPointsOf = (device: GardenDevice): readonly string[] => [
    ...new Set(partsOf(device).filter((oid): oid is string => !!oid)),
];

/**
 * The data points that say whether the water of a garden device runs, and those that stopping it takes.
 *
 * @param device - The device.
 * @returns Their ids; none of a device without a valve.
 */
export function valvePointsOf(device: GardenDevice): readonly string[] {
    if (device.kind !== 'bed') {
        return [];
    }
    const { valve, queue, start, stop } = device;
    const standing = stop?.resetsDuration && start?.form === 'separate' ? start.duration.oid : undefined;
    return [valve?.oid, queue?.oid, stop?.oid, standing].filter((oid): oid is string => !!oid);
}
