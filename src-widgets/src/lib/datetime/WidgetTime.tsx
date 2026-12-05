/**
 * Settles which time a widget of the date-and-time family shows, for everything in it (ADR-0129).
 *
 * @module lib/datetime/WidgetTime
 * @remarks
 * Stands around the whole widget, so its frame, its parts and its Mini-Dialog share one “now”
 * (`lib/datetime/now`). A zone the browser does not know, a bound one without a value, or a server that has
 * not answered yet gives no time, never the device's: nobody could tell that it is wrong.
 *
 * Time and zone are told apart: the clock difference goes for every zone in the widget, so a line that shows
 * the zone of its Ort (`lib/datetime/zoneSetting`) has a time exactly when the widget has one, and goes by the
 * same beat. The widget's zone is settled by the same rule as an Ort's.
 */
import { useContext, type PropsWithChildren, type ReactElement } from 'react';

import { CollectionContext } from '../../components/CollectionProvider';
import type { CollectionContextProps } from '../../types';
import type { DateTimeClockFieldsRxData } from '../../types/field-definitions/date-time-fields';
import { translate } from '../translate';
import { isWithoutValue, useReported } from './missing';
import { ClockDifferenceContext, DEVICE_ZONE, ZoneContext } from './now';
import { useTellPanel } from './panelReport';
import { useClockDifference, useServerSilence } from './serverClock';
import { settleZone } from './zoneSetting';

/** Props of {@link WidgetTime}. */
interface WidgetTimeProps {
    /** The widget's data as the project stores it, its bindings unresolved. */
    readonly stored: Readonly<Record<string, unknown>>;
}

/** Why a zone cannot be used. */
const zoneNote = (zone: unknown): string =>
    isWithoutValue(zone)
        ? translate('datetime_ausfall_zone_bindung')
        : translate('datetime_ausfall_zone', String(zone));

/**
 * The time of a widget, for its contents.
 *
 * @param props - Component props.
 * @param props.stored - The stored data.
 * @param props.children - The widget.
 * @returns The widget.
 */
export default function WidgetTime({ stored, children }: PropsWithChildren<WidgetTimeProps>): ReactElement {
    const { zeitzone, zeitquelle } = (
        useContext(CollectionContext) as CollectionContextProps<DateTimeClockFieldsRxData>
    ).widget.data;
    const byServer = zeitquelle === 'server';
    const difference = useReported(useClockDifference(byServer));
    const isServerSilent = useServerSilence(byServer);
    // Only the widget's zone can be bound, so only it waits for its value.
    const zone = useReported(settleZone(zeitzone, stored.zeitzone, DEVICE_ZONE) ?? undefined);
    useTellPanel('zeitzone', zone === null && zoneNote(zeitzone));
    useTellPanel(
        'zeitquelle',
        difference === null
            ? translate('datetime_ausfall_server_ohne_zeit')
            : isServerSilent && difference !== undefined && translate('datetime_ausfall_server'),
    );

    return (
        <ClockDifferenceContext.Provider value={difference}>
            <ZoneContext.Provider value={zone}>{children}</ZoneContext.Provider>
        </ClockDifferenceContext.Provider>
    );
}
