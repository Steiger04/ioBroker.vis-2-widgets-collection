/**
 * What the widget „Garten“ says of its mowers: each as it is read aloud and on its plate, their counter, and what the
 * line takes from them.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/mowerView
 * @remarks
 * Guard rail „no false reassurance“: one nobody knows anything of is in no state and at no place. Several are counted by
 * what they do, the urgent ones first. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import type { CounterTexts } from '@/widgets/families/house/shared/Counter';
import {
    isInDoubt,
    isStuck,
    mowerState,
    type MowerSituation,
    type MowerState,
} from '@/widgets/families/house/shared/mowerSituation';
import { batteryNumber, mowerStateText, mowerText } from '@/widgets/families/house/shared/mowerTexts';
import { UNKNOWN } from '@/widgets/families/house/shared/stateLabels';
import type { PlateText } from './gardenView';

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
    /** What it does on its plate; none where there is nothing to say of it. */
    readonly plate: PlateText | undefined;
}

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

/** Up to how many mowers the plates have room for the battery beside the state. */
const WITH_BATTERY = 2;

/** A mower on its plate, with its battery where there is room. */
function plateOf(mower: MowerSituation, roomy: boolean, lang: string): PlateText | undefined {
    const state = mowerState(mower);
    const battery = batteryNumber(mower, lang);
    if (state) {
        return state === 'stuck'
            ? { text: mowerStateText(state), tone: 'alarm' }
            : {
                  text: mowerStateText(state),
                  ...(roomy && battery !== undefined ? { more: `· ${battery}` } : {}),
                  tone: 'quiet',
              };
    }
    switch (mower.activity.kind) {
        case 'unreadable':
            return { text: translate('house_nicht_lesbar'), tone: 'unsure' };
        case 'unbound':
            return { text: translate('house_beet_ohne_datenpunkt'), tone: 'unsure' };
        default:
            return battery === undefined ? undefined : { text: battery, tone: 'quiet' };
    }
}

/**
 * The mowers as they are shown.
 *
 * @param mowers - The mowers.
 * @param current - Whether what is known of them is of now.
 * @param lang - The language.
 * @returns They, in the same order.
 */
export const mowerViews = (mowers: readonly MowerSituation[], current: boolean, lang: string): readonly MowerView[] =>
    mowers.map(mower => ({
        id: mower.device.id,
        name: mowerName(mower),
        room: mower.room?.id,
        state: current ? mowerState(mower) : undefined,
        says: `${mowerName(mower)}: ${current ? mowerText(mower, lang) : translate('house_zustand_unbekannt')}`,
        plate: current ? plateOf(mower, mowers.length <= WITH_BATTERY, lang) : undefined,
    }));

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
    return {
        name,
        label: [
            name,
            ...(battery === undefined ? [] : [translate('house_akku', battery)]),
            ...(unreadable ? [translate('house_n_nicht_lesbar', String(unreadable))] : []),
        ].join(' · '),
        value: countedStates(mowers, 'long').join(' · ') || UNKNOWN,
        short: countedStates(mowers, 'short')[0] ?? UNKNOWN,
        unsure: mowers.some(isInDoubt),
    };
}

/** What the line says of the mowers. */
export interface MowerLine {
    /** The mowers that are stuck. */
    readonly stuck: readonly MowerSituation[];
    /** What can not be read of them, with their names. */
    readonly unreadable: readonly string[];
    /** The mowers without a data point. */
    readonly unbound: readonly MowerSituation[];
    /** What goes on, each with the name of its mower. */
    readonly goingOn: readonly string[];
    /** Everything of every mower, for a garden with nothing else to speak of. */
    readonly all: readonly string[];
}

/**
 * What the line says of the mowers.
 *
 * @param mowers - The mowers.
 * @param lang - The language.
 * @returns Its parts.
 */
export function mowerLine(mowers: readonly MowerSituation[], lang: string): MowerLine {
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
        unbound: mowers.filter(({ activity }) => activity.kind === 'unbound'),
        goingOn: mowers.flatMap(mower => {
            const state = mowerState(mower);
            return state && GOING_ON.includes(state) ? [`${mowerName(mower)}: ${mowerStateText(state)}`] : [];
        }),
        all: mowers.map(mower => `${mowerName(mower)}: ${mowerText(mower, lang)}`),
    };
}
