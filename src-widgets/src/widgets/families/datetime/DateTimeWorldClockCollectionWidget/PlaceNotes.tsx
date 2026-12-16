/**
 * The Platzhinweis of the Weltzeit: what the box leaves out of the Orte (`widgets/families/datetime/shared/ListPlaceNotes`), and the Orte
 * whose zone has no principal place, so no day and no night.
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/PlaceNotes
 * @remarks
 * An Ort is named after the zone its line shows: its own, else the widget's. Said only while the Tagesleiste or the
 * dimming at night is on, which follow the principal place; not of a zone the browser does not know, nor while the
 * widget's zone loads.
 */
import { useContext, type ReactElement } from 'react';

import ListPlaceNotes from '@/widgets/families/datetime/shared/ListPlaceNotes';
import { DEVICE_ZONE, ZoneContext } from '@/widgets/families/datetime/shared/now';
import { deviceZone } from '@/widgets/families/datetime/shared/deviceZone';
import { translate } from '@/core/util/translate';
import type { LeftOutByReason } from '@/widgets/families/datetime/shared/leftOutReasons';
import type { ListLeftOut } from '@/widgets/families/datetime/shared/listLeftOut';
import { principalPlaceOf } from './principalPlaces';
import { placeNamedIn, settledPlaces } from './settledPlaces';
import { plannedListOf, type LineParts, type WorldClockInput } from './worldClockPlan';

/** Props of {@link PlaceNotes}. */
export interface PlaceNotesProps {
    /** What it leaves out by each Weglassgrund, in the stage and box it is drawn in; of the tile its own. */
    readonly reasons: () => LeftOutByReason<ListLeftOut<LineParts>>;
    readonly input: WorldClockInput;
    /** The widget's data as the project stores it, its bindings unresolved. */
    readonly stored: Readonly<Record<string, unknown>>;
}

/** The parts of a line the note names, in their order. */
const PART_NAMES = (): readonly (readonly [keyof LineParts, string])[] => [
    ['subline', translate('datetime_unterzeile')],
    ['strip', translate('datetime_tagesleiste')],
];

/**
 * The Platzhinweis of the Weltzeit.
 *
 * @param props - See {@link PlaceNotesProps}.
 * @param props.reasons - What it leaves out by each Weglassgrund.
 * @param props.input - The settings and the widths of the texts.
 * @param props.stored - The stored data.
 * @returns Nothing to see.
 */
export default function PlaceNotes({ reasons, input, stored }: PlaceNotesProps): ReactElement {
    const widgetZone = useContext(ZoneContext);
    const { data } = input;
    const followsSun = !!data.tagesleisteZeigen || !!data.nachtsAbdunkeln;
    const withoutSun = followsSun
        ? settledPlaces(data, stored, widgetZone).flatMap(settled => {
              if (typeof settled.zone !== 'string') {
                  return [];
              }
              const shown = settled.zone === DEVICE_ZONE ? deviceZone() : settled.zone;
              return principalPlaceOf(shown) ? [] : [placeNamedIn(settled, shown)];
          })
        : [];

    return (
        <ListPlaceNotes
            topic="platzOrte"
            list={plannedListOf(input)}
            reasons={reasons}
            placesText={(gone, count) => translate('datetime_platz_orte', String(gone), String(count))}
            partNames={PART_NAMES()}
            after={withoutSun.length > 0 && translate('datetime_platz_ohne_hauptort', withoutSun.join(', '))}
        />
    );
}
