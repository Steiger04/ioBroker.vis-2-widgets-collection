/**
 * The line of one Ort: its name and the time in its zone.
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/PlaceLine
 * @remarks
 * The line stands its Ort's zone around itself (the zone provider per line, ADR-0129 Nachtrag „a zone per Ort“):
 * time source, clock difference and beat stay the widget's, for all lines. What it shows is its row (`PlaceRow`); the
 * widget's zone goes to it as the reference of its Unterzeile.
 */
import { useContext, type ReactElement } from 'react';

import { ZoneContext } from '@/widgets/families/datetime/shared/now';
import { usePlaceZone } from '@/widgets/families/datetime/shared/zoneSetting';
import PlaceRow, { type PlaceRowProps } from './PlaceRow';

/** Props of {@link PlaceLine}: those of its row, with its zone as the project stores it. */
export interface PlaceLineProps extends Omit<PlaceRowProps, 'zone' | 'reference'> {
    /** Its zone as the project stores it. */
    readonly storedZone: unknown;
}

/**
 * The line of an Ort in its zone.
 *
 * @param props - See {@link PlaceLineProps}.
 * @returns The line.
 */
export default function PlaceLine(props: PlaceLineProps): ReactElement {
    const { storedZone, ...row } = props;
    // Read before the line stands its own: the widget's zone, what the Unterzeile counts from.
    const reference = useContext(ZoneContext);
    const zone = usePlaceZone(row.place.zeitzone, storedZone);

    return (
        <ZoneContext.Provider value={zone}>
            <PlaceRow
                {...row}
                zone={zone}
                reference={reference}
            />
        </ZoneContext.Provider>
    );
}
