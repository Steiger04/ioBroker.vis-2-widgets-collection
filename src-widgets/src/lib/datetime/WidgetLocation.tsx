/**
 * Settles the Standort of a widget of the date-and-time family, for everything in it.
 *
 * @module lib/datetime/WidgetLocation
 * @remarks
 * Stands around the whole widget, as `lib/datetime/WidgetTime` does. One that is set at the widget but
 * cannot be used never falls back to ioBroker's: nobody could tell that the times are those of another place.
 */
import { useContext, useMemo, type PropsWithChildren, type ReactElement } from 'react';

import { CollectionContext } from '../../components/CollectionProvider';
import type { CollectionContextProps } from '../../types';
import type { DateTimeLocationFieldsRxData } from '../../types/field-definitions/date-time-fields';
import { translate } from '../translate';
import { LocationContext, geoPointOf } from './location';
import { isNotSet, useReported } from './missing';
import { useTellPanel } from './panelReport';

/**
 * How a type names its Standort.
 *
 * @template TData - The data of the type.
 */
export interface LocationNaming<TData> {
    /** Whether it shows a sun, by its data as they read (Lese-Naht): only then a missing Standort is told. */
    readonly showsSun: (data: TData) => boolean;
}

/** Props of {@link WidgetLocation}. */
interface WidgetLocationProps<TData> {
    /** The widget's data as the project stores it, its bindings unresolved. */
    readonly stored: Readonly<Record<string, unknown>>;
    /** ioBroker's system settings; the host reads them once, when the page loads. */
    readonly system: { readonly latitude?: unknown; readonly longitude?: unknown } | undefined;
    readonly naming: LocationNaming<TData>;
}

/**
 * The Standort of a widget, for its contents.
 *
 * @template TData - The data of the type.
 * @param props - Component props.
 * @param props.stored - The stored data.
 * @param props.system - The system settings.
 * @param props.naming - How the type names it.
 * @param props.children - The widget.
 * @returns The widget.
 */
export default function WidgetLocation<TData>({
    stored,
    system,
    naming,
    children,
}: PropsWithChildren<WidgetLocationProps<TData>>): ReactElement {
    // Its own fields, and for the type's word on the sun the type's data: its class put them into the context.
    const { data } = (
        useContext(CollectionContext) as unknown as CollectionContextProps<DateTimeLocationFieldsRxData & TData>
    ).widget;
    const { standortBreite, standortLaenge } = data;
    const own = !isNotSet(standortBreite, stored.standortBreite) || !isNotSet(standortLaenge, stored.standortLaenge);
    const found = own ? geoPointOf(standortBreite, standortLaenge) : geoPointOf(system?.latitude, system?.longitude);
    const source = own ? 'widget' : found ? 'system' : 'none';

    // The same place stays the same object: whatever is worked out from it is kept.
    const { latitude, longitude } = found ?? {};
    const known = useMemo(
        () => (latitude === undefined || longitude === undefined ? undefined : { latitude, longitude }),
        [latitude, longitude],
    );
    const point = useReported(known);
    const isMissed = point === null && naming.showsSun(data);
    const place = useMemo(() => ({ source, point, isMissed }) as const, [source, point, isMissed]);
    useTellPanel('place', place);
    useTellPanel(
        'standort',
        isMissed && translate(own ? 'datetime_ausfall_standort_ungueltig' : 'datetime_ausfall_standort_fehlt'),
    );

    return <LocationContext.Provider value={place}>{children}</LocationContext.Provider>;
}
