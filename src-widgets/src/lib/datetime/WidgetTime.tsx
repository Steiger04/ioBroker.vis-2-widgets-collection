/**
 * Settles which time a widget of the date-and-time family shows, for everything in it (ADR-0129).
 *
 * @module lib/datetime/WidgetTime
 * @remarks
 * Stands around the whole widget, so its frame, its parts and its Mini-Dialog share one „jetzt“
 * (`lib/datetime/now`). A zone the browser does not know, or a bound one without a value, gives no time,
 * never the device's: nobody could tell that it is wrong.
 */
import { useContext, type PropsWithChildren, type ReactElement } from 'react';

import { CollectionContext } from '../../components/CollectionProvider';
import type { DateTimeDayViewCollectionContextProps } from '../../types';
import { isNotSet, useReported } from './missing';
import { DEVICE_ZONE, ZoneContext } from './now';
import { isZone } from './zones';

/** Props of {@link WidgetTime}. */
interface WidgetTimeProps {
    /** The widget's data as the project stores it, its bindings unresolved. */
    readonly stored: Readonly<Record<string, unknown>>;
}

/**
 * The time of a widget, for its contents.
 *
 * @param props - Component props.
 * @param props.stored - The stored data.
 * @param props.children - The widget.
 * @returns The widget.
 */
export default function WidgetTime({ stored, children }: PropsWithChildren<WidgetTimeProps>): ReactElement {
    const { zeitzone } = (useContext(CollectionContext) as DateTimeDayViewCollectionContextProps).widget.data;
    const chosen = isZone(zeitzone) ? zeitzone : undefined;
    const zone = useReported(isNotSet(zeitzone, stored.zeitzone) ? DEVICE_ZONE : chosen);

    return <ZoneContext.Provider value={zone}>{children}</ZoneContext.Provider>;
}
