/**
 * Weltzeit preview fixture.
 *
 * @module preview/scenes/datetime-world-clock
 * @remarks
 * Demo story: the Prüfmoment, Friday, 4 September 2026, 14:05 in Berlin, at the start size, so the image shows the
 * Weltzeit as it is placed: four Orte, each with its time difference and its Tagesleiste — the own time without a
 * name and without a zone of its own (Berlin, the zone of the widget), and Tokyo, New York and Sydney by their zones
 * alone, so every name is the English city of its zone. Tokyo and Sydney lie in their night: their times stand
 * dimmed. In the font of the preview page both forms show everything at this size, and the Planregel der Listen
 * takes the raster of two by two for its larger times.
 */
import type { ReactElement } from 'react';

import DateTimeWorldClockCollection from '@/widgets/families/datetime/DateTimeWorldClockCollectionWidget/DateTimeWorldClockCollection';
import DateTimeWorldClockCollectionWidget from '@/widgets/families/datetime/DateTimeWorldClockCollectionWidget/DateTimeWorldClockCollectionWidget';
import { WORLD_CLOCK_START } from '@/widgets/families/datetime/DateTimeWorldClockCollectionWidget/worldClockPlan';
import WidgetSources from '@/widgets/families/datetime/shared/WidgetSources';

import type { PreviewScene } from '../types';

const NOW = Date.parse('2026-09-04T14:05:00+02:00');

/** Room for the shadow of the card. */
const PADDING = 24;

const DATA = {
    ortAnzahl: 4,
    zeitzone2: 'Asia/Tokyo',
    zeitzone3: 'America/New_York',
    zeitzone4: 'Australia/Sydney',
    zeitzone: 'Europe/Berlin',
    basePadding: 1,
    baseElevation: 4,
};

/** The widget's body as its class puts it together, with Berlin as the location of the system (it reads none). */
const WorldClock = (): ReactElement => (
    <WidgetSources
        stored={DATA}
        system={{ latitude: 52.52, longitude: 13.405 }}
    >
        <DateTimeWorldClockCollection stored={DATA} />
    </WidgetSources>
);

const datetimeWorldClockScene: PreviewScene = {
    slug: 'datetime-world-clock',
    component: WorldClock,
    widgetClass: DateTimeWorldClockCollectionWidget,
    size: {
        width: WORLD_CLOCK_START.size.width + 2 * PADDING,
        height: WORLD_CLOCK_START.size.height + 2 * PADDING,
    },
    padding: PADDING,
    now: NOW,
    context: {
        widget: { data: DATA },
        values: {},
        mode: 'light',
        hostAllowsCard: true,
    },
};

export default datetimeWorldClockScene;
