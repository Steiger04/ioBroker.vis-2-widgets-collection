/**
 * The Terminquelle of a widget: the list its appointments come from, and beside it the Feiertag.
 *
 * @module widgets/families/datetime/shared/appointmentSource
 */
import { createContext, useContext } from 'react';

import type { Appointment } from './appointments';
import type { HolidayValues } from './holiday';
import type { Reported } from '@/widgets/families/shared/missing';

/** The appointments of a widget. */
export interface AppointmentSource {
    /** Whether the user has chosen a list. */
    readonly chosen: boolean;
    /** Every appointment in it, also those that are over; nothing while it is awaited or missing. */
    readonly appointments: Reported<readonly Appointment[]>;
    /** When the list was last written, in ms. */
    readonly written?: number;
    /** Whether the user has set a holiday: the next one, or today's. */
    readonly holidayChosen: boolean;
    /** What its data points hold; nothing while it is awaited or not set. */
    readonly holiday?: HolidayValues;
}

/** The Terminquelle, as `widgets/families/datetime/shared/WidgetAppointments` settles it. */
export const AppointmentsContext = createContext<AppointmentSource>({
    chosen: false,
    appointments: null,
    holidayChosen: false,
});

/** The Terminquelle of the widget. */
export const useAppointments = (): AppointmentSource => useContext(AppointmentsContext);
