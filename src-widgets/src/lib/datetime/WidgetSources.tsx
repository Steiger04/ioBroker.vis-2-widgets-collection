/**
 * Everything a widget of the date-and-time family reads, for all of it: the class of a type stands it around
 * its body.
 *
 * @module lib/datetime/WidgetSources
 */
import type { PropsWithChildren, ReactElement } from 'react';

import { ReportingWidgetContext } from './panelReport';
import WidgetAppointments from './WidgetAppointments';
import WidgetLocation from './WidgetLocation';
import WidgetTime from './WidgetTime';

/** Props of {@link WidgetSources}. */
interface WidgetSourcesProps {
    /** The widget's data as the project stores it, its bindings unresolved. */
    readonly stored: Readonly<Record<string, unknown>>;
    /** ioBroker's system settings; the host reads them once, when the page loads. */
    readonly system: { readonly latitude?: unknown; readonly longitude?: unknown } | undefined;
    /** The id of the widget while it is being edited: then it tells its panel what holds. */
    readonly edited?: string;
}

/**
 * The time, the Standort, the appointments and the holiday of a widget, for its contents.
 *
 * @param props - Component props.
 * @param props.stored - The stored data.
 * @param props.system - The system settings.
 * @param props.edited - The id of a widget being edited.
 * @param props.children - The widget.
 * @returns The widget.
 */
export default function WidgetSources({
    stored,
    system,
    edited,
    children,
}: PropsWithChildren<WidgetSourcesProps>): ReactElement {
    return (
        <ReportingWidgetContext.Provider value={edited}>
            <WidgetTime stored={stored}>
                <WidgetLocation
                    stored={stored}
                    system={system}
                >
                    <WidgetAppointments stored={stored}>{children}</WidgetAppointments>
                </WidgetLocation>
            </WidgetTime>
        </ReportingWidgetContext.Provider>
    );
}
