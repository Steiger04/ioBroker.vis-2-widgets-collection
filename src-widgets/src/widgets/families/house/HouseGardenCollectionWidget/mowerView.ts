/**
 * What the widget „Garten“ says of its mowers: each as it is read aloud and on its plate, their counter, and what the
 * line takes from them.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/mowerView
 * @remarks
 * Guard rail „no false reassurance“: one nobody knows anything of is in no state and at no place. Several are counted by
 * what they do, the urgent ones first. What one was told stands beside what it does until it has reported it. Pure but
 * for the translation.
 */
import { translate } from '@/core/util/translate';
import type { CounterTexts } from '@/widgets/families/house/shared/Counter';
import type { GardenOperatorState } from '@/widgets/families/house/shared/gardenOperator';
import { mowerOrder, type MowerOrder } from '@/widgets/families/house/shared/mowerOrder';
import {
    isInDoubt,
    isStuck,
    mowerState,
    type MowerSituation,
    type MowerState,
} from '@/widgets/families/house/shared/mowerSituation';
import { batteryNumber, mowerOrderText, mowerStateText, mowerText } from '@/widgets/families/house/shared/mowerTexts';
import { UNKNOWN } from '@/widgets/families/house/shared/stateLabels';
import { doubtPlate, shorterLabels, type PlateText } from './plateTexts';

/** A mower as it is shown. */
export interface MowerView {
    readonly id: string;
    readonly name: string;
    /** The id of its room. */
    readonly room: string | undefined;
    /** What it does; none while nobody knows. */
    readonly state: MowerState | undefined;
    /** The mower as it is read aloud. */
    readonly says: string;
    /** What it does on its plate, or what it was told; none where there is nothing to say of it. */
    readonly plate: PlateText | undefined;
    /** Whether its plate is to be seen whatever the others speak of: it needs somebody, or has been told something. */
    readonly urgent: boolean;
    /** How long it is sent off (min); none where it is not told so, or can not be sent off. */
    readonly lasts?: number;
}

/** What was told and has not been reported yet, and what was not answered. */
type Operated = Pick<GardenOperatorState, 'asked' | 'silent'>;

/** The states in the order in which somebody wants to know of them. */
const BY_URGENCY: readonly MowerState[] = ['stuck', 'paused', 'mowing', 'returning', 'ready', 'docked', 'off'];

/** The states in which something goes on, for the line beside what it says of the beds. */
const GOING_ON: readonly (MowerState | undefined)[] = ['mowing', 'returning', 'paused'];

/**
 * The name of a mower.
 *
 * @param mower - The mower.
 * @param mower.device - The device of the list.
 * @returns The name; of one without it, what it is.
 */
export const mowerName = ({ device }: MowerSituation): string => device.name || translate('house_setup_mower');

/** A mower on its plate, with its battery where there is room. */
function plateOf(mower: MowerSituation, order: MowerOrder | undefined, lang: string): PlateText | undefined {
    if (order) {
        return { texts: [mowerOrderText(order, 'short')], tone: order === 'silent' ? 'unsure' : 'quiet' };
    }
    const state = mowerState(mower);
    const battery = batteryNumber(mower, lang);
    if (state) {
        const [long, short] = [mowerStateText(state), mowerStateText(state, 'short')];
        return state === 'stuck'
            ? { texts: [long, short], tone: 'alarm' }
            : { texts: battery === undefined ? [long, short] : [`${long} · ${battery}`, long, short], tone: 'quiet' };
    }
    switch (mower.activity.kind) {
        case 'unreadable':
        case 'unbound':
            return doubtPlate(mower.activity.kind);
        default:
            return battery === undefined ? undefined : { texts: [battery], tone: 'quiet' };
    }
}

/**
 * The mowers as they are shown.
 *
 * @param mowers - The mowers.
 * @param current - Whether what is known of them is of now.
 * @param operated - What they were told.
 * @param lang - The language.
 * @returns They, in the same order.
 */
export const mowerViews = (
    mowers: readonly MowerSituation[],
    current: boolean,
    operated: Operated,
    lang: string,
): readonly MowerView[] =>
    mowers.map(mower => {
        const { device, room, go } = mower;
        const order = mowerOrder(mower, operated);
        const lasts = go && 'command' in go ? go.command.lasts : undefined;
        return {
            id: device.id,
            name: mowerName(mower),
            room: room?.id,
            state: current ? mowerState(mower) : undefined,
            says: `${mowerName(mower)}: ${
                current ? mowerText(mower, lang, order) : translate('house_zustand_unbekannt')
            }`,
            plate: current ? plateOf(mower, order, lang) : undefined,
            urgent: !!order || isStuck(mower),
            ...(lasts === undefined ? {} : { lasts }),
        };
    });

