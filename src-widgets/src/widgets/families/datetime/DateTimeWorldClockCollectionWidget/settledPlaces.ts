/**
 * The Orte of the Weltzeit as its panel names them: each with its number, its settings and its zone settled.
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/settledPlaces
 * @remarks
 * Both notes on the Orte go through the list this way: the Ausfallhinweis on the zones the browser does not know
 * (`placeOutage`) and the Platzhinweis on the zones without a principal place (`PlaceNotes`). Pure.
 */
import { cityOfZone } from './placeName';
import { PLACE_LIST, readPlace, type PlaceData } from './worldClockFields';
import { settleZone } from '@/widgets/families/datetime/shared/zoneSetting';
import { translate } from '@/core/util/translate';
import { numberedListCountOf } from '@/widgets/families/shared/numberedList';

import type { WidgetData } from '@iobroker/types-vis-2';

/** An Ort with its zone settled. */
export interface SettledPlace<Fallback> {
    /** Its number in the list. */
    readonly entry: number;
    /** Its settings as the widget reads them. */
    readonly place: PlaceData;
    /** The fallback while it has no zone of its own, its zone, or `null` for one the browser does not know. */
    readonly zone: Fallback | string | null;
}

/**
 * The Orte set up, in the order of the list, each with its zone settled (`widgets/families/datetime/shared/zoneSetting`).
 *
 * @param data - The widget's data as it reads them.
 * @param stored - Its data as the project stores them.
 * @param fallback - What stands for the zone of an Ort without one of its own.
 * @returns The Orte.
 */
export function settledPlaces<Fallback>(
    data: WidgetData,
    stored: Readonly<Record<string, unknown>>,
    fallback: Fallback,
): SettledPlace<Fallback>[] {
    return Array.from({ length: numberedListCountOf(PLACE_LIST, data) }, (_place, index) => index + 1).map(entry => {
        const place = readPlace(data, entry);
        return { entry, place, zone: settleZone(place.zeitzone, stored[`zeitzone${entry}`], fallback) };
    });
}

/**
 * How a note names an Ort: „Ort 2 (Oma)“, its own name, else the city of a zone.
 *
 * @param place - The Ort.
 * @param place.entry - Its number.
 * @param place.place - Its settings.
 * @param zone - The zone whose city names it where it has no name of its own.
 * @returns The name, translated.
 */
export const placeNamedIn = ({ entry, place }: SettledPlace<unknown>, zone: string): string =>
    translate('datetime_ort_benannt', String(entry), String(place.bezeichnung ?? '') || cityOfZone(zone));
