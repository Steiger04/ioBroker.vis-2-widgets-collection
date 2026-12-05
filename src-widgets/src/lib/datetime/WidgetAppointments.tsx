/**
 * Reads the Terminquelle of a widget of the date-and-time family, for everything in it (ADR-0130).
 *
 * @module lib/datetime/WidgetAppointments
 * @remarks
 * Stands around the whole widget, as `lib/datetime/WidgetTime` does.
 */
import { useContext, useMemo, type PropsWithChildren, type ReactElement } from 'react';

import { CollectionContext } from '../../components/CollectionProvider';
import type { DateTimeDayViewCollectionContextProps } from '../../types';
import { readAppointments } from './appointments';
import { AppointmentsContext } from './appointmentSource';
import { isNotSet, useReported } from './missing';

/** Props of {@link WidgetAppointments}. */
interface WidgetAppointmentsProps {
    /** The widget's data as the project stores it, its bindings unresolved. */
    readonly stored: Readonly<Record<string, unknown>>;
}

/**
 * The appointments of a widget, for its contents.
 *
 * @param props - Component props.
 * @param props.stored - The stored data.
 * @param props.children - The widget.
 * @returns The widget.
 */
export default function WidgetAppointments({
    stored,
    children,
}: PropsWithChildren<WidgetAppointmentsProps>): ReactElement {
    const { widget, values } = useContext(CollectionContext) as DateTimeDayViewCollectionContextProps;
    const { termine } = widget.data;
    const chosen = !isNotSet(termine, stored.termine);
    const list: unknown = chosen ? values[`${termine}.val`] : undefined;
    const written = values[`${termine}.ts`] as number | undefined;
    const appointments = useReported(useMemo(() => readAppointments(list), [list]));
    const source = useMemo(() => ({ chosen, appointments, written }), [chosen, appointments, written]);

    return <AppointmentsContext.Provider value={source}>{children}</AppointmentsContext.Provider>;
}
