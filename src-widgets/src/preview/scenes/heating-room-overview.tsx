/**
 * Raumübersicht preview fixture.
 *
 * @module preview/scenes/heating-room-overview
 * @remarks
 * Demo story: six Heizzonen of a house at the start size, so the image shows the Voll
 * arrangement of ADR-0122 (Nachtrag 2026-11-28): the Kartenkopf with symbol, Bezeichnung, the
 * Zusammenfassung „6 heating zones · 3 heating“ and the Meldungs-Chip „1 message“ (tinted, a Hinweis),
 * above six entry cards in three columns. The cards show the chip rule and the short line of the
 * Raumthermostat: heating from a reported valve, holding with a closed valve, Boost, an open window
 * (cool), a low battery as a Hinweis in the short line, each with actual temperature, humidity and
 * the set-point bar with ±. Every Bedeutung is bound as a pick in the editor stores it —
 * `<field>{n}Object` and its Wertezuordnung — so no read through the socket is needed (the preview
 * socket answers only the theme). Header and footer stay empty as in the palette, the frame keeps
 * its standard padding and elevation.
 */

import HeatingRoomOverviewCollection from '@/widgets/families/heating/HeatingRoomOverviewCollectionWidget/HeatingRoomOverviewCollection';
import { ROOM_OVERVIEW_START } from '@/widgets/families/heating/HeatingRoomOverviewCollectionWidget/roomOverviewStages';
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

/** One demo zone: its name, the reported values and what else its thermostat reports. */
interface DemoZone {
    name: string;
    setpoint: number;
    actual: number;
    humidity: number;
    /** 0 Auto, 1 Manual. */
    mode: 0 | 1;
    /** The level of the zone's valve in %. */
    valve: number;
    boost?: boolean;
    windowOpen?: boolean;
    batteryLow?: boolean;
}

const ZONES: DemoZone[] = [
    { name: 'Living room', setpoint: 21.5, actual: 20.8, humidity: 48, mode: 0, valve: 35 },
    { name: 'Kitchen', setpoint: 20, actual: 20.4, humidity: 55, mode: 0, valve: 0 },
    { name: 'Bath', setpoint: 23, actual: 21.9, humidity: 62, mode: 0, valve: 80, boost: true },
    { name: 'Office', setpoint: 12, actual: 18.6, humidity: 44, mode: 1, valve: 0, windowOpen: true },
    { name: 'Bedroom', setpoint: 18, actual: 18.2, humidity: 51, mode: 0, valve: 0, batteryLow: true },
    { name: "Children's room", setpoint: 20.5, actual: 19.7, humidity: 50, mode: 1, valve: 22 },
];

const data: Record<string, unknown> = {
    eintragAnzahl: ZONES.length,
    ventilAnzahl: ZONES.length,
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
        'luftfeuchte',
        `${device}.humidity`,
        picked(`${device}.humidity`, 'number', { unit: '%', write: false }),
        zone.humidity,
    );
    bind(
        'betriebsart',
        `${device}.mode`,
        picked(`${device}.mode`, 'number', { commonStates: { 0: 'AUTO', 1: 'MANUAL', 2: 'VACATION' } }),
        zone.mode,
    );
    data[`betriebsart${n}Zuordnung`] = { auto: [0], manuell: [1], urlaub: [2] };
    bind('boost', `${device}.boost`, picked(`${device}.boost`, 'boolean'), zone.boost === true);
    data[`boost${n}Zuordnung`] = { an: [true], aus: [false] };
    bind(
        'fenster',
        `${device}.window`,
        picked(`${device}.window`, 'number', { write: false, commonStates: { 0: 'CLOSED', 1: 'OPEN' } }),
        zone.windowOpen ? 1 : 0,
    );
    data[`fenster${n}Zuordnung`] = { zu: [0], offen: [1] };
    bind(
        'batterieSchwach',
        `${device}.lowbat`,
        picked(`${device}.lowbat`, 'boolean', { write: false }),
        zone.batteryLow === true,
    );
    data[`batterieSchwach${n}Zuordnung`] = { schwach: [true], ok: [false] };

    // One valve per zone, in the flat valve list with its zone reference.
    const valve = `demo.0.zone-${n}-valve.level`;
    data[`ventil${n}`] = valve;
    data[`ventil${n}Object`] = picked(valve, 'number', { unit: '%', write: false });
    data[`ventil${n}Zone`] = n;
    values[`${valve}.val`] = zone.valve;
});

const heatingRoomOverviewScene: PreviewScene = {
    slug: 'heating-room-overview',
    component: HeatingRoomOverviewCollection,
    size: previewSizeOf(ROOM_OVERVIEW_START),
    context: {
        widget: { data, style: {} },
        values,
        mode: 'light',
        hostAllowsCard: true,
    },
};

export default heatingRoomOverviewScene;
