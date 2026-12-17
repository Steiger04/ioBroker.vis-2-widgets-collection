/**
 * What a device still lacks before the widgets can show and operate it as it is meant (ADR-0147): one answer for its
 * row in „Haus einrichten“ and for the find it was before.
 *
 * @module widgets/families/house/shared/setup/deviceGaps
 * @remarks
 * Only what the device itself says, and the first gap alone: what makes it show something wrong or nothing comes before
 * what only keeps a command from being given. Why a complete command is not given after all hangs on its data points
 * (`gardenCommands`) and is said at its field. Pure.
 */
import { isEmptyMapping } from '@/widgets/families/shared/valueMapping';
import { rangeOf } from '../barrelSituation';
import { pointsOf, type ListedDevice, type LockDevice } from '../deviceList';
import { PERCENT } from '../deviceReports';
import type { BarrelDevice, BedDevice, MowerDevice } from '../gardenDevices';
import { dryBelowOf } from '../gardenSituation';
import { lacksUnit, lacksValue } from './commandDraft';
import { isStartOpen, lacksForm } from './gardenDraft';

/** A gap, by the key of its words. */
export type DeviceGap =
    /** No data point is chosen. */
    | 'house_setup_no_data_point'
    /** It is still to be said which values mean what. */
    | 'house_setup_unassigned'
    /** It is still to be said what a Regentonne reports when it is empty and when it is full. */
    | 'house_setup_gap_level'
    /** It is still to be said what a command writes, how a time is reported, or below which value a soil is dry. */
    | 'house_setup_gap_details'
    /** Nobody has confirmed that its water ends by itself. */
    | 'house_setup_gap_unsafe';

/** Whether a data point is bound of whose values nobody has said what they mean. */
const isUnassigned = (point: { readonly mapping?: object } | undefined): boolean =>
    !!point && (!point.mapping || isEmptyMapping(point.mapping));

/**
 * Whether it takes the values of empty and full to read a level: one that is begun counts only as a whole, and without
 * any only a percentage is a level.
 *
 * @param level - How the level is read.
 * @param unit - The unit of its data point; `undefined` while nobody knows it.
 * @returns Whether they are still to be said.
 */
export const lacksRange = (level: NonNullable<BarrelDevice['level']>, unit: string | undefined): boolean =>
    !rangeOf(level) &&
    (level.empty !== undefined || level.full !== undefined || (unit !== undefined && unit !== PERCENT));

/**
 * Whether nobody has said below which value the soil is dry: only a percentage has a limit of its own.
 *
 * @param bed - The Beet, with a moisture.
 * @param unit - The unit of its data point; `undefined` while nobody knows it.
 * @returns Whether it is still to be said.
 */
export const lacksDryBelow = (bed: Pick<BedDevice, 'moisture'>, unit: string | undefined): boolean =>
    !!bed.moisture && !bed.moisture.mapping && unit !== undefined && dryBelowOf(bed, unit) === undefined;

const gapOfLock = (lock: LockDevice): DeviceGap | undefined => {
    if (isUnassigned(lock)) {
        return 'house_setup_unassigned';
    }
    return isUnassigned(lock.command) ? 'house_setup_gap_details' : undefined;
};

function gapOfBed(bed: BedDevice, unit: string | undefined): DeviceGap | undefined {
    const { moisture, valve, queue, start, stop, remaining } = bed;
    // Without a Wertezuordnung the moisture is a number.
    if ((moisture?.mapping && isUnassigned(moisture)) || isUnassigned(valve) || isUnassigned(queue)) {
        return 'house_setup_unassigned';
    }
    const isOpen =
        lacksDryBelow(bed, unit) ||
        (start && isStartOpen(start)) ||
        (stop && lacksValue(stop)) ||
        (remaining && lacksForm(remaining));
    if (isOpen) {
        return 'house_setup_gap_details';
    }
    return start && !start.ends ? 'house_setup_gap_unsafe' : undefined;
}

function gapOfMower({ state, error, go, dock }: MowerDevice): DeviceGap | undefined {
    if (isUnassigned(state) || isUnassigned(error)) {
        return 'house_setup_unassigned';
    }
    const isOpen = (go && lacksValue(go)) || (go?.duration && lacksUnit(go.duration)) || (dock && lacksValue(dock));
    return isOpen ? 'house_setup_gap_details' : undefined;
}

/**
 * The data point of a device whose number is read by its unit: the level of a Regentonne and the moisture of a Beet.
 * Only of these it hangs on the object whether something is missing.
 *
 * @param device - The device.
 * @returns The id; `undefined` where there is none.
 */
export function numberOf(device: ListedDevice): string | undefined {
    if (device.kind === 'barrel') {
        return device.level?.oid;
    }
    return device.kind === 'bed' && !device.moisture?.mapping ? device.moisture?.oid : undefined;
}

/**
 * What is to be seen to first of a device.
 *
 * @param device - The device.
 * @param unit - The unit of its {@link numberOf}; `undefined` while nobody knows it.
 * @returns The gap; `undefined` where there is none.
 */
export function gapOf(device: ListedDevice, unit?: string): DeviceGap | undefined {
    if (!pointsOf(device).length) {
        return 'house_setup_no_data_point';
    }
    switch (device.kind) {
        case 'bed':
            return gapOfBed(device, unit);
        case 'mower':
            return gapOfMower(device);
        case 'barrel':
            return device.level && lacksRange(device.level, unit) ? 'house_setup_gap_level' : undefined;
        case 'lock':
            return gapOfLock(device);
        case 'temperature':
            return undefined;
        default:
            return isUnassigned(device) ? 'house_setup_unassigned' : undefined;
    }
}
