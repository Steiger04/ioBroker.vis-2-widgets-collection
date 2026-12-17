/**
 * What is said of the valves nobody may overlook, the same in every widget.
 *
 * @module widgets/families/house/shared/valveTexts
 * @remarks
 * Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import { gardenName } from './gardenTexts';
import type { ValvesSituation, ValveTrouble } from './valves';

/** The text of each trouble. */
const TEXTS: Readonly<Record<ValveTrouble, string>> = {
    unclear: 'house_ventil_unklar_wo',
    tooLong: 'house_wasser_zu_lange_wo',
};

/** The names of the Beete with a trouble. */
const namesOf = ({ open }: Pick<ValvesSituation, 'open'>, trouble: ValveTrouble): string =>
    open
        .filter(({ why }) => why === trouble)
        .map(({ bed }) => gardenName(bed.device))
        .join(', ');

/**
 * Where water runs that should not, or may be running.
 *
 * @param valves - The valves.
 * @returns A text for each trouble: „Ventil unklar: Kräuter“, „Wasser läuft zu lange: Rosen, Tomaten“.
 */
export const openValveTexts = (valves: Pick<ValvesSituation, 'open'>): string[] =>
    (['unclear', 'tooLong'] as const).flatMap(trouble => {
        const names = namesOf(valves, trouble);
        return names ? [translate(TEXTS[trouble], names)] : [];
    });

/**
 * The same where there is room to say what it means: „Kräuter: Ventil antwortet nicht, das Wasser läuft vielleicht noch“.
 *
 * @param valves - The valves.
 * @returns A text for each trouble.
 */
export const openValvesInFull = (valves: Pick<ValvesSituation, 'open'>): string[] => {
    const silent = namesOf(valves, 'unclear');
    return [
        ...(silent ? [`${silent}: ${translate('house_ventil_schweigt')}`] : []),
        ...openValveTexts({ open: valves.open.filter(({ why }) => why === 'tooLong') }),
    ];
};
