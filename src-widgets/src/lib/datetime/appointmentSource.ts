/**
 * The Terminquelle of a widget: the list its appointments come from.
 *
 * @module lib/datetime/appointmentSource
 */
import { createContext, useContext } from 'react';

import type { Appointment } from './appointments';
import type { Reported } from './missing';

/** The appointments of a widget. */
export interface AppointmentSource {
    /** Whether the user has chosen a list. */
    readonly chosen: boolean;
    /** Every appointment in it, also those that are over; nothing while it is awaited or missing. */
    readonly appointments: Reported<readonly Appointment[]>;
    /** When the list was last written, in ms. */
    readonly written?: number;
}

/** The Terminquelle, as `lib/datetime/WidgetAppointments` settles it. */
export const AppointmentsContext = createContext<AppointmentSource>({ chosen: false, appointments: null });

/** The Terminquelle of the widget. */
export const useAppointments = (): AppointmentSource => useContext(AppointmentsContext);
