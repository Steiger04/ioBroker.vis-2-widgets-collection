/**
 * What a tap on a mower does in the widget „Garten“.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/mowerAction
 * @remarks
 * Which way it can be sent from where it is says `gardenActions`; where both are possible, as for one that has paused, a
 * tap sends it off. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import type { GardenAction, HouseOperation } from '@/widgets/families/house/shared/HouseOperation';

/**
 * What a tap on a mower does.
 *
 * @param id - The id of the mower.
 * @param garden - What the garden can be had do.
 * @returns The action; `undefined` where there is nothing to do.
 */
export const mowerAction = (id: string, garden: HouseOperation['garden']): GardenAction | undefined =>
    garden('go', [id]) ?? garden('dock', [id]);

/**
 * What a tap on a mower does, in words.
 *
 * @param action - What it does.
 * @param action.does - The deed.
 * @param lasts - How long it is to mow (min), where it is told so.
 * @param lang - The language.
 * @returns The text: „90 min losschicken“.
 */
export function mowerActionText({ does }: Pick<GardenAction, 'does'>, lasts: number | undefined, lang: string): string {
    if (does === 'dock') {
        return translate('house_tipp_maeher_station');
    }
    return lasts === undefined
        ? translate('house_tipp_maeher_los')
        : translate('house_tipp_maeher_los_min', lasts.toLocaleString(lang, { maximumFractionDigits: 1 }));
}
