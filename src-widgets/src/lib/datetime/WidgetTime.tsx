/**
 * Settles which time a widget of the date-and-time family shows, for everything in it (ADR-0129).
 *
 * @module lib/datetime/WidgetTime
 * @remarks
 * Stands around the whole widget, so its frame, its parts and its Mini-Dialog share one “now”
 * (`lib/datetime/now`). A zone the browser does not know, a bound one without a value, or a server that has
 * not answered yet gives no time, never the device's: nobody could tell that it is wrong.
 */
import { useContext, type PropsWithChildren, type ReactElement } from 'react';

import { CollectionContext } from '../../components/CollectionProvider';
import type { CollectionContextProps } from '../../types';
import type { DateTimeClockFieldsRxData } from '../../types/field-definitions/date-time-fields';
import { translate } from '../translate';
import { isNotSet, isWithoutValue, useReported } from './missing';
import { ClockDifferenceContext, DEVICE_ZONE, ZoneContext } from './now';
import { useTellPanel } from './panelReport';
import { useClockDifference, useServerSilence } from './serverClock';
import { isZone } from './zones';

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
    const difference = useClockDifference(byServer);
    const isServerSilent = useServerSilence(byServer);
    const chosen = isZone(zeitzone) ? zeitzone : undefined;
    const settled = isNotSet(zeitzone, stored.zeitzone) ? DEVICE_ZONE : chosen;
    const zone = useReported(difference === undefined ? undefined : settled);
    const isZoneMissing = useReported(settled) === null;
    const isServerMissing = useReported(difference) === null;
    useTellPanel('zeitzone', isZoneMissing && zoneNote(zeitzone));
    useTellPanel(
        'zeitquelle',
        isServerMissing
            ? translate('datetime_ausfall_server_ohne_zeit')
            : isServerSilent && difference !== undefined && translate('datetime_ausfall_server'),
    );

    return (
        <ClockDifferenceContext.Provider value={difference ?? 0}>
            <ZoneContext.Provider value={zone}>{children}</ZoneContext.Provider>
        </ClockDifferenceContext.Provider>
    );
}
