/**
 * The field declarations of the heating family's widget values: what every heating type that shows
 * a Heizzone stores alike (ADR-0122 Nachtrag „Inhaltsabstand“).
 *
 * @module lib/heating/heatingValueFields
 * @remarks
 * Stored in user projects from the first release on, unnumbered: on a house type they hold for all
 * of its entries and their dialogs.
 * - `komfort` / `absenk` — the comfort and setback temperatures a Heizzone's pills write into `soll`;
 * - `inhaltsabstand` — the Inhaltsabstand inside the card in the theme's spacing units
 *   (`lib/heating/contentInset`).
 */
import { CONTENT_INSET } from './contentInset';

import type { ExtendedField } from '../../types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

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
            default: 21,
            step: 0.5,
            // An emptied temperature writes the default, not 0 °C.
            emptiedReadsUnset: true,
        },
        {
            name: 'absenk',
            type: 'number',
            label: 'heating_absenk',
            default: 17,
            step: 0.5,
            emptiedReadsUnset: true,
        },
    ];
}

/**
 * The Inhaltsabstand of the family.
 *
 * @returns `inhaltsabstand` (1.5).
 */
export function heatingContentInsetField(): RxWidgetInfoAttributesField | ExtendedField {
    return {
        name: 'inhaltsabstand',
        type: 'slider',
        label: 'heating_inhaltsabstand',
        min: CONTENT_INSET.min,
        max: CONTENT_INSET.max,
        step: CONTENT_INSET.step,
        default: CONTENT_INSET.standard,
        emptiedReadsUnset: true,
    };
}
