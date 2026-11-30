/**
 * Boost und Urlaub preview fixture.
 *
 * @module preview/scenes/heating-boost-holiday
 * @remarks
 * Demo story: the neutral boost-holiday device of the widget tests at 840 × 440 px — its design size
 * 800 × 400 plus the standard Inhaltsabstand and the frame's standard padding, so its Content-Box
 * is the design size (the start size 824 × 424 leaves 784 × 384 in the standard frame, below the
 * 738 × 396 Voll needs side by side) — so the image shows the Voll arrangement with both Erhöhte
 * Flächen side by side. Boost rests: its
 * writable duration offers the pills 5/10/15/30 min with the reported 10 min chosen, the ring shows
 * the duration a start would take, „Start boost“ below. The holiday is planned: the device reports
 * it on with a start next Friday 14:00 and an end on Sunday 18:00 at 16 °C, so the switch is on,
 * FROM and UNTIL carry the reported times, the status line reads „Planned from … until …“ and the
 * chip does not say „Holiday“ yet. The ids are bound as stored, the objects come through the
 * socket (read seam); the mappings no role can know (units, time formats, the mode's value list)
 * are set as in the panel. The scene runs on the clock of the heating scenes, so the planned dates
 * stay ahead whenever the generator runs.
 */

import HeatingBoostHolidayCollection from '../../HeatingBoostHolidayCollectionWidget/HeatingBoostHolidayCollection';
import HeatingBoostHolidayCollectionWidget from '../../HeatingBoostHolidayCollectionWidget/HeatingBoostHolidayCollectionWidget';
import { NEUTRAL_BOOST_HOLIDAY_DEVICE } from '../../lib/testing/heatingTestDevices';
import { objectsSocket, PREVIEW_FRAME, PREVIEW_NOW, previewAt, previewId, previewValues } from '../heatingFixtures';

import type { PreviewScene } from '../types';

/** A state of the neutral boost-holiday device by the Bedeutung it binds. */
const bound = (key: keyof typeof NEUTRAL_BOOST_HOLIDAY_DEVICE.binding): string =>
    previewId(NEUTRAL_BOOST_HOLIDAY_DEVICE.binding[key]);

/** When the device last reported the holiday: this morning. */
const PLANNED_AT = previewAt(8, 10);

const heatingBoostHolidayScene: PreviewScene = {
    slug: 'heating-boost-holiday',
    component: HeatingBoostHolidayCollection,
    widgetClass: HeatingBoostHolidayCollectionWidget,
    size: { width: 888, height: 488 },
    now: PREVIEW_NOW,
    context: {
        widget: {
            data: {
                bezeichnung: 'Living room',
                unterzeile: 'Wall thermostat',
                soll: bound('soll'),
                ist: bound('ist'),
                betriebsart: bound('betriebsart'),
                betriebsartZuordnung: { auto: [0], manuell: [1], urlaub: [2] },
                boost: bound('boost'),
                boostZuordnung: { an: [true], aus: [false] },
                boostDauer: bound('boostDauer'),
                boostDauerZuordnung: { einheit: 'min' },
                boostRestzeit: bound('boostRestzeit'),
                boostRestzeitZuordnung: { einheit: 'min' },
                urlaub: bound('urlaub'),
                urlaubZuordnung: { an: [true], aus: [false] },
                urlaubBeginn: bound('urlaubBeginn'),
                urlaubBeginnZuordnung: { zeitformat: 'timestamp' },
                urlaubEnde: bound('urlaubEnde'),
                urlaubEndeZuordnung: { zeitformat: 'timestamp' },
                urlaubTemperatur: bound('urlaubTemperatur'),
                komfort: 21,
                absenk: 17,
                ansicht: 'voll',
                ...PREVIEW_FRAME,
            },
            style: {},
        },
        values: previewValues({
            [bound('urlaub')]: [true, PLANNED_AT],
            [bound('urlaubBeginn')]: [previewAt(14, 0, 27), PLANNED_AT],
            [bound('urlaubEnde')]: [previewAt(18, 0, 29), PLANNED_AT],
            [bound('urlaubTemperatur')]: [16, PLANNED_AT],
        }),
        socket: objectsSocket(),
        mode: 'light',
        hostAllowsCard: true,
    },
};

export default heatingBoostHolidayScene;
