/**
 * Gerätestatus preview fixture.
 *
 * @module preview/scenes/heating-device-status
 * @remarks
 * Demo story: the neutral maintenance device of the widget tests at the start size, so
 * the image shows the Voll arrangement: the Kartenkopf with Bezeichnung, Unterzeile and the chip of
 * the heaviest Meldung („Valve faulty“, a Störung), the Meldungsbox with that Störung and the
 * Hinweis „Configuration pending“, and the two groups of condition rows — radio and power
 * (reachable, radio at the device and the central unit in dBm, duty cycle, battery) and valve and
 * device (valve 1 with level and state, configuration, error code). The ids are bound as stored,
 * the objects come through the socket (read seam); the two mappings no role can know — the
 * configuration's and the duty cycle's flag, the valve state's value list — are set as in the
 * panel. The Homematic-Zusatz stays off, as it starts.
 */

import HeatingDeviceStatusCollection from '@/widgets/families/heating/HeatingDeviceStatusCollectionWidget/HeatingDeviceStatusCollection';
import HeatingDeviceStatusCollectionWidget from '@/widgets/families/heating/HeatingDeviceStatusCollectionWidget/HeatingDeviceStatusCollectionWidget';
import { NEUTRAL_MAINTENANCE_DEVICE } from '@/testing/heatingTestDevices';
import { objectsSocket, PREVIEW_FRAME, PREVIEW_NOW, previewId, previewSizeOf, previewValues } from '../heatingFixtures';
import { DEVICE_STATUS_START } from '@/widgets/families/heating/HeatingDeviceStatusCollectionWidget/deviceStatusStages';

import type { PreviewScene } from '../types';

/** A state of the neutral maintenance device by the Bedeutung it binds. */
const bound = (key: keyof typeof NEUTRAL_MAINTENANCE_DEVICE.binding): string =>
    previewId(NEUTRAL_MAINTENANCE_DEVICE.binding[key]);

const heatingDeviceStatusScene: PreviewScene = {
    slug: 'heating-device-status',
    component: HeatingDeviceStatusCollection,
    widgetClass: HeatingDeviceStatusCollectionWidget,
    size: previewSizeOf(DEVICE_STATUS_START),
    now: PREVIEW_NOW,
    context: {
        widget: {
            data: {
                bezeichnung: 'Bathroom',
                unterzeile: 'Radiator thermostat',
                erreichbarkeit: bound('erreichbarkeit'),
                funkGeraet: bound('funkGeraet'),
                funkZentrale: bound('funkZentrale'),
                dutyCycle: bound('dutyCycle'),
                dutyCycleZuordnung: { erreicht: [true], ok: [false] },
                batterieSchwach: bound('batterieSchwach'),
                batteriestand: bound('batteriestand'),
                konfigurationAusstehend: bound('konfigurationAusstehend'),
                konfigurationAusstehendZuordnung: { ausstehend: [true], ok: [false] },
                fehlercode: bound('fehlercode'),
                ventilAnzahl: 1,
                ventil1: bound('ventil1'),
                ventilZustand1: bound('ventilZustand1'),
                ventilZustand1Zuordnung: { justiert: [0], adaption: [1], stoerung: [2] },
                ansicht: 'voll',
                ...PREVIEW_FRAME,
            },
            style: {},
        },
        values: previewValues(),
        socket: objectsSocket(),
        mode: 'light',
        hostAllowsCard: true,
    },
};

export default heatingDeviceStatusScene;
