/**
 * The palette set of the date-and-time types (ADR-0118 addendum).
 *
 * @module widgets/families/datetime/shared/datetimeSet
 * @remarks
 * As the heating's set (`widgets/families/heating/shared/heatingSet`): every type of the family spreads
 * {@link DATETIME_SET} into its `getWidgetInfo()`. The set id is stored as `widgetSet` of every placed
 * widget, keys the family's `common.visWidgets` entry in io-package.json and never changes after the
 * first release; a registry test binds the set, the entry and the types together.
 */
export const DATETIME_SET = {
    visSet: 'vis-2-widgets-collection-datetime',
    visSetLabel: 'widgets_collection_datetime',
    visSetColor: '#0C0A43',
} as const;
