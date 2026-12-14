/**
 * Zeitpunkte preview fixture.
 *
 * @module preview/scenes/datetime-points
 * @remarks
 * Demo story: the Prüfmoment, Friday, 4 September 2026, 14:05 in Berlin, at the start size, so the image shows the
 * Start-Anordnung as it is meant to be read: a list of one column with five entries, each with its icon and its
 * second line, one for each Deutung — the next collection day of the paper bin (form `tag`, as trashschedule
 * writes it), the remaining time of the washing machine with its total duration and a warning threshold it has
 * reached, sunset read from the comment of the javascript adapter's astro state, a window open for twelve minutes
 * and the last motion in the hall. The data points and their values are made up.
 */
import type { ReactElement } from 'react';

import DateTimePointsCollection from '@/widgets/families/datetime/DateTimePointsCollectionWidget/DateTimePointsCollection';
import DateTimePointsCollectionWidget from '@/widgets/families/datetime/DateTimePointsCollectionWidget/DateTimePointsCollectionWidget';
import { POINTS_START } from '@/widgets/families/datetime/DateTimePointsCollectionWidget/pointsPlan';
import WidgetSources from '@/widgets/families/datetime/shared/WidgetSources';

import type { PreviewScene } from '../types';

const NOW = Date.parse('2026-09-04T14:05:00+02:00');

const MINUTE = 60_000;

/** Room for the shadow of the card. */
const PADDING = 24;

