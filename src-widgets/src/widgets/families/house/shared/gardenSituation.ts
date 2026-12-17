/**
 * The Lage of the garden (ADR-0147): what the garden devices of the list really report — the one place it is worked
 * out, a part of the Lage des Hauses (`houseSituation`).
 *
 * @module widgets/families/house/shared/gardenSituation
 * @remarks
 * Guard rail „no false reassurance“: what is not known is no good state. The soil of a Beet is told apart where a widget
 * has to say something else: a number, only dry or not, not readable, not answered yet, not measured at all, and a Beet
 * without any data point. A number is judged only by what fits it: the default threshold is one of percent, and a raw
 * value of a sensor stays a number nobody judges until the user says below which it is dry. It is dry until its sensor
 * says otherwise: water that runs is no moist soil. The water itself is read in `bedWater`, what a Beet can be told in
 * `gardenCommands`.
 *
 * Pure.
 */
import optionalNumber from '@/core/util/optionalNumber';
import { neutralOfDeviceValue } from '@/widgets/families/shared/valueMapping';
import { barrelSituation, type BarrelSituation } from './barrelSituation';
import { waterOf, type Water } from './bedWater';
import { isGardenDevice, type HouseRoom, type ListedDevice } from './deviceList';
import { PERCENT, readState, type DeviceReports } from './deviceReports';
import { startOf, stopOf, type Commanding } from './gardenCommands';
import { GARDEN_STATES, gardenPointsOf, type BedDevice } from './gardenDevices';
import { isAtWork, isAwaited, isInDoubt, isStuck, mowerSituation, type MowerSituation } from './mowerSituation';
import { NOTHING_LATE, valvesOf, type ValvesSituation } from './valves';
import { NOTHING_TOLD } from './waterStatus';

/** Below which moisture a Beet is dry while the user has said nothing else (%). */
export const DRY_BELOW_PERCENT = 20;

/**
 * Up to which moisture a sensor that is off says that the soil is wet (%): in soil that is soaked many report a little
 * more than there can be. Beyond it is no moisture, for one the 255 of a sensor that has measured nothing.
 */
const WETTEST_PERCENT = 150;

/** What is known of the soil of a Beet. */
export type Soil =
    | {
          readonly kind: 'number';
          readonly value: number;
          /** The unit of {@link value}; empty without one. */
          readonly unit: string;
          /** Whether it is dry; missing where there is no threshold to go by. */
          readonly dry?: boolean;
          readonly since?: number;
      }
    /** The data point only says whether it is dry. */
    | { readonly kind: 'rated'; readonly dry: boolean; readonly since?: number }
    /** It reports nothing readable; `value` is what it says instead, where nobody has assigned it. */
    | { readonly kind: 'unreadable'; readonly value?: ioBroker.StateValue }
    /** It has not answered yet. */
    | { readonly kind: 'pending' }
    /** The Beet has data points, but none for its moisture. */
    | { readonly kind: 'unmeasured' }
    /** The Beet has no data point at all. */
    | { readonly kind: 'unbound' };

/** A Beet in the Lage of the garden. */
export interface BedSituation {
    readonly device: BedDevice;
    /** Its room; `undefined` when the list does not have it. */
    readonly room: HouseRoom | undefined;
    readonly soil: Soil;
    readonly water: Water;
    /** What waters it, or why nothing does; missing where no start is bound. */
    readonly start?: Commanding;
    /** What stops the water, or why nothing does; missing where no stop is bound. */
    readonly stop?: Commanding;
}

/**
 * What keeps the Beete from being watered: the user has turned the water off for the winter, or it rains. It keeps
 * nobody from stopping water, and says nothing of what a schedule of the device does.
 */
export type WateringBar = 'winter' | 'rain';

/** The Lage of the garden. */
export interface GardenSituation {
    /** How many garden devices the list has, those that are not shown yet too. */
    readonly total: number;
    /** The Beete, in the order of the list. */
    readonly beds: readonly BedSituation[];
    /** The mowers, in the order of the list. */
    readonly mowers: readonly MowerSituation[];
    /** The valves nobody may overlook: what does not answer, runs too long or can not be read. */
    readonly valves: ValvesSituation;
    /** The Regentonnen, in the order of the list. */
    readonly barrels: readonly BarrelSituation[];
    /** What keeps the Beete from being watered; missing where nothing does. */
    readonly bar?: WateringBar;
    /** Whether the answers of all its devices are of now; those of the valves alone are so sooner, with the house. */
    readonly current: boolean;
    /** Whether a data point that is shown has not answered yet. */
    readonly loading: boolean;
    /**
     * Whether all is well, as every Beet that is measured and every mower has said: at least one Beet is moist enough or
     * one mower does its work, none is stuck, and no soil, no valve, no mower and no level of a Regentonne is in doubt.
     * Water may run.
     */
    readonly good: boolean;
}

/**
 * Whether the soil of a Beet is known to be dry.
 *
 * @param bed - The Beet.
 * @param bed.soil - Its soil.
 * @returns Whether it is.
 */
export const isDry = ({ soil }: Pick<BedSituation, 'soil'>): boolean => 'dry' in soil && soil.dry === true;

/**
 * Whether the soil of a Beet is known to be moist enough.
 *
 * @param bed - The Beet.
 * @param bed.soil - Its soil.
 * @returns Whether it is.
 */
export const isMoist = ({ soil }: Pick<BedSituation, 'soil'>): boolean => 'dry' in soil && soil.dry === false;

