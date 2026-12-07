/**
 * What the Weltzeit tells its panel about its Orte: a line for each Ort whose zone the browser does not know (the
 * Ausfallhinweis `orte`).
 *
 * @module DateTimeWorldClockCollectionWidget/placeOutage
 * @remarks
 * An Ort without a zone of its own shows the widget's: an unknown one there is the note on the zone
 * (`lib/datetime/WidgetTime`), not a line here. A zone without a principal place is nothing set wrong. Pure.
 */
import { outageLine, type OutageLine } from '../lib/datetime/listOutage';
import { cityOfZone } from '../lib/datetime/placeName';
import { PLACE_LIST, readPlace } from '../lib/datetime/worldClockFields';
import { settleZone } from '../lib/datetime/zoneSetting';
import { translate } from '../lib/translate';
import { numberedListCountOf } from '../lib/widgetFamily/numberedList';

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
    return Array.from({ length: numberedListCountOf(PLACE_LIST, data) }, (_place, index) => index + 1).flatMap(
        entry => {
            const { bezeichnung, zeitzone } = readPlace(data, entry);
            if (settleZone(zeitzone, stored[`zeitzone${entry}`], WIDGETS_ZONE) !== null) {
                return [];
            }
            const zone = String(zeitzone);
            const name = String(bezeichnung ?? '') || cityOfZone(zone);
            return [
                {
                    // A zone typed anew waits anew.
                    key: `${entry} ${zone}`,
                    line: outageLine(
                        translate('datetime_ort_benannt', String(entry), name),
                        translate('datetime_ausfall_zone_ort', zone),
                    ),
                },
            ];
        },
    );
}
