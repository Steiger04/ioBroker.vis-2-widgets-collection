/**
 * The field declarations of the size stages: what every type that draws through them stores alike
 * (ADR-0122 Nachtrag „Inhaltsabstand“).
 *
 * @module widgets/families/shared/stageFields
 * @remarks
 * Stored in user projects from the first release on, unnumbered: on a type with several entries they
 * hold for all of its entries and their dialogs.
 * - `ansicht` — the upper bound of the size stages (ADR-0122): `voll` allows every stage, `einfach`
 *   stops at Einfach;
 * - `inhaltsabstand` — the Inhaltsabstand inside the card in the theme's spacing units
 *   (`widgets/families/shared/contentInset`).
 */
import { CONTENT_INSET } from './contentInset';

import type { ExtendedField } from '@/types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

/** The layouts `ansicht` caps the size stages at. */
const VIEWS = ['voll', 'einfach'] as const;

/** A value of `ansicht`. */
type View = (typeof VIEWS)[number];

/** The label key of each layout (literal keys, complete by type). */
const VIEW_LABELS: Readonly<Record<View, string>> = {
    voll: 'widget_family_ansicht_voll',
    einfach: 'widget_family_ansicht_einfach',
};

/**
 * The layout cap.
 *
 * @returns `ansicht` (`voll`).
 */
export function viewField(): RxWidgetInfoAttributesField | ExtendedField {
    return {
        name: 'ansicht',
        type: 'select',
        label: 'widget_family_ansicht',
        options: VIEWS.map(view => ({ value: view, label: VIEW_LABELS[view] })),
        default: 'voll' satisfies View,
        emptiedReadsUnset: true,
    };
}

/**
 * The Inhaltsabstand.
 *
 * @returns `inhaltsabstand` (1.5).
 */
export function contentInsetField(): RxWidgetInfoAttributesField | ExtendedField {
    return {
        name: 'inhaltsabstand',
        type: 'slider',
        label: 'widget_family_inhaltsabstand',
        min: CONTENT_INSET.min,
        max: CONTENT_INSET.max,
        step: CONTENT_INSET.step,
        default: CONTENT_INSET.standard,
        emptiedReadsUnset: true,
    };
}
