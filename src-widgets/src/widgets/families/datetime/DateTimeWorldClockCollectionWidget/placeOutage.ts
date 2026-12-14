/**
 * What the Weltzeit tells its panel about its Orte: a line for each Ort whose zone the browser does not know (the
 * Ausfallhinweis `orte`).
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/placeOutage
 * @remarks
 * An Ort without a zone of its own shows the widget's: an unknown one there is the note on the zone
 * (`widgets/families/datetime/shared/WidgetTime`), not a line here. A zone without a principal place is nothing set wrong. Pure.
 */
import { outageLine, type OutageLine } from '@/widgets/families/datetime/shared/listOutage';
import { translate } from '@/core/util/translate';
import { placeNamedIn, settledPlaces } from './settledPlaces';

import type { WidgetData } from '@iobroker/types-vis-2';

/** Stands for the widget's zone: an Ort without one of its own is never named. */
const WIDGETS_ZONE = '';

/**
 * The lines of the note on the Orte.
 *
 * @param data - The widget's data as it reads them.
 * @param stored - Its data as the project stores them.
 * @returns A line for each Ort whose zone the browser does not know, in the order of the list.
 */
export function placeOutageLines(data: WidgetData, stored: Readonly<Record<string, unknown>>): OutageLine[] {
    return settledPlaces(data, stored, WIDGETS_ZONE).flatMap(settled => {
        if (settled.zone !== null) {
            return [];
        }
        const zone = String(settled.place.zeitzone);
        return [
            {
                // A zone typed anew waits anew.
                key: `${settled.entry} ${zone}`,
                line: outageLine(placeNamedIn(settled, zone), translate('datetime_ausfall_zone_ort', zone)),
            },
        ];
    });
}
