/**
 * The field declarations of the heating family's widget values: what every heating type that shows
 * a Heizzone stores alike (ADR-0122 Nachtrag „Inhaltsabstand“).
 *
 * @module lib/heating/heatingValueFields
 * @remarks
 * Stored in user projects from the first release on, unnumbered: on a house type they hold for all
 * of its entries and their dialogs.
 * - `komfort` / `absenk` — the comfort and setback temperatures a Heizzone's pills write into `soll`;
 * - `ansicht` — the upper bound of the size stages (ADR-0122): `voll` allows every stage, `einfach`
 *   stops at Einfach;
 * - `inhaltsabstand` — the Inhaltsabstand inside the card in the theme's spacing units
 *   (`lib/widgetFamily/contentInset`).
 */
import { CONTENT_INSET } from '../widgetFamily/contentInset';

import type { ExtendedField } from '../../types/field-definitions/extended-field';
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

/** The layouts `ansicht` caps the size stages at. */
export const HEATING_VIEWS = ['voll', 'einfach'] as const;

/** A value of `ansicht`. */
export type HeatingView = (typeof HEATING_VIEWS)[number];

/** The label key of each layout (literal keys, complete by type). */
const HEATING_VIEW_LABELS: Readonly<Record<HeatingView, string>> = {
    voll: 'heating_ansicht_voll',
    einfach: 'heating_ansicht_einfach',
};

/**
 * The layout cap of the family.
 *
 * @returns `ansicht` (`voll`).
 */
export function heatingViewField(): RxWidgetInfoAttributesField | ExtendedField {
    return {
        name: 'ansicht',
        type: 'select',
        label: 'heating_ansicht',
        options: HEATING_VIEWS.map(view => ({ value: view, label: HEATING_VIEW_LABELS[view] })),
        default: 'voll' satisfies HeatingView,
        emptiedReadsUnset: true,
    };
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
