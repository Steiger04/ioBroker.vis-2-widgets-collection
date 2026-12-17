/**
 * What the widget „Garten“ says of its Regentonnen: each as it is read aloud and on its plate, what they add to the
 * counter of the water, and what the line takes from them.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/barrelView
 * @remarks
 * They hold water and speak with it: the plates say their level beside where the water of the beds stands. A garden
 * without a valve has the counter for them alone. How much several hold together nobody knows, as the list does not say
 * how large they are, so from the lowest to the highest is what is said of them. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import { countedText } from '@/widgets/families/shared/countedText';
import type { BarrelSituation } from '@/widgets/families/house/shared/barrelSituation';
import { barrelText, levelNumber } from '@/widgets/families/house/shared/barrelTexts';
import type { CounterTexts } from '@/widgets/families/house/shared/Counter';
import { gardenName, percentText } from '@/widgets/families/house/shared/gardenTexts';
import { UNKNOWN } from '@/widgets/families/house/shared/stateLabels';
import type { PlateText } from './gardenView';

/** A Regentonne as it is shown. */
export interface BarrelView {
    readonly id: string;
    readonly name: string;
    /** The id of its room. */
    readonly room: string | undefined;
    /** How much of it is full (%), in whole ones; none while nobody knows. */
    readonly level: number | undefined;
    /** The Regentonne as it is read aloud. */
    readonly says: string;
    /** Its level on its plate; none where there is nothing to say of it. */
    readonly plate: PlateText | undefined;
}

/** A Regentonne on its plate: one of several has no room there but for its level. */
function plateOf(barrel: BarrelSituation, isOnly: boolean, lang: string): PlateText | undefined {
    switch (barrel.level.kind) {
        case 'percent': {
            const level = levelNumber(barrel, lang) ?? '';
            return { text: isOnly ? translate('house_tonne', level) : level, tone: 'quiet' };
        }
        case 'unreadable':
            return { text: translate('house_nicht_lesbar'), tone: 'unsure' };
        case 'unbound':
            return { text: translate('house_beet_ohne_datenpunkt'), tone: 'unsure' };
        case 'pending':
            return undefined;
    }
}

/**
 * The Regentonnen as they are shown.
 *
 * @param barrels - The Regentonnen.
 * @param current - Whether what is known of them is of now.
 * @param lang - The language.
 * @returns They, in the same order.
 */
export const barrelViews = (
    barrels: readonly BarrelSituation[],
    current: boolean,
    lang: string,
): readonly BarrelView[] =>
    barrels.map(barrel => {
        const { device, room, level } = barrel;
        const name = gardenName(device);
        return {
            id: device.id,
            name,
            room: room?.id,
            level: current && level.kind === 'percent' ? Math.floor(level.percent) : undefined,
            says: `${name}: ${current ? barrelText(barrel, lang) : translate('house_zustand_unbekannt')}`,
            plate: current ? plateOf(barrel, barrels.length === 1, lang) : undefined,
        };
    });

/** The level of the Regentonnen: „72 %“, of several from the lowest to the highest; `undefined` where none is known. */
function levelsText(barrels: readonly BarrelSituation[], lang: string): string | undefined {
    const levels = barrels.flatMap(({ level }) => (level.kind === 'percent' ? [Math.floor(level.percent)] : []));
    const [lowest, highest] = [Math.min(...levels), Math.max(...levels)].map(level => percentText(level, lang));
    return !levels.length ? undefined : lowest === highest ? lowest : `${lowest}–${highest}`;
}

/**
 * The counter of the water with the Regentonnen: beside the beds they stand in its label, without a valve they are what
 * it counts.
 *
 * @param water - The counter of the beds; none without a valve.
 * @param barrels - The Regentonnen.
 * @param current - Whether what is known of them is of now.
 * @param lang - The language.
 * @returns The counter; none without a valve and without a Regentonne.
 */
export function withBarrels(
    water: CounterTexts | undefined,
    barrels: readonly BarrelSituation[],
    current: boolean,
    lang: string,
): CounterTexts | undefined {
    if (!barrels.length) {
        return water;
    }
    const levels = current ? levelsText(barrels, lang) : undefined;
    const unreadable = current ? barrels.filter(({ level }) => level.kind === 'unreadable').length : 0;
    const unsure = current && barrels.some(({ level }) => level.kind === 'unreadable' || level.kind === 'unbound');
    if (water) {
        const beside = levels ?? (unreadable ? translate('house_nicht_lesbar').toLocaleLowerCase(lang) : undefined);
        return {
            ...water,
            label: beside === undefined ? water.label : `${water.label} · ${translate('house_tonne', beside)}`,
            unsure: water.unsure || unsure,
        };
    }
    const name =
        barrels.length === 1 ? translate('house_setup_barrel') : countedText('house_regentonnen', barrels.length, lang);
    return {
        name,
        label: [name, ...(unreadable ? [translate('house_n_nicht_lesbar', String(unreadable))] : [])].join(' · '),
        value: levels ?? UNKNOWN,
        short: levels ?? UNKNOWN,
        unsure,
    };
}

/** What the line and the tile take from the Regentonnen. */
export interface BarrelLine {
    /** Those whose level can not be read, with their names. */
    readonly unreadable: readonly string[];
    /** Those without a data point. */
    readonly unbound: readonly BarrelSituation[];
    /** What each of them says, for a garden with nothing else to speak of. */
    readonly all: readonly string[];
    /** Their level, for the tile; none where nobody knows. */
    readonly levels: string | undefined;
}

/**
 * What the line says of the Regentonnen.
 *
 * @param barrels - The Regentonnen.
 * @param lang - The language.
 * @returns Its parts.
 */
export function barrelLine(barrels: readonly BarrelSituation[], lang: string): BarrelLine {
    const names = barrels.filter(({ level }) => level.kind === 'unreadable').map(({ device }) => gardenName(device));
    return {
        unreadable: names.length ? [translate('house_fuellstand_unlesbar_wo', names.join(', '))] : [],
        unbound: barrels.filter(({ level }) => level.kind === 'unbound'),
        all: barrels.map(barrel => `${gardenName(barrel.device)}: ${barrelText(barrel, lang)}`),
        levels: levelsText(barrels, lang),
    };
}
