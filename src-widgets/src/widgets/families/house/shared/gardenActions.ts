/**
 * What the family can have the garden do (ADR-0147): for each thing the command that does it now, and the report that
 * says it was done.
 *
 * @module widgets/families/house/shared/gardenActions
 * @remarks
 * A table, and the orders that are under way in its words: `gardenOperator` writes, waits and names who did not answer for every entry alike. Another
 * thing to do is one more {@link GardenDeed} and its entry here.
 *
 * Whatever keeps a Beet from being watered belongs into `of` of its entry: it is asked when a widget offers the action,
 * when the user taps and once more right before the write, so it holds on every way. Nothing keeps water from being
 * stopped but a missing command.
 *
 * A mower is sent off and to its station only from where it says it is. One that is stuck or turned off needs somebody
 * to go there, one nobody can read is sent nowhere, and while nobody knows whether it is stuck it is only sent home.
 *
 * Pure.
 */
import { isSame, type Commanding, type GardenCommand } from './gardenCommands';
import type { BedSituation, GardenSituation } from './gardenSituation';
import { WENT_HOME, WENT_OFF } from './mowerCommands';
import type { MowerState } from './gardenDevices';
import { mowerState, type MowerSituation } from './mowerSituation';

/** How long a device of the garden may take to report that it did as told (ms). */
export const REPORT_MS = 120_000;

/** What the family can have the garden do. */
export type GardenDeed = 'water' | 'stop' | 'go' | 'dock';

/** What the devices of the garden were told, by their ids. */
export interface GardenOrders {
    /** What has not been reported yet. */
    readonly asked: ReadonlyMap<string, GardenDeed>;
    /** What was not answered: nobody knows what the device does. */
    readonly silent: ReadonlyMap<string, GardenDeed>;
}

/** Nothing was told. */
export const NOTHING_TOLD: GardenOrders = { asked: new Map(), silent: new Map() };

/** What a device reports of something it was told. */
export interface DeedReport {
    /** Whether it is done. */
    readonly done: boolean;
    /** Whether it says that it has not come to it yet: that is an answer, and the water does not run. */
    readonly waits?: true;
    /** The data point that says so: another one is another device. */
    readonly point: string;
    /** When it was reported last, and since when its value is so (ms). */
    readonly at?: number;
    readonly since?: number;
}

/** What is to know of one thing to do. */
interface DeedRules {
    /** The command that does it now; `undefined` where there is none or it is not the time. */
    readonly of: (garden: GardenSituation, id: string) => GardenCommand | undefined;
    /**
     * Whether only an answer of ioBroker is missing for that command. It can be asked for all the same, and is told once
     * the answer is there; without this rule there is nothing to ask for until then.
     */
    readonly awaits?: (garden: GardenSituation, id: string) => boolean;
    /** What the device reports of it; `undefined` once the list does not have it any more. */
    readonly report: (garden: GardenSituation, id: string) => DeedReport | undefined;
    /** Who else the command reaches: they do it as well. */
    readonly reaches?: (garden: GardenSituation, id: string) => readonly string[];
    /**
     * Whether it goes before everything else: it does not wait for who is being told something, and what has not been
     * told yet is not told any more. Not being able to tell it leaves the device in doubt, too.
     */
    readonly urgent?: true;
}

const bedOf = (garden: GardenSituation, id: string): BedSituation | undefined =>
    garden.beds.find(({ device }) => device.id === id);

/** What the valve of a Beet reports of being open or closed. */
const valveReport =
    (wanted: 'open' | 'closed'): DeedRules['report'] =>
    (garden, id) => {
        const bed = bedOf(garden, id);
        if (!bed) {
            return undefined;
        }
        const { water, device } = bed;
        return {
            done: water.kind === wanted,
            ...(water.kind === 'waiting' ? { waits: true } : {}),
            point: device.valve?.oid ?? '',
            ...('at' in water ? { at: water.at } : {}),
            ...('since' in water ? { since: water.since } : {}),
        };
    };

const commandIn = (commanding: Commanding | undefined): GardenCommand | undefined =>
    commanding && 'command' in commanding ? commanding.command : undefined;

/** The states from which a mower can be sent off, and to its station. */
const GOES_FROM: readonly (MowerState | undefined)[] = ['docked', 'returning', 'ready', 'paused'];
const DOCKS_FROM: readonly (MowerState | undefined)[] = ['mowing', 'ready', 'paused'];

const mowerOf = (garden: GardenSituation, id: string): MowerSituation | undefined =>
    garden.mowers.find(({ device }) => device.id === id);

/** What a mower reports of having gone somewhere. */
const mowerReport =
    (wanted: readonly MowerState[]): DeedRules['report'] =>
    (garden, id) => {
        const mower = mowerOf(garden, id);
        if (!mower) {
            return undefined;
        }
        const { device, since } = mower;
        const state = mowerState(mower);
        return {
            done: state !== undefined && wanted.includes(state),
            point: JSON.stringify([device.state?.oid, device.error?.oid]),
            ...(since === undefined ? {} : { since }),
        };
    };

/** Everything the family can have the garden do. */
export const GARDEN_DEEDS: Readonly<Record<GardenDeed, DeedRules>> = {
    water: {
        of: (garden, id) => {
            const bed = bedOf(garden, id);
            return bed?.water.kind === 'closed' && !garden.bar ? commandIn(bed.start) : undefined;
        },
        report: valveReport('open'),
    },
    stop: {
        of: (garden, id) => commandIn(bedOf(garden, id)?.stop),
        awaits: (garden, id) => {
            const stop = bedOf(garden, id)?.stop;
            return !!stop && 'lacks' in stop && stop.lacks === 'pending';
        },
        report: valveReport('closed'),
        reaches: (garden, id) => {
            const own = commandIn(bedOf(garden, id)?.stop)?.command;
            return garden.beds
                .filter(({ water, stop }) => water.kind === 'open' && isSame(commandIn(stop)?.command, own))
                .map(({ device }) => device.id);
        },
        urgent: true,
    },
    go: {
        of: (garden, id) => {
            const mower = mowerOf(garden, id);
            return mower && !mower.faultUnknown && GOES_FROM.includes(mowerState(mower))
                ? commandIn(mower.go)
                : undefined;
        },
        report: mowerReport(WENT_OFF),
    },
    dock: {
        of: (garden, id) => {
            const mower = mowerOf(garden, id);
            return mower && DOCKS_FROM.includes(mowerState(mower)) ? commandIn(mower.dock) : undefined;
        },
        report: mowerReport(WENT_HOME),
    },
};

/**
 * Whether a device can be asked to do something now.
 *
 * @param deed - What it is to do.
 * @param garden - The garden.
 * @param id - The id of the device.
 * @returns Whether there is a command for it, or it is only still to be read.
 */
export const canBeAsked = (deed: GardenDeed, garden: GardenSituation, id: string): boolean => {
    const { of, awaits } = GARDEN_DEEDS[deed];
    return !!of(garden, id) || !!awaits?.(garden, id);
};
