/**
 * Servicemeldungen preview fixture.
 *
 * @module preview/scenes/heating-service-messages
 * @remarks
 * Demo story: the three devices of the widget tests at the start size, so the image
 * shows the Voll arrangement: the Kartenkopf with the second line „4 messages on 3 devices“ and the
 * Meldungs-Chip „4 messages“ in the tone of the heaviest (a Störung), the list with the Störungen
 * first — the bathroom thermostat not reachable, error code 3 at the maintenance device — then the
 * two low batteries as Hinweise, each newest first, and the footer with the duty cycle of the
 * central unit. The devices are bound as stored ids, their objects come through the socket (read
 * seam); the central unit's duty cycle is a demo data point stored with its object as a pick stores
 * it. The Homematic-Zusatz stays off, as it starts.
 */

import HeatingServiceMessagesCollection from '@/widgets/families/heating/HeatingServiceMessagesCollectionWidget/HeatingServiceMessagesCollection';
import HeatingServiceMessagesCollectionWidget from '@/widgets/families/heating/HeatingServiceMessagesCollectionWidget/HeatingServiceMessagesCollectionWidget';
import { NEUTRAL_DEVICE, NEUTRAL_MAINTENANCE_DEVICE, NEUTRAL_PAIR_DEVICE } from '@/testing/heatingTestDevices';
import { objectsSocket, PREVIEW_FRAME, PREVIEW_NOW, previewId, previewSizeOf, previewValues } from '../heatingFixtures';
import { SERVICE_MESSAGES_START } from '@/widgets/families/heating/HeatingServiceMessagesCollectionWidget/serviceMessagesStages';

import type { PreviewScene } from '../types';

/** The neutral device's reachability and battery. */
const N = {
    erreichbarkeit: previewId(NEUTRAL_DEVICE.binding.erreichbarkeit),
    batterie: previewId(NEUTRAL_DEVICE.binding.batterieSchwach),
};
/** The same place in the neutral pair device. */
const pairOf = (id: string): string => previewId(`${NEUTRAL_PAIR_DEVICE.id}${id.slice(NEUTRAL_DEVICE.id.length)}`);
const P = {
    erreichbarkeit: pairOf(NEUTRAL_DEVICE.binding.erreichbarkeit),
    batterie: pairOf(NEUTRAL_DEVICE.binding.batterieSchwach),
};
/** The neutral maintenance device's reachability, battery and error code. */
const M = {
    erreichbarkeit: previewId(NEUTRAL_MAINTENANCE_DEVICE.binding.erreichbarkeit),
    batterie: previewId(NEUTRAL_MAINTENANCE_DEVICE.binding.batterieSchwach),
    fehlercode: previewId(NEUTRAL_MAINTENANCE_DEVICE.binding.fehlercode),
};

/** The central unit's duty cycle: a demo data point, not a test device. */
const DUTY_CYCLE_CENTRAL = 'demo.0.ccu.dutyCycle';

/** Points in time the reports changed at, local time. */
const T0 = new Date(2026, 10, 20, 8, 0).getTime();
const T1 = new Date(2026, 10, 24, 21, 40).getTime();
const T2 = new Date(2026, 10, 22, 8, 0).getTime();
const T3 = new Date(2026, 10, 26, 6, 15).getTime();

const heatingServiceMessagesScene: PreviewScene = {
    slug: 'heating-service-messages',
    component: HeatingServiceMessagesCollection,
    widgetClass: HeatingServiceMessagesCollectionWidget,
    size: previewSizeOf(SERVICE_MESSAGES_START),
    now: PREVIEW_NOW,
    context: {
        widget: {
            data: {
                eintragAnzahl: 3,
                bezeichnung1: 'Bathroom',
                erreichbarkeit1: N.erreichbarkeit,
                bezeichnung2: 'Living room',
                erreichbarkeit2: P.erreichbarkeit,
                batterieSchwach2: P.batterie,
                bezeichnung3: 'Hallway',
                erreichbarkeit3: M.erreichbarkeit,
                batterieSchwach3: M.batterie,
                fehlercode3: M.fehlercode,
                dutyCycleZentrale: DUTY_CYCLE_CENTRAL,
                dutyCycleZentraleObject: {
                    _id: DUTY_CYCLE_CENTRAL,
                    name: 'Duty cycle',
                    type: 'number',
                    unit: '%',
                    write: false,
                    onlyDisplay: false,
                },
                ansicht: 'voll',
                ...PREVIEW_FRAME,
            },
            style: {},
        },
        // Bathroom not reachable, the living room's battery low, the hallway's battery low with
        // error 3 since this morning.
        values: {
            ...previewValues({
                [N.erreichbarkeit]: [false, T1],
                [P.batterie]: [true, T2],
                [M.batterie]: [true, T0],
                [M.fehlercode]: [3, T3],
            }),
            [`${DUTY_CYCLE_CENTRAL}.val`]: 12,
            [`${DUTY_CYCLE_CENTRAL}.ack`]: true,
            [`${DUTY_CYCLE_CENTRAL}.ts`]: PREVIEW_NOW,
            [`${DUTY_CYCLE_CENTRAL}.lc`]: PREVIEW_NOW,
            [`${DUTY_CYCLE_CENTRAL}.q`]: 0,
        },
        socket: objectsSocket(),
        mode: 'light',
        hostAllowsCard: true,
    },
};

export default heatingServiceMessagesScene;
