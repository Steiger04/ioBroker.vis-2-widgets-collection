/**
 * Settles which time a widget of the date-and-time family shows, for everything in it (ADR-0129).
 *
 * @module widgets/families/datetime/shared/WidgetTime
 * @remarks
 * Stands around the whole widget, so its frame, its parts and its Mini-Dialog share one “now”
 * (`widgets/families/shared/now`). A zone the browser does not know, a bound one without a value, or a server that has
 * not answered yet gives no time, never the device's: nobody could tell that it is wrong.
 *
 * Time and zone are told apart: the clock difference goes for every zone in the widget, so a line that shows
 * the zone of its Ort (`widgets/families/datetime/shared/zoneSetting`) has a time exactly when the widget has one, and goes by the
 * same beat. The widget's zone is settled by the same rule as an Ort's.
 */
import { useContext, type PropsWithChildren, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import type { CollectionContextProps } from '@/types';
import type { DateTimeClockFieldsRxData } from '@/types/field-definitions/date-time-fields';
import { translate } from '@/core/util/translate';
import { isWithoutValue, useReported } from '@/widgets/families/shared/missing';
import { ClockDifferenceContext, DEVICE_ZONE, ZoneContext } from '@/widgets/families/shared/now';
import { useTellPanel } from './panelReport';
import { useClockDifference, useServerSilence } from './serverClock';
import { settleZone } from './zoneSetting';

/**
 * What a type says of a time it does not have, and what follows from that for it: each note one whole text of its
 * own (a translation key each), never sentences put together, which do not join alike in every language.
 */
export interface MissingTimeSays {
    /** That the browser does not know the zone (`%s`), and what follows. */
    readonly zone: string;
    /** That the server reports no time before it has answered, and what follows. */
    readonly server: string;
}

/** What a type that shows a time of day says: it shows none (Tagesblick, Tagesring). */
export const SHOWS_NO_TIME: MissingTimeSays = {
    zone: 'datetime_ausfall_zone',
    server: 'datetime_ausfall_server_ohne_zeit',
};

/** Props of {@link WidgetTime}. */
interface WidgetTimeProps {
    /** The widget's data as the project stores it, its bindings unresolved. */
    readonly stored: Readonly<Record<string, unknown>>;
    /** What the type says follows from a missing time; that it shows none by default. */
    readonly says?: MissingTimeSays;
}

/**
 * Why a zone cannot be used.
 *
 * @param zone - The zone as the widget reads it.
 * @param says - What the type says follows.
 * @returns The note.
 */
const zoneNote = (zone: unknown, says: MissingTimeSays): string =>
    isWithoutValue(zone) ? translate('datetime_ausfall_zone_bindung') : translate(says.zone, String(zone));

/**
 * The time of a widget, for its contents.
 *
 * @param props - Component props.
 * @param props.stored - The stored data.
 * @param props.says - What the type says follows from a missing time.
 * @param props.children - The widget.
 * @returns The widget.
 */
export default function WidgetTime({
    stored,
    says = SHOWS_NO_TIME,
    children,
}: PropsWithChildren<WidgetTimeProps>): ReactElement {
    const { zeitzone, zeitquelle } = (
        useContext(CollectionContext) as CollectionContextProps<DateTimeClockFieldsRxData>
    ).widget.data;
    const byServer = zeitquelle === 'server';
    const difference = useReported(useClockDifference(byServer));
    const isServerSilent = useServerSilence(byServer);
    // Only the widget's zone can be bound, so only it waits for its value.
    const zone = useReported(settleZone(zeitzone, stored.zeitzone, DEVICE_ZONE) ?? undefined);
    useTellPanel('zeitzone', zone === null && zoneNote(zeitzone, says));
    useTellPanel(
        'zeitquelle',
        difference === null
            ? translate(says.server)
            : isServerSilent && difference !== undefined && translate('datetime_ausfall_server'),
    );

    return (
        <ClockDifferenceContext.Provider value={difference}>
            <ZoneContext.Provider value={zone}>{children}</ZoneContext.Provider>
        </ClockDifferenceContext.Provider>
    );
}
