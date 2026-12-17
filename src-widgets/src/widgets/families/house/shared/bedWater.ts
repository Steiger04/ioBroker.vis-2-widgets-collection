/**
 * What is known of the water of a Beet (ADR-0147).
 *
 * @module widgets/families/house/shared/bedWater
 * @remarks
 * Guard rail „water is never glossed over“: it is off only when the valve itself has reported that it is closed. What was
 * written to it is a command (`deviceWord`). How long the water still runs is what the device says,
 * and only while the valve is open; nothing is counted down here.
 *
 * An adapter that waters one Beet after the other has some in its queue ({@link WaitingWater}): the valve is closed, and
 * water is still to come. That is neither „off“ nor a valve that does not answer.
 *
 * Whoever opened it — this widget, another one, a schedule or a hand at the tap —, it reads the same. So does a stop that
 * has not been carried out yet ({@link OpenWater.told}): every widget sees it, also after the page was loaded anew.
 *
 * Pure.
 */
import optionalNumber from '@/core/util/optionalNumber';
import { neutralOfDeviceValue } from '@/widgets/families/shared/valueMapping';
import type { DeviceReports } from './deviceReports';
import { toldAt, wordOf, type DeviceWord } from './deviceWord';
import { GARDEN_STATES, type BedDevice } from './gardenDevices';

/** When a valve reported. */
interface Reported {
    /** Since when it is so (ms). */
    readonly since?: number;
    /** When it said so last (ms). */
    readonly at?: number;
}

/** Water that runs. */
export interface OpenWater extends Reported {
    readonly kind: 'open';
    /** How long it still runs, as the device says (s). */
    readonly remaining?: number;
    /** When it was told to stop (ms), as long as that was neither confirmed nor done. */
    readonly told?: number;
}

/** Water that is still to come: the valve is closed, and its adapter has the Beet in the queue. */
export interface WaitingWater extends Reported {
    readonly kind: 'waiting';
}

/** What is known of the water of a Beet. */
export type Water =
    | OpenWater
    | WaitingWater
    | ({ readonly kind: 'closed' } & Reported)
    /** Nobody knows: the valve reports nothing readable, or nothing reports it; `value` is what it says instead. */
    | { readonly kind: 'unreadable'; readonly value?: ioBroker.StateValue }
    /** The valve has not answered yet. */
    | { readonly kind: 'pending' }
    /** The Beet has no water. */
    | { readonly kind: 'none' };

/** A time as a clock shows it: „mm:ss“ or „h:mm:ss“. */
const CLOCK = /^(?:(\d+):)?(\d+):(\d{1,2})$/;

/** How long the water still runs (s); `undefined` where the device does not say. */
function remainingOf(bed: BedDevice, reports: DeviceReports): number | undefined {
    const { remaining } = bed;
    const word = remaining && wordOf(bed, remaining.oid, reports);
    if (!remaining?.form || word?.kind !== 'reported') {
        return undefined;
    }
    let seconds: number | undefined;
    if (remaining.form === 'clock') {
        const [, hours = 0, minutes, rest] = CLOCK.exec(String(word.value).trim()) ?? [];
        seconds = (Number(hours) * 60 + Number(minutes)) * 60 + Number(rest);
    } else {
        seconds = (optionalNumber(word.value) ?? 0) * (remaining.form === 'min' ? 60 : 1);
    }
    return seconds > 0 ? seconds : undefined;
}

/** When the open valve was told to close, as long as nobody has confirmed the command (ms). */
function toldToStop({ stop }: BedDevice, openSince: number | undefined, reports: DeviceReports): number | undefined {
    const state = stop && reports[stop.oid]?.state;
    return state && !state.ack && String(state.val) === String(stop.value) && state.ts > (openSince ?? Infinity)
        ? state.ts
        : undefined;
}

/** When a point of time was the last one; `undefined` without any. */
const latest = (...moments: readonly (number | undefined)[]): number | undefined => {
    const known = moments.filter(moment => moment !== undefined);
    return known.length ? Math.max(...known) : undefined;
};

/** When a device has said its word last (ms). */
const saidAt = (word: DeviceWord): number | undefined => (word.kind === 'pending' ? undefined : word.said?.ts);

/**
 * The water of a Beet whose valve is closed: off, or still to come.
 *
 * @param bed - The Beet.
 * @param valve - What its valve has reported.
 * @param reports - What the data points have answered.
 * @returns What is known of it.
 */
function closedWater(bed: BedDevice, valve: Reported, reports: DeviceReports): Water {
    const { queue } = bed;
    if (!queue) {
        return { kind: 'closed', ...valve };
    }
    const word = wordOf(bed, queue.oid, reports);
    if (word.kind === 'pending') {
        return word;
    }
    const waits = word.kind === 'reported' && !!neutralOfDeviceValue(queue.mapping, GARDEN_STATES.queue, word.value);
    // An adapter that was told to stop may leave the Beet in its queue and only confirm that it was told.
    const told = waits ? toldAt(bed).map(oid => saidAt(wordOf(bed, oid, reports))) : [];
    const at = latest(valve.at, saidAt(word), ...told);
    const since = waits ? word.since : valve.since;
    return {
        kind: waits ? 'waiting' : 'closed',
        ...(since === undefined ? {} : { since }),
        ...(at === undefined ? {} : { at }),
    };
}

/**
 * Reads the water of a Beet.
 *
 * @param bed - The Beet.
 * @param reports - What the data points have answered.
 * @returns What is known of it.
 */
export function waterOf(bed: BedDevice, reports: DeviceReports): Water {
    const { valve, start, stop } = bed;
    if (!valve) {
        return { kind: start || stop ? 'unreadable' : 'none' };
    }
    const word = wordOf(bed, valve.oid, reports);
    if (word.kind !== 'reported') {
        return { kind: word.kind === 'pending' ? 'pending' : 'unreadable' };
    }
    const kind = neutralOfDeviceValue(valve.mapping, GARDEN_STATES.valve, word.value);
    if (!kind) {
        return { kind: 'unreadable', value: word.value };
    }
    const { since, said } = word;
    const reported = {
        ...(since === undefined ? {} : { since }),
        ...(said.ts === undefined ? {} : { at: said.ts }),
    };
    if (kind === 'closed') {
        return closedWater(bed, reported, reports);
    }
    const remaining = remainingOf(bed, reports);
    const told = toldToStop(bed, since, reports);
    return {
        kind,
        ...reported,
        ...(remaining === undefined ? {} : { remaining }),
        ...(told === undefined ? {} : { told }),
    };
}
