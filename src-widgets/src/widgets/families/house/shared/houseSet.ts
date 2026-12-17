/**
 * The palette set of the house types (ADR-0118 addendum, ADR-0147).
 *
 * @module widgets/families/house/shared/houseSet
 * @remarks
 * Set id, label key and colour in one place: every house type spreads {@link HOUSE_SET} into its
 * `getWidgetInfo()`. The set id is stored as `widgetSet` of every placed widget and keys the family's
 * `common.visWidgets` entry in io-package.json; a registry test binds both to the module roster. It never
 * changes after the first release; the colour and the adapter icon (no `visSetIcon`) are the collection set's.
 */
export const HOUSE_SET = {
    visSet: 'vis-2-widgets-collection-house',
    visSetLabel: 'widgets_collection_house',
    visSetColor: '#0C0A43',
} as const;
