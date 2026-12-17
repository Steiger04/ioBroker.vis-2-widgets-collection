/**
 * What can be operated in the widget „Garten“: a tap on a bed, and the one button that does what is to be done now.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/gardenMainAction
 * @remarks
 * Nothing is decided here about whether water may run: an action is there only where `gardenActions` has a command for it,
 * so neither the tap nor the button is a way around a missing safe end. The button goes through {@link RULES} and takes
 * the first that has something to say: what may be running unseen, then what runs, then why nothing is watered now, then
 * what wants water. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import type { GardenDeed } from '@/widgets/families/house/shared/gardenActions';
import type { WateringBar } from '@/widgets/families/house/shared/gardenSituation';
import type { GardenAction, HouseOperation } from '@/widgets/families/house/shared/HouseOperation';
import type { GardenActionKind, MainAction } from '@/widgets/families/house/shared/mainAction';
import type { WaterStatus } from '@/widgets/families/house/shared/waterStatus';
import { countedText } from '@/widgets/families/shared/countedText';

/** A bed as far as it can be operated. */
export interface OperatedBed {
    readonly id: string;
    readonly name: string;
    readonly dry: boolean;
    /** Whether it could be watered, but for what keeps all of them from it and where its water stands. */
    readonly hasStart: boolean;
    /** Where its water stands. */
    readonly water: WaterStatus['kind'];
}

/**
 * What a tap on a bed is for: it waters one whose water is off, and stops whatever else the water may be doing.
 *
 * @param water - Where its water stands.
 * @returns The deed; `undefined` where there is no water, or nobody knows of it yet.
 */
export function bedDeed(water: WaterStatus['kind']): GardenDeed | undefined {
    switch (water) {
        case 'none':
        case 'pending':
            return undefined;
        case 'off':
            return 'water';
        default:
            return 'stop';
    }
}

/**
 * What a tap on a bed does.
 *
 * @param bed - The bed.
 * @param bed.id - Its id.
 * @param bed.water - Where its water stands.
 * @param garden - What the garden can be had do.
 * @returns The action; `undefined` where there is nothing to do.
 */
export function bedAction(
    { id, water }: Pick<OperatedBed, 'id' | 'water'>,
    garden: HouseOperation['garden'],
): GardenAction | undefined {
    const deed = bedDeed(water);
    return deed && garden(deed, [id]);
}

/**
 * What a tap on a bed does, in words.
 *
 * @param action - What it does.
 * @param action.does - The deed.
 * @param bed - The bed.
 * @param bed.lasts - How long it is watered (min), where the device is told so.
 * @param bed.stopsAll - Whether stopping it stops every bed of its device.
 * @param lang - The language.
 * @returns The text.
 */
export function bedActionText(
    { does }: Pick<GardenAction, 'does'>,
    { lasts, stopsAll }: { readonly lasts?: number; readonly stopsAll: boolean },
    lang: string,
): string {
    if (does === 'stop') {
        return translate(stopsAll ? 'house_tipp_stoppen_alle' : 'house_wasser_stoppen');
    }
    return lasts === undefined
        ? translate('house_tipp_giessen')
        : translate('house_tipp_giessen_min', lasts.toLocaleString(lang, { maximumFractionDigits: 1 }));
}

/** What the button is chosen from. */
interface ButtonInput {
    readonly beds: readonly OperatedBed[];
    readonly garden: HouseOperation['garden'];
    /** What keeps the beds from being watered. */
    readonly bar: WateringBar | undefined;
    readonly lang: string;
}

/** One thing the button can stand for; nothing where it is not the time for it. */
type Rule = (input: ButtonInput) => MainAction | undefined;

const idsOf = (beds: readonly OperatedBed[]): readonly string[] => beds.map(({ id }) => id);

/** The button of an action; it does nothing while something holds the action. */
const buttonOf = (kind: GardenActionKind, label: string, { held, run }: GardenAction, says?: string): MainAction => ({
    kind,
    label,
    ...(says ? { says } : {}),
    ...(held ? {} : { run }),
});

/** A valve did not answer: „Nochmal schließen“. */
const closeAgain: Rule = ({ beds, garden }) => {
    const action = garden('stop', idsOf(beds.filter(({ water }) => water === 'unclear')));
    return action && buttonOf('again', translate('house_nochmal_schliessen'), action);
};

/** What is to be stopped: what waits goes with what runs, else it would be the next to open. */
const STOPPABLE: readonly WaterStatus['kind'][] = ['running', 'opening', 'waiting'];

/** Water runs, or is about to: „Wasser stoppen“. While it closes there is nothing more to do. */
const stopWater: Rule = ({ beds, garden }) => {
    const action = garden('stop', idsOf(beds.filter(({ water }) => STOPPABLE.includes(water))));
    if (action) {
        return buttonOf('stop', translate('house_wasser_stoppen'), action);
    }
    const closes = beds.some(({ water }) => water === 'closing');
    return closes ? { kind: 'closing', label: translate('house_chip_schliesst') } : undefined;
};

/** What the button says while something keeps the beds from being watered (literal keys, complete by type). */
const BARRED: Readonly<Record<WateringBar, string>> = {
    winter: 'house_wasser_ist_abgestellt',
    rain: 'house_regen_giesst',
};

/** The winter break or the rain: it says so and does nothing, where a bed could be watered but for it. */
const barred: Rule = ({ beds, bar }) =>
    bar && beds.some(({ hasStart, water }) => hasStart && water === 'off')
        ? { kind: bar, label: translate(BARRED[bar]) }
        : undefined;

/** Beds are dry: „Salat gießen“ for the one it waters, „Trockene Beete gießen“ for several, which are read aloud. */
const waterDry: Rule = ({ beds, garden }) => {
    const action = garden('water', idsOf(beds.filter(({ dry }) => dry)));
    const names = beds.filter(({ id }) => action?.ids.includes(id)).map(({ name }) => name);
    if (!action) {
        return undefined;
    }
    if (names.length === 1) {
        return buttonOf('dry', translate('house_beet_giessen', names[0]), action);
    }
    const label = translate('house_trockene_beete_giessen');
    return buttonOf('dry', label, action, `${label}: ${names.join(', ')}`);
};

/** None of those that can be watered is dry: „Alle Beete gießen“, or how many of them it waters. */
const waterAll: Rule = ({ beds, garden, lang }) => {
    const action = garden('water', idsOf(beds));
    const count = action?.ids.length ?? 0;
    const label =
        count === beds.length ? translate('house_alle_beete_giessen') : countedText('house_beete_giessen', count, lang);
    return action && buttonOf('all', label, action);
};

/** What the button can stand for, what is more urgent first. */
const RULES: readonly Rule[] = [closeAgain, stopWater, barred, waterDry, waterAll];

/**
 * The button of the widget.
 *
 * @param input - What it is chosen from.
 * @returns The button; `undefined` where there is nothing to operate.
 */
export function gardenMainAction(input: ButtonInput): MainAction | undefined {
    for (const rule of RULES) {
        const action = rule(input);
        if (action) {
            return action;
        }
    }
    return undefined;
}
