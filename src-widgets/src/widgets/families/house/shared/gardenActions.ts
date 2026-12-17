/**
 * What the family can have the garden do (ADR-0147): for each thing the command that does it now, and the report that
 * says it was done.
 *
 * @module widgets/families/house/shared/gardenActions
 * @remarks
 * A table and nothing else: `gardenOperator` writes, waits and names who did not answer for every entry alike. Another
 * thing to do is one more {@link GardenDeed} and its entry here.
 *
 * Whatever keeps a Beet from being watered belongs into `of` of its entry: it is asked when a widget offers the action,
 * when the user taps and once more right before the write, so it holds on every way. Nothing keeps water from being
 * stopped but a missing command.
 *
 * Pure.
 */
import type { GardenCommand } from './gardenCommands';
import type { BedSituation, GardenSituation } from './gardenSituation';

/** What the family can have the garden do. */
export type GardenDeed = 'water' | 'stop';

/** What a device reports of something it was told. */
export interface DeedReport {
    /** Whether it is done. */
    readonly done: boolean;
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
            point: device.valve?.oid ?? '',
            ...('at' in water ? { at: water.at } : {}),
            ...('since' in water ? { since: water.since } : {}),
        };
    };

const commandIn = (commanding: BedSituation['start']): GardenCommand | undefined =>
    commanding && 'command' in commanding ? commanding.command : undefined;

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
        report: valveReport('closed'),
        reaches: (garden, id) => {
            const own = commandIn(bedOf(garden, id)?.stop)?.command;
            return garden.beds
                .filter(({ water, stop }) => {
                    const command = commandIn(stop)?.command;
                    return water.kind === 'open' && command?.oid === own?.oid && command?.value === own?.value;
                })
                .map(({ device }) => device.id);
        },
        urgent: true,
    },
};
