/**
 * The temperature fields of the heating family: what every heating type with a set-point stores
 * alike. The fields of the size stages are the shared layer's (`widgets/families/shared/stageFields`).
 *
 * @module widgets/families/heating/shared/heatingValueFields
 * @remarks
 * Stored in user projects from the first release on, unnumbered: on a house type they hold for all
 * of its entries and their dialogs.
 * - `komfort` / `absenk` — the comfort and setback temperatures a Heizzone's pills write into `soll`.
 */
import type { ExtendedField } from '@/types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

/** The defaults of the family's temperatures (°C): what a field starts with and an unset value reads as. */
export const HEATING_TEMPERATURE_DEFAULTS = { komfort: 21, absenk: 17 } as const;

/**
 * The temperatures of the family.
 *
 * @returns `komfort` (21) and `absenk` (17), in steps of 0.5 K.
 */
export function heatingTemperatureFields(): (RxWidgetInfoAttributesField | ExtendedField)[] {
    return [
        {
            name: 'komfort',
            type: 'number',
            label: 'heating_komfort',
            default: HEATING_TEMPERATURE_DEFAULTS.komfort,
            step: 0.5,
            // An emptied temperature writes the default, not 0 °C.
            emptiedReadsUnset: true,
        },
        {
            name: 'absenk',
            type: 'number',
            label: 'heating_absenk',
            default: HEATING_TEMPERATURE_DEFAULTS.absenk,
            step: 0.5,
            emptiedReadsUnset: true,
        },
    ];
}
