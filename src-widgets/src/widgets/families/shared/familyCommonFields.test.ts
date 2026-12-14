/**
 * The core fields of the heating and date-and-time types: what the frame never reads is hidden, the
 * geometry stays offered as in every Collection widget.
 *
 * @module widgets/families/shared/familyCommonFields.test
 */
import { describe, expect, it } from 'vitest';

import commonFields from '@/core/fields/commonFields';
import { familyCommonFields, INERT_FAMILY_COMMON_FIELDS } from './familyCommonFields';

import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

/** Whether the field shows in the attribute panel for the given widget data. */
const shows = (field: RxWidgetInfoAttributesField, data: Record<string, unknown> = {}): boolean => {
    const { hidden } = field as { hidden?: unknown };
    if (typeof hidden === 'function') {
        return !(hidden as (data: Record<string, unknown>) => boolean)(data);
    }
    if (typeof hidden === 'string') {
        // vis-2 evaluates the string over `data`.
        return !new Function('data', `return ${hidden};`)(data);
    }
    return !hidden;
};

const fieldNamed = (name: string): RxWidgetInfoAttributesField =>
    familyCommonFields().find(field => field.name === name)!;

/** The geometry section divider: the custom field right before `square`. */
const geometryDivider = (): RxWidgetInfoAttributesField => {
    const fields = familyCommonFields();
    return fields[fields.findIndex(field => field.name === 'square') - 1];
};

describe('familyCommonFields', () => {
    it('declares every core field, so stored values stay', () => {
        expect(familyCommonFields().map(field => field.name)).toEqual(commonFields().map(field => field.name));
    });

    // The full list drops alias and value itself (commonFields, `allFields`).
    const declaredInert = [...INERT_FAMILY_COMMON_FIELDS].filter(name =>
        familyCommonFields().some(field => field.name === name),
    );

    it.each(declaredInert)('hides %s, which the frame never reads', name => {
        expect(shows(fieldNamed(name))).toBe(false);
    });

    it.each(['square', 'ellipse', 'circle'])('offers the geometry %s', name => {
        expect(shows(fieldNamed(name))).toBe(true);
    });

    it('shows the geometry section with its divider', () => {
        expect(shows(geometryDivider())).toBe(true);
    });

    it('keeps the geometry choices exclusive, as in every Collection widget', () => {
        expect(shows(fieldNamed('square'), { circle: true })).toBe(false);
        expect(shows(fieldNamed('circle'), { square: true })).toBe(false);
    });
});
