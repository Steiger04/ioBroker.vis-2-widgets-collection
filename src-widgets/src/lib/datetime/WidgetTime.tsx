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

/**
 * What follows for a type from a time it does not have: the second sentence of a note, after the first that every
 * type shares (a translation key each).
 */
export interface MissingTimeSays {
    /** After „the browser does not know the zone“. */
    readonly zone: string;
    /** After „the server reports no time“, before it has answered. */
    readonly server: string;
}

/** What a type that shows a time of day says: it shows none (Tagesblick, Tagesring). */
export const SHOWS_NO_TIME: MissingTimeSays = {
    zone: 'datetime_ausfall_zone_folge',
    server: 'datetime_ausfall_server_ohne_zeit_folge',
};

/** Props of {@link WidgetTime}. */
interface WidgetTimeProps {
    /** The widget's data as the project stores it, its bindings unresolved. */
    readonly stored: Readonly<Record<string, unknown>>;
    /** What the type says follows from a missing time; that it shows none by default. */
    readonly says?: MissingTimeSays;
}

/**
 * Two sentences as one text: a space between them, none after a full stop that brings its own room (Chinese).
 *
 * @param first - The first sentence.
 * @param second - The second sentence.
 * @returns The text.
 */
export const sentences = (first: string, second: string): string =>
    `${first}${/[。！？]$/.test(first) ? '' : ' '}${second}`;

/**
 * Why a zone cannot be used.
 *
 * @param zone - The zone as the widget reads it.
 * @param says - What the type says follows.
 * @returns The note.
 */
const zoneNote = (zone: unknown, says: MissingTimeSays): string =>
    isWithoutValue(zone)
        ? translate('datetime_ausfall_zone_bindung')
        : sentences(translate('datetime_ausfall_zone', String(zone)), translate(says.zone));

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
            ? sentences(translate('datetime_ausfall_server_ohne_zeit'), translate(says.server))
            : isServerSilent && difference !== undefined && translate('datetime_ausfall_server'),
    );

    return (
        <ClockDifferenceContext.Provider value={difference}>
            <ZoneContext.Provider value={zone}>{children}</ZoneContext.Provider>
        </ClockDifferenceContext.Provider>
    );
}
