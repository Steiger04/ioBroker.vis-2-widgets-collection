/**
 * The panel group „Sonne“: its fields, and the Standort the widget on the canvas reports.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/dayViewSunFields.test
 */
import '@/testing/hostWidgetClass';

import { act, type ReactElement } from 'react';
import { createTheme } from '@mui/material';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { mountDayView } from '@/testing/dayViewScene';
import { setDeviceClock } from '@/testing/deviceClock';
import { renderComponent } from '@/testing/testHarness';
import { dayViewSunFields } from './dayViewSunFields';

beforeEach(() => setDeviceClock());

/** A field as vis-2 reads it. */
interface Field {
    name: string;
    hidden?: (data: object) => boolean;
    error?: (data: object) => boolean;
    component: (field: unknown, data: unknown, onDataChange: unknown, props: unknown) => ReactElement;
}

const FIELDS = dayViewSunFields() as unknown as Field[];
const fieldOf = (name: string): Field => FIELDS.find(field => field.name === name) as Field;

describe('the fields of the Standort', () => {
    it.each([
        ['tageskurve', true],
        [undefined, true],
        ['{sun.view}', true],
        ['keine', false],
    ])('are there for a sonnendarstellung of %s: %s', (sonnendarstellung, shown) => {
        for (const name of ['standortBreite', 'standortLaenge', 'standort:gilt']) {
            expect(fieldOf(name).hidden?.({ sonnendarstellung }), name).toBe(!shown);
        }
    });

    it.each([
        [undefined, false],
        ['', false],
        ['52.52', false],
        ['-33,87', false],
        [0, false],
        ['{gps.lat}', false],
        ['Berlin', true],
        ['91', true],
        [-90.5, true],
    ])('mark a latitude of %s that cannot be used: %s', (standortBreite, marked) => {
        expect(fieldOf('standortBreite').error?.({ standortBreite })).toBe(marked);
    });

    it('are both marked at 0/0, which is no place', () => {
        const marked = (data: object): unknown[] =>
            ['standortBreite', 'standortLaenge'].map(name => fieldOf(name).error?.(data));

        expect(marked({ standortBreite: '0', standortLaenge: 0 })).toEqual([true, true]);
        expect(marked({ standortBreite: '0', standortLaenge: '9.5' })).toEqual([false, false]);
        expect(marked({ standortBreite: '0', standortLaenge: '{gps.lon}' })).toEqual([false, false]);
    });

    it('know how far a longitude goes', () => {
        const { error } = fieldOf('standortLaenge');

        expect([error?.({ standortLaenge: '179' }), error?.({ standortLaenge: '181' })]).toEqual([false, true]);
    });
});

describe('the note that the time stays in the zone of the device', () => {
    it.each([
        [{ standortBreite: '52', standortLaenge: '13' }, true],
        [{ standortBreite: '{gps.lat}', standortLaenge: '{gps.lon}' }, true],
        [{}, false],
        [{ standortBreite: '52', standortLaenge: '13', zeitzone: 'UTC' }, false],
        [{ standortBreite: '52', standortLaenge: '13', sonnendarstellung: 'keine' }, false],
    ])('is there for %o: %s', (data, shown) => {
        expect(fieldOf('standort:zone').hidden?.(data)).toBe(!shown);
    });
});

describe('the Standort that holds', () => {
    /** What the panel says, with the given widgets selected. */
    const panel = (selectedWidgets: string[] = ['w000001']): { text: () => string } => {
        const field = fieldOf('standort:gilt');
        const props = { context: { theme: createTheme() }, selectedWidgets };
        const { container } = renderComponent(() => field.component(field, {}, vi.fn(), props), {});
        return { text: () => container.textContent };
    };
    const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

    it('is told by the widget, with where it comes from, and follows it', async () => {
        const { text } = panel();
        expect(text()).toBe('');

        const { update } = await mountDayView({ editMode: true });
        expect(text()).toBe('52.52, 13.405datetime_standort_von_system');

        await update({ system: {} });
        expect(text()).toBe('datetime_standort_keiner');
    });

    it('names the widget’s own, also a bound one', async () => {
        await mountDayView({
            editMode: true,
            data: { standortBreite: '-33,87', standortLaenge: '151.21' },
            stored: { standortBreite: '{gps.lat}', standortLaenge: '{gps.lon}' },
        });

        expect(panel().text()).toBe('-33.87, 151.21datetime_standort_von_widget');
    });

    it('says nothing while one types, then that none holds', async () => {
        await mountDayView({ editMode: true, data: { standortBreite: '52.52' } });
        const { text } = panel();
        expect(text()).toBe('');

        pass(5000);
        expect(text()).toBe('datetime_standort_keiner');
    });

    it('is not claimed for several widgets, nor by one that is not being edited', async () => {
        await mountDayView({ editMode: true });
        expect(panel(['w000001', 'w000002']).text()).toBe('');

        const { update } = await mountDayView({ editMode: true });
        await update({ editMode: false });
        expect(panel().text()).toBe('');
    });
});