/** How many mowers are in each state they are in, by urgency: „1× mäht · 2× in der Station“. */
function countedStates(mowers: readonly MowerSituation[], words: 'long' | 'short'): readonly string[] {
    return BY_URGENCY.flatMap(state => {
        const count = mowers.filter(mower => mowerState(mower) === state).length;
        return count
            ? [mowers.length > 1 ? `${count}× ${mowerStateText(state, words)}` : mowerStateText(state, words)]
            : [];
    });
}

/**
 * The counter „Mäher“.
 *
 * @param mowers - The mowers.
 * @param current - Whether what is known of them is of now.
 * @param lang - The language.
 * @returns The counter; none without a mower.
 */
export function mowerCounter(
    mowers: readonly MowerSituation[],
    current: boolean,
    lang: string,
): CounterTexts | undefined {
    if (!mowers.length) {
        return undefined;
    }
    const name = translate('house_zaehler_maeher');
    if (!current) {
        return { name, label: name, value: UNKNOWN, short: UNKNOWN, unsure: false };
    }
    const unreadable = mowers.filter(({ activity }) => activity.kind === 'unreadable').length;
    const battery = mowers.length === 1 ? batteryNumber(mowers[0], lang) : undefined;
    const unsure = mowers.some(isInDoubt);
    const doubts = unreadable ? [translate('house_n_nicht_lesbar', String(unreadable))] : [];
    const inShort = countedStates(mowers, 'short');
    return {
        name,
        label: [name, ...(battery === undefined ? [] : [translate('house_akku', battery)]), ...doubts].join(' · '),
        shorterLabels: shorterLabels(name, doubts, unsure, battery === undefined ? [] : [battery]),
        value: countedStates(mowers, 'long').join(' · ') || UNKNOWN,
        ...(inShort.length > 1 ? { shorterValue: inShort.join(' · ') } : {}),
        short: inShort[0] ?? UNKNOWN,
        unsure,
    };
}

/** What the line says of the mowers. */
export interface MowerLine {
    /** The mowers that are stuck. */
    readonly stuck: readonly MowerSituation[];
    /** What can not be read of them, with their names. */
    readonly unreadable: readonly string[];
    /** Those that did not react to what they were told, with their names. */
    readonly silent: readonly string[];
    /** The mowers without a data point. */
    readonly unbound: readonly MowerSituation[];
    /** What goes on, each with the name of its mower. */
    readonly goingOn: readonly string[];
    /** Everything of every mower, for a garden with nothing else to speak of. */
    readonly all: readonly string[];
    /** The same in ever fewer words. */
    readonly allInShort: readonly string[];
}

/**
 * What the line says of the mowers.
 *
 * @param mowers - The mowers.
 * @param operated - What they were told.
 * @param lang - The language.
 * @returns Its parts.
 */
export function mowerLine(mowers: readonly MowerSituation[], operated: Operated, lang: string): MowerLine {
    const namedIn = (key: string, isMeant: (mower: MowerSituation) => boolean): readonly string[] => {
        const meant = mowers.filter(isMeant);
        return meant.length ? [translate(key, meant.map(mowerName).join(', '))] : [];
    };
    return {
        stuck: mowers.filter(isStuck),
        unreadable: [
            ...namedIn('house_maeher_unlesbar_wo', ({ activity }) => activity.kind === 'unreadable'),
            ...namedIn('house_maeher_fehler_unlesbar_wo', ({ faultUnknown }) => !!faultUnknown),
            ...namedIn('house_akku_unlesbar_wo', ({ battery }) => battery?.kind === 'unreadable'),
        ],
        silent: namedIn('house_nicht_reagiert', mower => mowerOrder(mower, operated) === 'silent'),
        unbound: mowers.filter(({ activity }) => activity.kind === 'unbound'),
        goingOn: mowers.flatMap(mower => {
            const state = mowerState(mower);
            const order = mowerOrder(mower, operated);
            const isTold = order && order !== 'silent';
            const said = [...(state ? [mowerStateText(state)] : []), ...(isTold ? [mowerOrderText(order)] : [])];
            return isTold || GOING_ON.includes(state) ? [`${mowerName(mower)}: ${said.join(', ')}`] : [];
        }),
        all: mowers.map(mower => `${mowerName(mower)}: ${mowerText(mower, lang, mowerOrder(mower, operated))}`),
        allInShort: (['long', 'short'] as const).map(words => countedStates(mowers, words).join(' · ')).filter(Boolean),
    };
}
