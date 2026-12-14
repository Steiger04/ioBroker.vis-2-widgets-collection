/**
 * What the widget data's entry reads from a widget class's fields: built here once, for `Generic`
 * and the preview alike, so a new reading key is entered at one place.
 *
 * @module core/widget/fieldReading
 * @remarks
 * The Lese-Naht (ADR-0114, ADR-0117) reads the widget data from the field definitions of the
 * widget's own static `getWidgetInfo()`: the Rückfall-Regel's field rules (`core/util/usableWidgetData`),
 * the id fields with the shared pick and the defaults of the unset keys (`core/fields/pickedWidgetData`,
 * `core/util/fieldDefaults`), and the frame settings the widget offers (`core/theme/widgetFrame`). `Generic`
 * reads all of it; the preview hands the provider only the reading, its scenes render the stored
 * data as given.
 */
import type { RxWidgetInfo } from '@iobroker/types-vis-2';

import { fieldDefaultsOf } from '@/core/util/fieldDefaults';
import { oidPickFieldsOf } from '@/core/fields/pickedWidgetData';
import { fieldRulesOf } from '@/core/util/usableWidgetData';
import { widgetFrameKeysOf } from '@/core/theme/widgetFrame';

import type { DataPickFields, WidgetDataReading } from '@/core/fields/pickedWidgetData';
import type { FieldRules } from '@/core/util/usableWidgetData';
import type { WidgetFrameKey } from '@/core/theme/widgetFrame';

/**
 * A widget class as far as its field reading is concerned: its static declaration, and the id
 * fields it builds from its data (a list type's numbered fields up to its counter, ADR-0121
 * Nachtrag 2026-11-28), if it builds any.
 */
export interface FieldReadingClass {
    getWidgetInfo(): RxWidgetInfo;
    dataPickFieldsOf?: DataPickFields;
}

/** What the widget data's entry reads from a widget class's fields. */
export interface FieldReading {
    /** The field rules of the Rückfall-Regel (core/util/usableWidgetData). */
    rules: FieldRules;
    /** The id fields with the shared pick and the defaults of the unset keys (core/fields/pickedWidgetData). */
    reading: WidgetDataReading;
    /** The frame settings the widget offers, read by the provider's frame stage (core/theme/widgetFrame). */
    frameKeys: readonly WidgetFrameKey[];
}

/** The field reading of each widget class, read once from its static `getWidgetInfo()`. */
const fieldReadingByClass = new WeakMap<FieldReadingClass, FieldReading>();

/**
 * The field reading of a widget class, built on first use.
 *
 * @param widgetClass - The widget class (its static side).
 */
export const fieldReadingOf = (widgetClass: FieldReadingClass): FieldReading => {
    let fieldReading = fieldReadingByClass.get(widgetClass);
    if (!fieldReading) {
        const visAttrs = widgetClass.getWidgetInfo().visAttrs ?? [];
        fieldReading = {
            rules: fieldRulesOf(visAttrs),
            reading: {
                oidPickFields: oidPickFieldsOf(visAttrs),
                defaults: fieldDefaultsOf(visAttrs),
                ...(widgetClass.dataPickFieldsOf ? { dataPickFieldsOf: widgetClass.dataPickFieldsOf } : {}),
            },
            frameKeys: widgetFrameKeysOf(visAttrs),
        };
        fieldReadingByClass.set(widgetClass, fieldReading);
    }
    return fieldReading;
};
