/**
 * Verlauf preview fixture.
 *
 * @module preview/scenes/heating-history
 * @remarks
 * Demo story: the neutral thermostat of the widget tests at the start size, so the
 * image shows the Voll arrangement: the Kartenkopf with „Actual now …“, the segment Today / 7 days,
 * the chart of today from midnight to the scene's 17:30 — the actual temperature as a line, the set
 * point as a dashed step (setback at night, comfort from 06:00, away from 08:30, comfort again from
 * 16:00), the valve as muted bars on its own axis — and the legend with the newest values. Actual,
 * set point and valve record in `history.0` (`common.custom` on the test devices' objects); the
 * records come through the socket's `getHistory` (the fake of the widget tests), every 5 min as a
 * history instance logs them. The scene runs on the clock of the heating scenes, so the curve
 * always ends at 17:30.
 */

import HeatingHistoryCollection from '@/widgets/families/heating/HeatingHistoryCollectionWidget/HeatingHistoryCollection';
import HeatingHistoryCollectionWidget from '@/widgets/families/heating/HeatingHistoryCollectionWidget/HeatingHistoryCollectionWidget';
import { NEUTRAL_DEVICE } from '@/testing/heatingTestDevices';
import { historyOver, type RecordedValue } from '@/testing/historyRecords';
import {
    objectsSocket,
    PREVIEW_DEVICES,
    PREVIEW_FRAME,
    PREVIEW_NOW,
    previewAt,
    previewId,
    previewSizeOf,
    previewValues,
} from '../heatingFixtures';
import { HISTORY_START } from '@/widgets/families/heating/HeatingHistoryCollectionWidget/historyStages';

import type { PreviewScene } from '../types';

const IST = previewId(NEUTRAL_DEVICE.binding.ist);
const SOLL = previewId(NEUTRAL_DEVICE.binding.soll);
const VENTIL = previewId(NEUTRAL_DEVICE.binding.ventil);

/** The test devices' objects, actual, set point and valve recording in `history.0`. */
const objects: Record<string, ioBroker.Object> = { ...PREVIEW_DEVICES.objects };
for (const id of [IST, SOLL, VENTIL]) {
    objects[id] = {
        ...objects[id],
        common: { ...objects[id].common, custom: { 'history.0': { enabled: true } } },
    } as ioBroker.Object;
}

const STEP = 5 * 60_000;

/** The set point's changes: setback since last night, comfort, away, comfort. */
const SET_POINT: [number, number][] = [
    [previewAt(22, 0, 25), 17],
    [previewAt(6, 0), 21],
    [previewAt(8, 30), 19],
    [previewAt(16, 0), 21],
];

/** The set point at a moment. */
const setPointAt = (ts: number): number => SET_POINT.filter(([at]) => at <= ts).at(-1)?.[1] ?? 17;

/**
 * A plausible room: the actual temperature follows the set point with a lag (heating up faster
 * than it cools down), the valve opens with the gap and closes once the room has caught up.
 */
function simulate(): { ist: RecordedValue[]; ventil: RecordedValue[] } {
    const ist: RecordedValue[] = [];
    const ventil: RecordedValue[] = [];
    let temperature = 17.4;
    for (let ts = previewAt(0, 0, 25); ts <= PREVIEW_NOW; ts += STEP) {
        const gap = setPointAt(ts) - temperature;
        const valve = Math.max(0, Math.min(100, Math.round(gap * 70)));
        temperature += gap > 0 ? valve * 0.0018 : gap * 0.025;
        // A slight wobble, deterministic, so the line reads as measured.
        const measured = Math.round((temperature + 0.08 * Math.sin(ts / 2_700_000)) * 10) / 10;
        ist.push({ ts, val: measured });
        ventil.push({ ts, val: valve });
    }
    return { ist, ventil };
}

const { ist, ventil } = simulate();
const lastIst = ist.at(-1)!;
const lastVentil = ventil.at(-1)!;

const heatingHistoryScene: PreviewScene = {
    slug: 'heating-history',
    component: HeatingHistoryCollection,
    widgetClass: HeatingHistoryCollectionWidget,
    size: previewSizeOf(HISTORY_START),
    now: PREVIEW_NOW,
    context: {
        widget: {
            data: {
                bezeichnung: 'Living room',
                ist: IST,
                soll: SOLL,
                ventilAnzahl: 1,
                ventil1: VENTIL,
                ansicht: 'voll',
                ...PREVIEW_FRAME,
            },
            style: {},
        },
        values: previewValues({
            [IST]: [lastIst.val, lastIst.ts],
            [SOLL]: [setPointAt(PREVIEW_NOW), SET_POINT.at(-1)![0]],
            [VENTIL]: [lastVentil.val, lastVentil.ts],
        }),
        socket: {
            ...objectsSocket(objects),
            getHistory: historyOver({
                [IST]: ist,
                [SOLL]: SET_POINT.map(([ts, val]) => ({ ts, val })),
                [VENTIL]: ventil,
            }).getHistory,
        },
        mode: 'light',
        hostAllowsCard: true,
    },
};

export default heatingHistoryScene;
