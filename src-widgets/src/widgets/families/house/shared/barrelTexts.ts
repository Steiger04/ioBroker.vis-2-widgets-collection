/**
 * What is said of a Regentonne, the same in every widget and in „Haus einrichten“.
 *
 * @module widgets/families/house/shared/barrelTexts
 * @remarks
 * A percentage stands only where there is a level: one nobody can read is said to be so, never „0 %“. Pure but for the
 * translation.
 */
import { translate } from '@/core/util/translate';
import type { BarrelLevel, BarrelSituation } from './barrelSituation';
import { percentText } from './gardenTexts';

/**
 * The level of a Regentonne as it is read.
 *
 * @param barrel - The Regentonne.
 * @param barrel.level - What is known of its level.
 * @param lang - The language.
 * @returns The text: „72 %“; `undefined` where nobody knows.
 */
export const levelNumber = ({ level }: Pick<BarrelSituation, 'level'>, lang: string): string | undefined =>
    level.kind === 'percent' ? percentText(level.percent, lang) : undefined;

/** What is said where there is no level (literal keys, complete by type). */
const WITHOUT_LEVEL: Readonly<Record<Exclude<BarrelLevel['kind'], 'percent'>, string>> = {
    unreadable: 'house_fuellstand_unlesbar',
    pending: 'house_zustand_unbekannt',
    unbound: 'house_beet_kein_datenpunkt',
};

/**
 * What is known of a Regentonne, in words.
 *
 * @param barrel - The Regentonne.
 * @param barrel.level - What is known of its level.
 * @param lang - The language.
 * @returns The text: „72 % voll“.
 */
export const barrelText = ({ level }: Pick<BarrelSituation, 'level'>, lang: string): string =>
    level.kind === 'percent'
        ? translate('house_tonne_voll', percentText(level.percent, lang))
        : translate(WITHOUT_LEVEL[level.kind]);
