/**
 * The sources of a widget of the family: the time for every type, the Standort and the appointments only for a
 * type that names them.
 *
 * @module lib/datetime/WidgetSources.test
 */
import { act, type ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CollectionContext } from '../../components/CollectionProvider';
import { APPOINTMENTS_ID } from '../testing/calendarSource';
import { setDeviceClock } from '../testing/deviceClock';
import { panelNote } from '../testing/panelNote';
import { reportedStates } from '../testing/reportedStates';
import { renderComponent } from '../testing/testHarness';
import { useAppointments, type AppointmentSource } from './appointmentSource';
import { noteField } from './PanelNote';
import WidgetSources, { type NamedSources } from './WidgetSources';

import type { AllCollectionContextProps } from '../../types';

beforeEach(() => setDeviceClock());

const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

/** The notes of the sources, as the panel shows them beside their fields. */
const noteOn = (about: 'standort' | 'termine'): (() => string | undefined) =>
    panelNote({ getWidgetInfo: () => ({ visAttrs: [{ fields: [noteField(about)] }] }) }, about);

/** The widget beneath the sources: it writes down what it reads of the appointments. */
const Probe = (): ReactElement => <output>{JSON.stringify(useAppointments())}</output>;

/**
 * The sources a type names, around a widget on the canvas of the editor; ioBroker has no Standort.
 *
 * @returns What the widget reads of the appointments.
 */
function mountSources<TData>(
    named: NamedSources<TData>,
    data: Record<string, unknown>,
    values: Record<string, unknown>,
): () => AppointmentSource {
    const context = { widget: { data }, values, lang: 'de' } as unknown as AllCollectionContextProps;
    const { container } = renderComponent(
        (): ReactElement => (
            <CollectionContext.Provider value={context}>
                <WidgetSources
                    stored={data}
                    system={{}}
                    edited="w000001"
                    {...named}
                >
                    <Probe />
                </WidgetSources>
            </CollectionContext.Provider>
        ),
        {},
    );
    return () => JSON.parse(container.textContent) as AppointmentSource;
}

describe('the Standort', () => {
    it('is not missed by a type that shows no sun', async () => {
        const note = noteOn('standort');
        mountSources({ location: { showsSun: () => false } }, {}, {});
        await pass(5000);

        expect(note()).toBeUndefined();
    });

    it('is missed by a type that shows one, once it counts as missing', async () => {
        const note = noteOn('standort');
        mountSources({ location: { showsSun: () => true } }, {}, {});
        await pass(4999);
        expect(note()).toBeUndefined();

        await pass(1);
        expect(note()).toBe('datetime_ausfall_standort_fehlt');
    });

    it('follows the data of the widget in whether it shows a sun', async () => {
        const note = noteOn('standort');
        mountSources(
            { location: { showsSun: (data: { sonne?: string }) => data.sonne === 'ja' } },
            { sonne: 'ja' },
            {},
        );
        await pass(5000);

        expect(note()).toBe('datetime_ausfall_standort_fehlt');
    });

    it('is not missed by a type that does not name it', async () => {
        const note = noteOn('standort');
        mountSources({ appointments: true }, {}, {});
        await pass(5000);

        expect(note()).toBeUndefined();
    });
});

describe('the appointments', () => {
    const data = { termine: APPOINTMENTS_ID };
    const values = reportedStates({ [APPOINTMENTS_ID]: '{"a":1}' });

    it('are read and judged for a type that names them', async () => {
        const note = noteOn('termine');
        const read = mountSources({ appointments: true }, data, values);
        await pass(5000);

        expect(read().chosen).toBe(true);
        expect(note()).toBe('datetime_ausfall_termine_keine_liste');
    });

    it('are neither read nor judged for a type that does not name them', async () => {
        const note = noteOn('termine');
        const read = mountSources({ location: { showsSun: () => true } }, data, values);
        await pass(5000);

        expect(read()).toEqual({ chosen: false, appointments: null, holidayChosen: false });
        expect(note()).toBeUndefined();
    });
});
