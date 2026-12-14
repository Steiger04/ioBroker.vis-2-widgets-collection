/**
 * vis-2 widget editor field generator for switch-specific styling options.
 *
 * @module widgets/collection/SwitchCollectionWidget/switchFields
 * @remarks
 * Provides thumb/track sizing and colors for the Switch collection widget.
 *
 * Types: import from `vis-2-widgets-collection/types/field-definitions/switch-fields`.
 */
import CollectionDivider from '@/core/ui/CollectionDivider';
import { createColorField, createOnlyDisplayField } from '@/core/fields/fieldFactories';
import { switchColorContracts } from './switchColorContract';
import type { ExtendedField } from '@/types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

/**
 * Default track row height (%) — the single source; the renderer reads it for 0 and for an emptied
 * size (''), which it reads like 0 (an unset size reads the default before the renderer).
 */
export const TRACK_SIZE_DEFAULT = 10;

const switchFields = (): (RxWidgetInfoAttributesField | ExtendedField)[] => [
    {
        type: 'custom',
        component: () => <CollectionDivider />,
    },
    createOnlyDisplayField(),
    {
        name: 'thumbSize',
        label: 'thumb_size',
        type: 'slider',
        min: 0,
        max: 500,
        default: 62,
        // The cleared number box of the vis-2 slider draws the default thumb.
        emptiedReadsUnset: true,
        step: 1,
    },
    // Thumb colours: each field spreads the contract its thumb resolves at runtime
    // (widgets/collection/SwitchCollectionWidget/switchColorContract, ADR-0004) — unset, the swatch shows the MUI Switch default.
    createColorField({ ...switchColorContracts.thumbColorTrue, label: 'thumb_color_true' }),
    createColorField({ ...switchColorContracts.thumbColorFalse, label: 'thumb_color_false' }),
    {
        type: 'custom',
        component: () => <CollectionDivider />,
    },
    {
        name: 'trackSize',
        label: 'track_size',
        type: 'slider',
        // 0 would be an invisible widget (0 px track row) and is silently
        // coerced to the TRACK_SIZE_DEFAULT by the renderer's falsy fallback
        min: 1,
        max: 100,
        default: TRACK_SIZE_DEFAULT,
        step: 1,
    },
    // Track colours, one per state: each field spreads the contract its track resolves at
    // runtime (widgets/collection/SwitchCollectionWidget/switchColorContract, ADR-0004) — unset, the legacy trackColor, else the MUI
    // Switch default. MUI's fixed track alpha is presentation: the swatch shows the colour without it.
    createColorField({ ...switchColorContracts.trackColorTrue, label: 'track_color_true' }),
    createColorField({ ...switchColorContracts.trackColorFalse, label: 'track_color_false' }),
    // Legacy single track colour, read by both track contracts as their fallback field (stored data
    // is never rewritten). Shown only while set, so it can be seen and removed with the trash;
    // vis-2 evaluates `hidden` against the raw stored data. Visible, its swatch shows the stored
    // value; `primary` names the colour of the checked track should a stored value be no colour.
    createColorField({
        name: 'trackColor',
        label: 'track_color',
        fallbackFields: [],
        terminal: 'primary',
        hidden: '!data.trackColor',
    }),
];

export default switchFields;
