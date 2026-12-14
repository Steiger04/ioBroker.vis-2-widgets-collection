/**
 * Sonne & Mond preview fixture.
 *
 * @module preview/scenes/datetime-sun-moon
 * @remarks
 * Demo story: the Prüfmoment, Friday, 4 September 2026, 14:05 in Berlin, at the start size, so the image shows the
 * Start-Anordnung of the Darstellung Mond as it is meant to be read: the lines on the left — the phase of the day,
 * the light and the age, moonrise and moonset, the next new and full moon — and the Mondbild of the last quarter on
 * the right. It needs no data point: the moon is the family's own calculation over the location of the system.
 */
import type { ReactElement } from 'react';

import DateTimeSunMoonCollection from '@/widgets/families/datetime/DateTimeSunMoonCollectionWidget/DateTimeSunMoonCollection';
import DateTimeSunMoonCollectionWidget from '@/widgets/families/datetime/DateTimeSunMoonCollectionWidget/DateTimeSunMoonCollectionWidget';
import { MOON_START } from '@/widgets/families/datetime/DateTimeSunMoonCollectionWidget/moonPlan';
import { SUN_MOON_LOCATION } from '@/widgets/families/datetime/DateTimeSunMoonCollectionWidget/sunMoonFields';
import WidgetSources from '@/widgets/families/datetime/shared/WidgetSources';

import type { PreviewScene } from '../types';

const NOW = Date.parse('2026-09-04T14:05:00+02:00');

/** Room for the shadow of the card. */
const PADDING = 24;

const DATA = { zeitzone: 'Europe/Berlin', basePadding: 1, baseElevation: 4 };

/** The widget's body as its class puts it together, with Berlin as the location of the system. */
const SunMoon = (): ReactElement => (
    <WidgetSources
        stored={DATA}
        system={{ latitude: 52.52, longitude: 13.405 }}
        location={SUN_MOON_LOCATION}
    >
        <DateTimeSunMoonCollection />
    </WidgetSources>
);

const datetimeSunMoonScene: PreviewScene = {
    slug: 'datetime-sun-moon',
    component: SunMoon,
    widgetClass: DateTimeSunMoonCollectionWidget,
    size: {
        width: MOON_START.size.width + 2 * PADDING,
        height: MOON_START.size.height + 2 * PADDING,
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

export default datetimeSunMoonScene;
