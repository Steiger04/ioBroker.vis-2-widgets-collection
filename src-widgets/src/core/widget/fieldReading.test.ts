/**
 * The field reading of a widget class: what the widget data's entry reads from its fields, built
 * once for `Generic` and the preview alike.
 *
 * @module core/widget/fieldReading.test
 * @remarks
 * Seam: the pure function over a stand-in widget class (its static `getWidgetInfo()` and, for a
 * list type, `dataPickFieldsOf`). Observed: the rules, the reading and the frame keys it returns.
 */
import { describe, expect, it } from 'vitest';

import type { RxWidgetInfo } from '@iobroker/types-vis-2';

import { fieldReadingOf } from './fieldReading';
import type { DataPickFields } from '@/core/fields/pickedWidgetData';

/** A stand-in widget class over the given attribute groups, counting its `getWidgetInfo()` calls. */
const widgetClassOf = (
    visAttrs: RxWidgetInfo['visAttrs'],
    dataPickFieldsOf?: DataPickFields,
): { getWidgetInfo(): RxWidgetInfo; dataPickFieldsOf?: DataPickFields; infoReads: number } => {
    const widgetClass = {
        infoReads: 0,
        getWidgetInfo(): RxWidgetInfo {
            widgetClass.infoReads += 1;
            return { id: 'tplStandIn', visSet: 'set', visName: 'Stand-in', visAttrs } as RxWidgetInfo;
        },
        ...(dataPickFieldsOf ? { dataPickFieldsOf } : {}),
    };
    return widgetClass;
};

const VIS_ATTRS = [
    {
        name: 'common',
        fields: [
            { name: 'oid', type: 'id', allowedTypes: ['state'] },
            { name: 'title', type: 'text', default: 'Hello' },
            { name: 'size', type: 'select', options: ['small', 'large'], default: 'small' },
            { name: 'noCard', type: 'checkbox' },
            { name: 'basePadding', type: 'number' },
        ],
    },
] as unknown as RxWidgetInfo['visAttrs'];

describe('fieldReadingOf', () => {
    it('reads the rules, the id fields with the shared pick, the defaults and the frame keys of the class', () => {
        const { rules, reading, frameKeys } = fieldReadingOf(widgetClassOf(VIS_ATTRS));

        expect(rules.named.get('size')).toEqual({ options: ['small', 'large'] });
        expect(reading.oidPickFields).toEqual([{ name: 'oid', allowedTypes: ['state'], inventRange: true }]);
        expect([...reading.defaults]).toEqual([
            ['title', 'Hello'],
            ['size', 'small'],
        ]);
        expect(frameKeys).toEqual(['noCard', 'basePadding']);
    });

    it('hands on the id fields a list type builds from its data, and none for a class without them', () => {
        const dataPickFieldsOf: DataPickFields = () => [];

        expect(fieldReadingOf(widgetClassOf(VIS_ATTRS, dataPickFieldsOf)).reading.dataPickFieldsOf).toBe(
            dataPickFieldsOf,
        );
        expect('dataPickFieldsOf' in fieldReadingOf(widgetClassOf(VIS_ATTRS)).reading).toBe(false);
    });

    it('reads a class without attribute groups as no fields', () => {
        const { reading, frameKeys } = fieldReadingOf(widgetClassOf(undefined as never));

        expect(reading.oidPickFields).toEqual([]);
        expect(reading.defaults.size).toBe(0);
        expect(frameKeys).toEqual([]);
    });

    it('reads a class once and answers its later calls with the same reading', () => {
        const widgetClass = widgetClassOf(VIS_ATTRS);

        const first = fieldReadingOf(widgetClass);

        expect(fieldReadingOf(widgetClass)).toBe(first);
        expect(widgetClass.infoReads).toBe(1);
    });
});
