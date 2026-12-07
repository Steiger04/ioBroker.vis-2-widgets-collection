/**
 * The Platzhinweis of the Weltzeit: what the box leaves out of the Orte (`lib/datetime/ListPlaceNotes`), and the Orte
 * whose zone has no principal place, so no day and no night.
 *
 * @module DateTimeWorldClockCollectionWidget/PlaceNotes
 * @remarks
 * An Ort is named after the zone its line shows: its own, else the widget's. Said only while the Tagesleiste or the
 * dimming at night is on, which follow the principal place; not of a zone the browser does not know, nor while the
 * widget's zone loads.
 */
import { useContext, type ReactElement } from 'react';

import ListPlaceNotes from '../lib/datetime/ListPlaceNotes';
import { DEVICE_ZONE, ZoneContext } from '../lib/datetime/now';
import { cityOfZone } from '../lib/datetime/placeName';
import { PLACE_LIST, readPlace } from '../lib/datetime/worldClockFields';
import { settleZone } from '../lib/datetime/zoneSetting';
import { deviceZone } from '../lib/datetime/zones';
import { translate } from '../lib/translate';
import { numberedListCountOf } from '../lib/widgetFamily/numberedList';
import type { MeasuredBox, SizeStage } from '../lib/widgetFamily/stageRule';
import { principalPlaceOf } from './principalPlaces';
import { plannedListOf, type LineParts, type WorldClockInput } from './worldClockPlan';

/** Props of {@link PlaceNotes}. */
export interface PlaceNotesProps {
    /** The stage and the box it is drawn in. */
    readonly stage: SizeStage;
    readonly box: MeasuredBox;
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
 * @param props.stage - The stage it is drawn in.
 * @param props.box - The box it is drawn in.
 * @param props.input - The settings and the widths of the texts.
 * @param props.stored - The stored data.
 * @returns Nothing to see.
 */
export default function PlaceNotes({ stage, box, input, stored }: PlaceNotesProps): ReactElement {
    const widgetZone = useContext(ZoneContext);
    const { data } = input;
    const followsSun = !!data.tagesleisteZeigen || !!data.nachtsAbdunkeln;
    const withoutSun = followsSun
        ? Array.from({ length: numberedListCountOf(PLACE_LIST, data) }, (_place, index) => index + 1).flatMap(entry => {
              const place = readPlace(data, entry);
              const zone = settleZone(place.zeitzone, stored[`zeitzone${entry}`], widgetZone);
              if (typeof zone !== 'string') {
                  return [];
              }
              const shown = zone === DEVICE_ZONE ? deviceZone() : zone;
              const name = String(place.bezeichnung ?? '') || cityOfZone(shown);
              return principalPlaceOf(shown) ? [] : [translate('datetime_ort_benannt', String(entry), name)];
          })
        : [];

    return (
        <ListPlaceNotes
            topic="platzOrte"
            stage={stage}
            box={box}
            list={plannedListOf(input)}
            placesText={(gone, count) => translate('datetime_platz_orte', String(gone), String(count))}
            partNames={PART_NAMES()}
            after={withoutSun.length > 0 && translate('datetime_platz_ohne_hauptort', withoutSun.join(', '))}
        />
    );
}
