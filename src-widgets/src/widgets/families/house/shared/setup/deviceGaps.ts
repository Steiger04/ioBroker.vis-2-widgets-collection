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
import { pointsOf, type ListedDevice } from '../deviceList';
import { PERCENT } from '../deviceReports';
import type { BarrelDevice, BedDevice, MowerDevice } from '../gardenDevices';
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
    /** It is still to be said what a command writes, or how a time is reported. */
    | 'house_setup_gap_details'
    /** Nobody has confirmed that its water ends by itself. */
    | 'house_setup_gap_unsafe';

/** Whether a data point is bound of whose values nobody has said what they mean. */
const isUnread = (point: { readonly mapping?: object } | undefined): boolean =>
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

function gapOfBed({ moisture, valve, queue, start, stop, remaining }: BedDevice): DeviceGap | undefined {
    // Without a Wertezuordnung the moisture is a number.
    if ((moisture?.mapping && isUnread(moisture)) || isUnread(valve) || isUnread(queue)) {
        return 'house_setup_unassigned';
    }
    if ((start && isStartOpen(start)) || (stop && lacksValue(stop)) || (remaining && lacksForm(remaining))) {
        return 'house_setup_gap_details';
    }
    return start && !start.ends ? 'house_setup_gap_unsafe' : undefined;
}

function gapOfMower({ state, error, go, dock }: MowerDevice): DeviceGap | undefined {
    if (isUnread(state) || isUnread(error)) {
        return 'house_setup_unassigned';
    }
    const isOpen = (go && lacksValue(go)) || (go?.duration && lacksUnit(go.duration)) || (dock && lacksValue(dock));
    return isOpen ? 'house_setup_gap_details' : undefined;
}

/**
 * What is to be seen to first of a device.
 *
 * @param device - The device.
 * @param unit - The unit of the data point of its level, for a Regentonne; `undefined` while nobody knows it.
 * @returns The gap; `undefined` where there is none.
 */
export function gapOf(device: ListedDevice, unit?: string): DeviceGap | undefined {
    if (!pointsOf(device).length) {
        return 'house_setup_no_data_point';
    }
    switch (device.kind) {
        case 'bed':
            return gapOfBed(device);
        case 'mower':
            return gapOfMower(device);
        case 'barrel':
            return device.level && lacksRange(device.level, unit) ? 'house_setup_gap_level' : undefined;
        case 'temperature':
            return undefined;
        default:
            return isUnread(device) ? 'house_setup_unassigned' : undefined;
    }
}
