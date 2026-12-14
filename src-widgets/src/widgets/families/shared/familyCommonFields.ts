/**
 * The core fields of a type that draws its head row and values in its own content: `commonFields()`
 * with the fields its frame never reads hidden (ADR-0123 Nr. 3–4).
 *
 * @module widgets/families/shared/familyCommonFields
 * @remarks
 * Such a type draws everything it shows in the content; the frame keeps its general lines `header`
 * and `footer` (with their sizes, empty by default) and the eight frame settings, and draws the card.
 * What the frame would read beyond that has no consumer:
 * - the icon block and the corner-icon switch `noHeaderIcon` — no corner icon
 *   (`CollectionBase` with `cornerIcon={false}`);
 * - alias, value and value size — the type's main value is no `oid`, so the frame shows no value text.
 *
 * The geometry square / ellipse / circle stays offered, as in every Collection widget: square hands
 * the size stages a square Content-Box, and under circle and ellipse the frame publishes the
 * Rundungseinzug next to the box (`useContentBox`), which the size stages keep — the content plans
 * for the rectangle inside the round clip and loses no line to it.
 *
 * The ECharts pattern (`EchartsCollectionWidget`): hidden, not removed, so the fields stay declared
 * (all eight frame settings among them) and stored values stay in the widget data untouched; a
 * section divider is hidden with its section when every field of the section is inert.
 */
import commonFields from '@/core/fields/commonFields';

import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

/** The core fields the type's frame never reads. */
export const INERT_FAMILY_COMMON_FIELDS: ReadonlySet<string> = new Set([
    'icon',
    'iconSmall',
    'iconSize',
    'enableIconColorMask',
    'iconColor',
    'iconXOffset',
    'iconYOffset',
    'noHeaderIcon',
    'alias',
    'value',
    'valueSize',
]);

/** `hidden` callback of an inert core field: hidden in every widget state (vis-2 calls it with the widget data). */
const HIDDEN_IN_EVERY_STATE = (): boolean => true;

/** A core-block section divider: a custom field without a data name (or the `allFieldsDivider` rule). */
const isSectionDivider = (field: RxWidgetInfoAttributesField): boolean =>
    'type' in field && field.type === 'custom' && (field.name === undefined || field.name === 'allFieldsDivider');

/** Whether a field is one of {@link INERT_FAMILY_COMMON_FIELDS}. */
const isInert = (field: RxWidgetInfoAttributesField): boolean =>
    field.name !== undefined && INERT_FAMILY_COMMON_FIELDS.has(field.name);

/**
 * Builds the core fields of the type.
 *
 * @returns `commonFields()` with the inert fields and their wholly inert sections hidden.
 */
export function familyCommonFields(): RxWidgetInfoAttributesField[] {
    const fields = commonFields() as RxWidgetInfoAttributesField[];

    return fields.map((field, index) => {
        if (isInert(field)) {
            return { ...field, hidden: HIDDEN_IN_EVERY_STATE };
        }
        if (isSectionDivider(field)) {
            const next = fields.slice(index + 1);
            const end = next.findIndex(isSectionDivider);
            const section = end === -1 ? next : next.slice(0, end);
            if (section.length > 0 && section.every(isInert)) {
                return { ...field, hidden: HIDDEN_IN_EVERY_STATE };
            }
        }
        return field;
    });
}
