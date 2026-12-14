/**
 * Zeitraum preview fixture.
 *
 * @module preview/scenes/datetime-period
 * @remarks
 * Demo story: the Prüfmoment, Friday, 4 September 2026, 14:05 in Berlin, at the start size, so the image shows the
 * Start-Anordnung as it is meant to be read: Hoch, Voll, Art Zeitpunkte (its widest fields), with the Bezeichnung and
 * the switch on, a running Lage, the bar with its now mark, the fields Von and Bis and the Dauer-Pillen — the guest
 * access runs one week, from Thursday 18:00 to the next Thursday 18:00, so the pill „1 week“ is lit. The data points
 * and their values are made up.
 */
import type { ReactElement } from 'react';

import DateTimePeriodCollection from '@/widgets/families/datetime/DateTimePeriodCollectionWidget/DateTimePeriodCollection';
import DateTimePeriodCollectionWidget from '@/widgets/families/datetime/DateTimePeriodCollectionWidget/DateTimePeriodCollectionWidget';
import { PERIOD_START } from '@/widgets/families/datetime/DateTimePeriodCollectionWidget/periodPlan';
import { weekStartOf } from '@/widgets/families/datetime/shared/weekdays';
import WidgetSources from '@/widgets/families/datetime/shared/WidgetSources';

import type { PreviewScene } from '../types';

const NOW = Date.parse('2026-09-04T14:05:00+02:00');

const MINUTE = 60_000;

/** Room for the shadow of the card. */
const PADDING = 24;

const IDS = {
    von: 'demo.0.guestAccess.from',
    bis: 'demo.0.guestAccess.until',
    aktiv: 'demo.0.guestAccess.active',
};

/**
 * Every field the pick of a data point fills is set — each Stellwert with its object, Von and Bis with their form —
 * so the Lese-Naht reads no object; the name is written as the user would.
 */
const DATA = {
    bezeichnung: 'Guest access',
    art: 'zeitpunkte',
    von: IDS.von,
    vonObject: { _id: IDS.von, type: 'string', write: true },
    vonForm: 'iso',
    bis: IDS.bis,
    bisObject: { _id: IDS.bis, type: 'string', write: true },
    bisForm: 'iso',
    aktiv: IDS.aktiv,
    aktivObject: { _id: IDS.aktiv, type: 'boolean', write: true },
    zeitzone: 'Europe/Berlin',
    basePadding: 1,
    baseElevation: 4,
};

/** A state as the host holds it: its value, when it was written and when it changed. */
const reported = (id: string, val: unknown, ts: number): Record<string, unknown> => ({
    [`${id}.val`]: val,
    [`${id}.ts`]: ts,
    [`${id}.lc`]: ts,
});

/** The widget's body as its class puts it together; the system settings name no Wochenbeginn. */
const Period = (): ReactElement => (
    <WidgetSources
        stored={DATA}
        system={undefined}
    >
        <DateTimePeriodCollection
            weekStart={weekStartOf(undefined, 'en')}
            storedArt={DATA.art}
        />
    </WidgetSources>
);

const datetimePeriodScene: PreviewScene = {
    slug: 'datetime-period',
    component: Period,
    widgetClass: DateTimePeriodCollectionWidget,
    size: {
        width: PERIOD_START.size.width + 2 * PADDING,
        height: PERIOD_START.size.height + 2 * PADDING,
    },
    padding: PADDING,
    now: NOW,
    context: {
        widget: { data: DATA },
        values: {
            // Set at the widget on Wednesday evening: from Thursday 18:00 for one week, in UTC as the form `iso` writes.
            ...reported(IDS.von, '2026-09-03T16:00:00.000Z', NOW - 40 * 60 * MINUTE),
            ...reported(IDS.bis, '2026-09-10T16:00:00.000Z', NOW - 40 * 60 * MINUTE),
            ...reported(IDS.aktiv, true, NOW - 40 * 60 * MINUTE),
        },
        mode: 'light',
        hostAllowsCard: true,
    },
};

export default datetimePeriodScene;
