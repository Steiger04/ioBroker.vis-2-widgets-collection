/**
 * Everything a widget of the date-and-time family reads, for all of it: the class of a type stands it around
 * its body.
 *
 * @module lib/datetime/WidgetSources
 * @remarks
 * Every type reads the time (ADR-0129). The Standort and the Terminquelle it reads only when it names them
 * ({@link NamedSources}), the way a type hands its deviation in (ADR-0122): one it does not name is neither read
 * nor told to the panel.
 */
import type { PropsWithChildren, ReactElement, ReactNode } from 'react';

import { ReportingWidgetContext } from './panelReport';
import WidgetAppointments from './WidgetAppointments';
import WidgetLocation, { type LocationNaming } from './WidgetLocation';
import WidgetTime from './WidgetTime';

/**
 * The sources a type reads beside the time.
 *
 * @template TData - The data of the type.
 */
export interface NamedSources<TData> {
    /** The Standort: only a type that shows a sun has one. */
    readonly location?: LocationNaming<TData>;
    /** The Terminquelle and the Feiertag. */
    readonly appointments?: boolean;
}

/** Props of {@link WidgetSources}. */
interface WidgetSourcesProps<TData> extends NamedSources<TData> {
    /** The widget's data as the project stores it, its bindings unresolved. */
    readonly stored: Readonly<Record<string, unknown>>;
    /** ioBroker's system settings; the host reads them once, when the page loads. */
    readonly system: { readonly latitude?: unknown; readonly longitude?: unknown } | undefined;
    /** The id of the widget while it is being edited: then it tells its panel what holds. */
    readonly edited?: string;
}

/**
 * The time of a widget and the sources its type names, for its contents.
 *
 * @template TData - The data of the type.
 * @param props - Component props.
 * @param props.stored - The stored data.
 * @param props.system - The system settings.
 * @param props.edited - The id of a widget being edited.
 * @param props.location - The Standort, if the type names it.
 * @param props.appointments - Whether the type names the appointments and the holiday.
 * @param props.children - The widget.
 * @returns The widget.
 */
export default function WidgetSources<TData>({
    stored,
    system,
    edited,
    location,
    appointments,
    children,
}: PropsWithChildren<WidgetSourcesProps<TData>>): ReactElement {
    let named: ReactNode = children;
    if (appointments) {
        named = <WidgetAppointments stored={stored}>{named}</WidgetAppointments>;
    }
    if (location) {
        named = (
            <WidgetLocation
                stored={stored}
                system={system}
                naming={location}
            >
                {named}
            </WidgetLocation>
        );
    }

    return (
        <ReportingWidgetContext.Provider value={edited}>
            <WidgetTime stored={stored}>{named}</WidgetTime>
        </ReportingWidgetContext.Provider>
    );
}
