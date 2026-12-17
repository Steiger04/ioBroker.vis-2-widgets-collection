/**
 * The Standort of a widget: the place whose sun it shows.
 *
 * @module widgets/families/datetime/shared/location
 */
import { createContext, useContext } from 'react';

import type { Reported } from '@/widgets/families/shared/missing';
import type { GeoPoint } from '@/widgets/families/shared/sun';

/** The Standort a widget shows the sun of. */
export interface WidgetPlace {
    /** Where it is set: at the widget, in ioBroker's system settings or nowhere. */
    readonly source: 'widget' | 'system' | 'none';
    /** The place; nothing while it is awaited, missing or not set. */
    readonly point: Reported<GeoPoint>;
    /** Whether there is a sun to show and no place to show it for; not while one is awaited, or typed. */
    readonly isMissed: boolean;
}

/** The Standort, as `widgets/families/datetime/shared/WidgetLocation` settles it. */
export const LocationContext = createContext<WidgetPlace>({ source: 'none', point: null, isMissed: false });

/** The Standort of the widget. */
export const useLocation = (): WidgetPlace => useContext(LocationContext);
