/**
 * The start size of the Tagesblick reads its settings the way the widget reads them: from the defaults of its
 * field definitions, with no copy of them (ADR-0114).
 *
 * @module DateTimeDayViewCollectionWidget/startSize.test
 * @remarks
 * A default is changed where it is defined, the field definitions; the class is loaded anew with it.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import type * as AppointmentFieldsModule from '../lib/datetime/appointmentFields';
import type { MeasuredBox } from '../lib/widgetFamily/stageRule';
import type * as DayViewSunFieldsModule from '../lib/datetime/dayViewSunFields';

import type { ExtendedField } from '../types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

type Fields = (RxWidgetInfoAttributesField | ExtendedField)[];

/** The start size of the class as it loads now. */
const startSize = async (): Promise<MeasuredBox> => {
    const { default: widget } = await import('./DateTimeDayViewCollectionWidget');
    return widget.startArrangement.size;
};

/** The fields of a module with one default changed. */
const withDefault = (fields: Fields, name: string, value: unknown): Fields =>
    fields.map(field => (field.name === name ? ({ ...field, default: value } as typeof field) : field));

afterEach(() => {
    vi.doUnmock('../lib/datetime/dayViewSunFields');
    vi.doUnmock('../lib/datetime/appointmentFields');
    vi.resetModules();
});

describe('the start size', () => {
    it('follows the default Sonnendarstellung', async () => {
        const standard = await startSize();
        vi.resetModules();
        vi.doMock('../lib/datetime/dayViewSunFields', async original => {
            const module = await original<typeof DayViewSunFieldsModule>();
            return {
                ...module,
                dayViewSunFields: () => withDefault(module.dayViewSunFields(), 'sonnendarstellung', 'keine'),
            };
        });

        const withoutSun = await startSize();

        expect(withoutSun.width).toBe(standard.width);
        expect(withoutSun.height).toBeLessThan(standard.height);
    });

    it('follows the default number of appointments', async () => {
        const standard = await startSize();
        vi.resetModules();
        vi.doMock('../lib/datetime/appointmentFields', async original => {
            const module = await original<typeof AppointmentFieldsModule>();
            return {
                ...module,
                appointmentFields: () => withDefault(module.appointmentFields(), 'termineAnzahl', 1),
            };
        });

        const fewer = await startSize();

        expect(fewer.height).toBeLessThan(standard.height);
    });
});
