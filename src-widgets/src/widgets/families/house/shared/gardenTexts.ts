/**
 * What is said of a garden device and of the soil of a Beet, the same in every widget and in „Haus einrichten“.
 *
 * @module widgets/families/house/shared/gardenTexts
 * @remarks
 * A „%“ stands only with a number its data point gives in percent: an Einstufung has no number, and the number of a
 * sensor without that unit is none of it. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import { PERCENT } from './deviceReports';
import type { GardenDevice, GardenKind } from './gardenDevices';
import type { Soil } from './gardenSituation';

/** What a garden device without a name is called. */
const KIND_NAMES: Readonly<Record<GardenKind, string>> = {
    bed: 'house_setup_bed',
    mower: 'house_setup_mower',
    barrel: 'house_setup_barrel',
};

/**
 * What a garden device is called.
 *
 * @param device - The device.
 * @param device.name - Its name.
 * @param device.kind - Its Geräteart.
 * @returns Its name; of one without, what it is.
 */
export const gardenName = ({ name, kind }: Pick<GardenDevice, 'name' | 'kind'>): string =>
    name || translate(KIND_NAMES[kind]);

/**
 * A percentage as it is read.
 *
 * @param value - The number; cut, not rounded: 19.6 % is below 20 %, and is not to stand there as 20.
 * @param lang - The language.
 * @returns The text: „19 %“.
 */
export const percentText = (value: number, lang: string): string =>
    (Math.floor(value) / 100).toLocaleString(lang, { style: 'percent' });

/**
 * The number of the soil as it is read.
 *
 * @param soil - The soil.
 * @param lang - The language.
 * @returns The number with its unit; `undefined` where there is none.
 */
export function soilNumber(soil: Soil, lang: string): string | undefined {
    if (soil.kind !== 'number') {
        return undefined;
    }
    const { value, unit } = soil;
    return unit === PERCENT
        ? percentText(value, lang)
        : [value.toLocaleString(lang, { maximumFractionDigits: 1 }), unit].filter(Boolean).join(' ');
}

/**
 * Whether the soil is dry, in words.
 *
 * @param soil - The soil.
 * @returns The words; `undefined` where nobody knows.
 */
export const soilState = (soil: Soil): string | undefined =>
    'dry' in soil && soil.dry !== undefined
        ? translate(soil.dry ? 'house_boden_trocken' : 'house_boden_feucht')
        : undefined;
