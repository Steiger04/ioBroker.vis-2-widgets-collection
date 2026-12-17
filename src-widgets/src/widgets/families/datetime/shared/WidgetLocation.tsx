/**
 * Settles the Standort of a widget of the date-and-time family, for everything in it.
 *
 * @module widgets/families/datetime/shared/WidgetLocation
 * @remarks
 * Stands around the whole widget, as `widgets/families/datetime/shared/WidgetTime` does. One that is set at the widget but
 * cannot be used never falls back to ioBroker's: nobody could tell that the times are those of another place.
 */
import { useContext, useMemo, type PropsWithChildren, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import type { AllCollectionContextProps, CollectionContextProps } from '@/types';
import type { DateTimeLocationFieldsRxData } from '@/types/field-definitions/date-time-fields';
import { translate } from '@/core/util/translate';
import { geoPointOf } from '@/widgets/families/shared/geoPoint';
import { LocationContext } from './location';
import { isNotSet, useReported } from '@/widgets/families/shared/missing';
import { useTellPanel } from './panelReport';

/** The data of a widget as the context carries them: those of any type, read through the Lese-Naht. */
export type ContextData = AllCollectionContextProps['widget']['data'];

/** How a type names its Standort. */
export interface LocationNaming {
    /**
     * Whether it shows a sun, by the data the context carries: only then a missing Standort is told. The type
     * finds its own fields among them (`in`), so the compiler checks what it reads.
     */
    readonly showsSun: (data: ContextData) => boolean;
}

/** Props of {@link WidgetLocation}. */
interface WidgetLocationProps {
    /** The widget's data as the project stores it, its bindings unresolved. */
    readonly stored: Readonly<Record<string, unknown>>;
    /** ioBroker's system settings; the host reads them once, when the page loads. */
    readonly system: { readonly latitude?: unknown; readonly longitude?: unknown } | undefined;
    readonly naming: LocationNaming;
}

/**
 * The Standort of a widget, for its contents.
 *
 * @param props - Component props.
 * @param props.stored - The stored data.
 * @param props.system - The system settings.
 * @param props.naming - How the type names it.
 * @param props.children - The widget.
 * @returns The widget.
 */
export default function WidgetLocation({
    stored,
    system,
    naming,
    children,
}: PropsWithChildren<WidgetLocationProps>): ReactElement {
    const context = useContext(CollectionContext);
    // Its own fields: a type that names the Standort carries them.
    const { standortBreite, standortLaenge } = (context as CollectionContextProps<DateTimeLocationFieldsRxData>).widget
        .data;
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
    const isMissed = point === null && naming.showsSun(context.widget.data);
    const place = useMemo(() => ({ source, point, isMissed }) as const, [source, point, isMissed]);
    useTellPanel('place', place);
    useTellPanel(
        'standort',
        isMissed && translate(own ? 'datetime_ausfall_standort_ungueltig' : 'datetime_ausfall_standort_fehlt'),
    );

    return <LocationContext.Provider value={place}>{children}</LocationContext.Provider>;
}