/** A Material icon as the editor stores an icon (`icon64`): a base64 SVG data URL, drawn in the Neutralstufe. */
const icon = (path: string): string =>
    `data:image/svg+xml;base64,${btoa(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${path}"/></svg>`)}`;

/** The paths of the Material icons Recycling, LocalLaundryService, WbTwilight, Window and Sensors. */
const ICONS = {
    bin: 'M5.77 7.15 7.2 4.78l1.03-1.71c.39-.65 1.33-.65 1.72 0l1.48 2.46-1.23 2.06-1 1.62zm15.95 5.82-1.6-2.66-3.46 2L18.87 16H20c.76 0 1.45-.43 1.79-1.11.14-.28.21-.58.21-.89 0-.36-.1-.71-.28-1.03M16 21h1.5c.76 0 1.45-.43 1.79-1.11L20.74 17H16v-2l-4 4 4 4zm-6-4H5.7l-.84 1.41c-.3.5-.32 1.12-.06 1.65.28.57.87.94 1.52.94H10zm-3.88-2.65 1.73 1.04L6.48 9.9 1 11.27l1.7 1.02-.41.69c-.35.59-.38 1.31-.07 1.92l1.63 3.26zm10.9-9.21-1.3-2.17C15.35 2.37 14.7 2 14 2h-3.53l3.12 5.2-1.72 1.03 5.49 1.37 1.37-5.49z',
    laundry:
        'M9.17 16.83c1.56 1.56 4.1 1.56 5.66 0s1.56-4.1 0-5.66zM18 2.01 6 2c-1.11 0-2 .89-2 2v16c0 1.11.89 2 2 2h12c1.11 0 2-.89 2-2V4c0-1.11-.89-1.99-2-1.99M10 4c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1M7 4c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1m5 16c-3.31 0-6-2.69-6-6s2.69-6 6-6 6 2.69 6 6-2.69 6-6 6',
    twilight:
        'm16.9541 8.6624 2.1206-2.122 1.4147 1.4137-2.1206 2.122zM2 18h20v2H2zm9-14h2v3h-2zM3.5427 7.9249l1.4142-1.4142L7.0782 8.632 5.664 10.0462zM5 16h14c0-3.87-3.13-7-7-7s-7 3.13-7 7',
    window: 'M11 11V3H5c-1.1 0-2 .9-2 2v6zm2 0h8V5c0-1.1-.9-2-2-2h-6zm-2 2H3v6c0 1.1.9 2 2 2h6zm2 0v8h6c1.1 0 2-.9 2-2v-6z',
    motion: 'M7.76 16.24C6.67 15.16 6 13.66 6 12s.67-3.16 1.76-4.24l1.42 1.42C8.45 9.9 8 10.9 8 12s.45 2.1 1.17 2.83zm8.48 0C17.33 15.16 18 13.66 18 12s-.67-3.16-1.76-4.24l-1.42 1.42C15.55 9.9 16 10.9 16 12s-.45 2.1-1.17 2.83zM12 10c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2m8 2c0 2.21-.9 4.21-2.35 5.65l1.42 1.42C20.88 17.26 22 14.76 22 12s-1.12-5.26-2.93-7.07l-1.42 1.42C19.1 7.79 20 9.79 20 12M6.35 6.35 4.93 4.93C3.12 6.74 2 9.24 2 12s1.12 5.26 2.93 7.07l1.42-1.42C4.9 16.21 4 14.21 4 12s.9-4.21 2.35-5.65',
};

const IDS = {
    paper: 'demo.0.trashschedule.type.paper.nextDate',
    laundry: 'demo.0.washer.remainingTime',
    laundryTotal: 'demo.0.washer.programDuration',
    sunset: 'demo.0.variables.astro.sunset',
    window: 'demo.0.kitchen.window.open',
    motion: 'demo.0.hall.motion',
};

/**
 * Every field the pick of a data point fills is set, so the Lese-Naht reads no object; the names are written as the
 * user would.
 */
const DATA = {
    eintragAnzahl: 5,
    bezeichnung1: 'Paper bin',
    symbol1: icon(ICONS.bin),
    datenpunkt1: IDS.paper,
    deutung1: 'zeitpunkt',
    form1: 'tag',
    bezeichnung2: 'Washing machine',
    symbol2: icon(ICONS.laundry),
    datenpunkt2: IDS.laundry,
    deutung2: 'restdauer',
    einheit2: 'min',
    gesamtdauer2: IDS.laundryTotal,
    warnschwelle2: 1,
    warnschwelle2Einheit: 'h',
    bezeichnung3: 'Sunset',
    symbol3: icon(ICONS.twilight),
    datenpunkt3: IDS.sunset,
    deutung3: 'zeitpunkt',
    ausKommentar3: true,
    form3: 'HH:mm:ss',
    bezeichnung4: 'Kitchen window',
    symbol4: icon(ICONS.window),
    datenpunkt4: IDS.window,
    deutung4: 'aenderung',
    bedingung4: 'wahr',
    bezeichnung5: 'Motion in the hall',
    symbol5: icon(ICONS.motion),
    datenpunkt5: IDS.motion,
    deutung5: 'aktualisierung',
    zeitzone: 'Europe/Berlin',
    basePadding: 1,
    baseElevation: 4,
};

/** A state as the host holds it: its value, when it was written and when it changed. */
const reported = (id: string, val: unknown, ts = NOW, lc = ts, c?: string): Record<string, unknown> => ({
    [`${id}.val`]: val,
    [`${id}.ts`]: ts,
    [`${id}.lc`]: lc,
    ...(c === undefined ? {} : { [`${id}.c`]: c }),
});

/** The widget's body as its class puts it together, with Berlin as the location of the system (it reads none). */
const Points = (): ReactElement => (
    <WidgetSources
        stored={DATA}
        system={{ latitude: 52.52, longitude: 13.405 }}
    >
        <DateTimePointsCollection />
    </WidgetSources>
);

const datetimePointsScene: PreviewScene = {
    slug: 'datetime-points',
    component: Points,
    widgetClass: DateTimePointsCollectionWidget,
    size: {
        width: POINTS_START.size.width + 2 * PADDING,
        height: POINTS_START.size.height + 2 * PADDING,
    },
    padding: PADDING,
    now: NOW,
    context: {
        widget: { data: DATA },
        values: {
            // The collection day as trashschedule writes it: the server's midnight of Tuesday, in ms.
            ...reported(IDS.paper, Date.parse('2026-09-08T00:00:00+02:00'), NOW - 9 * 60 * MINUTE),
            // 42 of 120 minutes left, written just now: the threshold of one hour is reached.
            ...reported(IDS.laundry, 42, NOW),
            ...reported(IDS.laundryTotal, 120, NOW - 78 * MINUTE),
            // The javascript adapter writes the time of day as the value and the full moment in UTC as the comment.
            ...reported(
                IDS.sunset,
                '19:49:12',
                NOW - 14 * 60 * MINUTE,
                NOW - 14 * 60 * MINUTE,
                '2026-09-04T17:49:12.000Z',
            ),
            ...reported(IDS.window, true, NOW - 12 * MINUTE),
            ...reported(IDS.motion, false, NOW - 3 * MINUTE, NOW - 40 * MINUTE),
        },
        mode: 'light',
        hostAllowsCard: true,
    },
};

export default datetimePointsScene;