/**
 * Below which number the soil of a Beet is dry.
 *
 * @param bed - The Beet.
 * @param bed.moisture - Its moisture.
 * @param unit - The unit of the number.
 * @returns The threshold; `undefined` where there is none to go by.
 */
export const dryBelowOf = ({ moisture }: Pick<BedDevice, 'moisture'>, unit: string): number | undefined =>
    moisture?.dryBelow ?? (unit === PERCENT ? DRY_BELOW_PERCENT : undefined);

/** What is known of the soil of a Beet. */
function soilOf(bed: BedDevice, reports: DeviceReports): Soil {
    const { moisture } = bed;
    if (!moisture) {
        return { kind: gardenPointsOf(bed).length ? 'unmeasured' : 'unbound' };
    }
    const report = reports[moisture.oid];
    if (!report) {
        return { kind: 'pending' };
    }
    const point = readState(moisture.oid, report.state);
    if (!report.exists || point.kind !== 'reported') {
        return { kind: 'unreadable' };
    }
    const since = point.lc === undefined ? {} : { since: point.lc };
    if (moisture.mapping) {
        const rated = neutralOfDeviceValue(moisture.mapping, GARDEN_STATES.moisture, point.value);
        return rated ? { kind: 'rated', dry: rated === 'dry', ...since } : { kind: 'unreadable', value: point.value };
    }
    const value = optionalNumber(point.value);
    const unit = report.unit?.trim() ?? '';
    const isPercent = unit === PERCENT;
    if (value === undefined || (isPercent && (value < 0 || value > WETTEST_PERCENT))) {
        return { kind: 'unreadable' };
    }
    const below = dryBelowOf(bed, unit);
    const shown = isPercent ? Math.min(value, 100) : value;
    return { kind: 'number', value: shown, unit, ...(below === undefined ? {} : { dry: value < below }), ...since };
}

/** Works out one Beet. */
function situationOfBed(
    device: BedDevice,
    room: HouseRoom | undefined,
    reports: DeviceReports,
    devices: readonly ListedDevice[],
): BedSituation {
    const start = startOf(device, reports, devices);
    const stop = stopOf(device, reports, devices);
    return {
        device,
        room,
        soil: soilOf(device, reports),
        water: waterOf(device, reports),
        ...(start ? { start } : {}),
        ...(stop ? { stop } : {}),
    };
}

/**
 * Works out the Lage of the garden.
 *
 * @param devices - The devices of the list.
 * @param rooms - The rooms of the list by their id.
 * @param reports - What the data points have answered so far.
 * @param known - What is known of the list and its answers.
 * @param known.current - Whether the answers are of now.
 * @param known.incomplete - Whether the list is known only in part.
 * @param known.winterBreak - Whether the user has turned the water off for the winter.
 * @returns The Lage, before anything is known of the rain ({@link inRain}).
 */
export function gardenSituation(
    devices: readonly ListedDevice[],
    rooms: ReadonlyMap<string, HouseRoom>,
    reports: DeviceReports,
    {
        current,
        incomplete,
        winterBreak,
    }: { readonly current: boolean; readonly incomplete: boolean; readonly winterBreak?: boolean },
): GardenSituation {
    const beds = devices
        .filter(device => device.kind === 'bed')
        .map(device => situationOfBed(device, rooms.get(device.room), reports, devices));
    const mowers = devices
        .filter(device => device.kind === 'mower')
        .map(device => mowerSituation(device, rooms.get(device.room), reports, devices));
    const barrels = devices
        .filter(device => device.kind === 'barrel')
        .map(device => barrelSituation(device, rooms.get(device.room), reports));
    return {
        total: devices.filter(isGardenDevice).length,
        beds,
        mowers,
        current,
        valves: valvesOf(beds, NOTHING_TOLD, NOTHING_LATE),
        barrels,
        ...(winterBreak ? { bar: 'winter' } : {}),
        loading:
            beds.some(({ soil, water }) => soil.kind === 'pending' || water.kind === 'pending') ||
            mowers.some(isAwaited) ||
            barrels.some(({ level }) => level.kind === 'pending'),
        good:
            current &&
            !incomplete &&
            (beds.some(isMoist) || mowers.some(isAtWork)) &&
            beds.every(bed => isMoist(bed) || bed.soil.kind === 'unmeasured') &&
            beds.every(({ water }) => water.kind !== 'unreadable' && water.kind !== 'pending') &&
            !mowers.some(mower => isStuck(mower) || isInDoubt(mower)) &&
            barrels.every(({ level }) => level.kind === 'percent'),
    };
}

/**
 * The Lage of a garden with the rain, which is followed apart from its devices (`useRain`).
 *
 * @param garden - The Lage.
 * @param rains - Whether it rains.
 * @returns The Lage; the winter break goes before the rain.
 */
export const inRain = (garden: GardenSituation, rains: boolean): GardenSituation =>
    rains && !garden.bar ? { ...garden, bar: 'rain' } : garden;

/** How urgent a Beet is: the lower, the sooner it is shown. */
const urgencyOf = (bed: BedSituation): number =>
    isDry(bed) ? 0 : isMoist(bed) || bed.soil.kind === 'unmeasured' ? 2 : 1;

/**
 * The Beete with the urgent ones first: dry, then those nobody knows about, then the others.
 *
 * @param beds - The Beete.
 * @returns They, each group in the order it came in.
 */
export const urgentFirst = (beds: readonly BedSituation[]): readonly BedSituation[] =>
    [...beds].sort((one, other) => urgencyOf(one) - urgencyOf(other));
