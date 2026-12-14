/**
 * Fußbodenheizung preview fixture.
 *
 * @module preview/scenes/heating-floor
 * @remarks
 * Demo story: a floor distributor with twelve circuits and four Heizzonen at the start size,
 * so the image shows the Voll arrangement of ADR-0122 (Nachtrag 2026-11-28): the
 * Kartenkopf with symbol, Bezeichnung, „12 heating circuits · 8 assigned“ and the chip „6 of 8
 * circuits open“ (heizt), the circuit bars in circuit order — open ones filled, closed ones empty,
 * the four not assigned dashed with „–“ —, the zone buttons and the detail bar of the selected zone.
 * The first zone (selected at the start) is a bedroom heated by the non-adjacent circuits 8 and 12,
 * as on the reference installation, so its circuits stand out and the detail bar reads „Circuits 8
 * and 12“. Every zone's Bedeutung is bound as a pick in the editor stores it — `<field>{n}Object`
 * and its Wertezuordnung — so no read through the socket is needed (the preview socket answers only
 * the theme). Header and footer stay empty as in the palette, the frame keeps its standard padding
 * and elevation.
 */

import HeatingFloorCollection from '@/widgets/families/heating/HeatingFloorCollectionWidget/HeatingFloorCollection';
import { FLOOR_HEATING_START } from '@/widgets/families/heating/HeatingFloorCollectionWidget/floorHeatingStages';
import { previewSizeOf } from '../heatingFixtures';

import type { PreviewScene } from '../types';

/** The object a pick stores for a data point (a Hilfs-ID: the real range only, no root fields). */
const picked = (id: string, type: string, extra: Record<string, unknown> = {}): Record<string, unknown> => ({
    _id: id,
    name: id,
    type,
    write: true,
    onlyDisplay: false,
    ...extra,
});

/** One demo zone: its name and the reported values of its thermostat. */
interface DemoZone {
    name: string;
    setpoint: number;
    actual: number;
    /** 0 Auto, 1 Manual. */
    mode: 0 | 1;
}

const ZONES: DemoZone[] = [
    { name: 'Bedroom', setpoint: 19, actual: 18.4, mode: 0 },
    { name: 'Living room', setpoint: 21.5, actual: 20.6, mode: 0 },
    { name: 'Kitchen', setpoint: 20, actual: 20.3, mode: 1 },
    { name: 'Bath', setpoint: 23, actual: 21.8, mode: 0 },
];

/** The twelve circuits in circuit order: the zone each heats (none: not assigned) and its level in %. */
const CIRCUITS: { zone?: number; level: number }[] = [
    { zone: 2, level: 45 },
    { zone: 2, level: 45 },
    { zone: 2, level: 40 },
    { zone: 3, level: 0 },
    { zone: 3, level: 0 },
    { zone: 4, level: 80 },
    { level: 0 },
    { zone: 1, level: 20 },
    { level: 0 },
    { level: 0 },
    { level: 0 },
    { zone: 1, level: 25 },
];

const data: Record<string, unknown> = {
    bezeichnung: 'Distributor upper floor',
    eintragAnzahl: ZONES.length,
    ventilAnzahl: CIRCUITS.length,
    komfort: 21,
    absenk: 17,
    ansicht: 'voll',
    // The frame's standard (ADR-0117) as a placed widget inherits it; the preview provider gets no
    // frame keys, so the scene states it.
    basePadding: 1,
    baseElevation: 4,
};
const values: Record<string, unknown> = {};

ZONES.forEach((zone, index) => {
    const n = index + 1;
    const device = `demo.0.zone-${n}-thermostat`;
    const bind = (field: string, id: string, object: Record<string, unknown>, value: unknown): void => {
        data[`${field}${n}`] = id;
        data[`${field}${n}Object`] = object;
        values[`${id}.val`] = value;
    };
    data[`bezeichnung${n}`] = zone.name;
    bind(
        'soll',
        `${device}.setpoint`,
        picked(`${device}.setpoint`, 'number', { unit: '°C', minValue: 4.5, maxValue: 30.5, step: 0.5 }),
        zone.setpoint,
    );
    bind(
        'ist',
        `${device}.temperature`,
        picked(`${device}.temperature`, 'number', { unit: '°C', write: false }),
        zone.actual,
    );
    bind(
        'betriebsart',
        `${device}.mode`,
        picked(`${device}.mode`, 'number', { commonStates: { 0: 'AUTO', 1: 'MANUAL', 2: 'VACATION' } }),
        zone.mode,
    );
    data[`betriebsart${n}Zuordnung`] = { auto: [0], manuell: [1], urlaub: [2] };
});

CIRCUITS.forEach(({ zone, level }, index) => {
    const m = index + 1;
    const id = `demo.0.distributor.${m}.level`;
    data[`ventil${m}`] = id;
    data[`ventil${m}Object`] = picked(id, 'number', { unit: '%' });
    if (zone !== undefined) {
        data[`ventil${m}Zone`] = zone;
    }
    values[`${id}.val`] = level;
});

const heatingFloorScene: PreviewScene = {
    slug: 'heating-floor',
    component: HeatingFloorCollection,
    size: previewSizeOf(FLOOR_HEATING_START),
    context: {
        widget: { data, style: {} },
        values,
        mode: 'light',
        hostAllowsCard: true,
    },
};

export default heatingFloorScene;
