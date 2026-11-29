/**
 * Where a Heizzone's Urlaub is written (ADR-0120 Nachtrag 2026-11-29): its trigger, the way off, the
 * time format of its points in time, and whether it may be planned at all.
 *
 * @module lib/heating/holidayWrites
 * @remarks
 * A pure module over the Heizzonen-Lesung, read by the Urlaub surface of Boost und Urlaub and by the
 * panel's notice that it only shows.
 *
 * - **Trigger:** `urlaub` = an where it is writable and maps it; else the first of „Betriebsart
 *   setzen“ and „Betriebsart“ that is writable and maps `urlaub` — on HmIP „Betriebsart setzen“
 *   (`CONTROL_MODE`) knows only Auto and Manuell, the Urlaub starts through `SET_POINT_MODE` = 2.
 * - **Off:** `urlaub` = aus where it is writable and maps it, else a return to Auto (else Manuell)
 *   through the operating mode's target, as the Raumthermostat ends an Urlaub (`zoneOff`
 *   `operatingModeTarget`).
 * - **Points in time** are written in their stored time format (`timePoint`); one without a format
 *   the writer can write counts as not writable.
 * - **Plannable:** a writable Ende with its time format and a trigger.
 */
import { deviceTimePoint } from './timePoint';
import { operatingModeTarget } from './zoneOff';
import type { NeutralKey } from './meaningCatalog';
import type { WriteStep } from './useOrderedWrite';
import type { ZoneReading } from './zoneReading';

/** Whether a step's target is writable and maps its neutral value. */
const writes = (zone: ZoneReading, field: WriteStep['field'], neutral: NeutralKey): boolean => {
    const target = zone.meaning(field);
    return target.writable && target.writeValue(neutral) !== undefined;
};

/**
 * The stored time format of a writable point in time of the Urlaub.
 *
 * @param zone - The Heizzonen-Lesung of the zone.
 * @param field - Beginn or Ende.
 * @returns The format; none while unbound, not writable or without a format the writer can write.
 */
export function holidayTimeFormat(zone: ZoneReading, field: 'urlaubBeginn' | 'urlaubEnde'): string | undefined {
    const reading = zone.meaning(field);
    const format = reading.mapping?.zeitformat;
    return reading.writable && format && deviceTimePoint(0, format) !== undefined ? format : undefined;
}

/**
 * The step that switches the Urlaub on.
 *
 * @param zone - The Heizzonen-Lesung of the zone.
 * @returns The trigger; none where nothing may start it.
 */
export function holidayTrigger(zone: ZoneReading): WriteStep | undefined {
    if (writes(zone, 'urlaub', 'an')) {
        return { field: 'urlaub', neutral: 'an' };
    }
    const mode = (['betriebsartSetzen', 'betriebsart'] as const).find(field => writes(zone, field, 'urlaub'));
    return mode ? { field: mode, neutral: 'urlaub' } : undefined;
}

/**
 * The step that switches the Urlaub off (also a geplant one).
 *
 * @param zone - The Heizzonen-Lesung of the zone.
 * @returns The step; none where nothing may end it.
 */
export function holidayOff(zone: ZoneReading): WriteStep | undefined {
    if (writes(zone, 'urlaub', 'aus')) {
        return { field: 'urlaub', neutral: 'aus' };
    }
    const target = operatingModeTarget(zone);
    const neutral = (['auto', 'manuell'] as const).find(key => writes(zone, target, key));
    return neutral ? { field: target, neutral } : undefined;
}

/**
 * Whether the Urlaub may be planned: a writable Ende with its time format and a trigger.
 *
 * @param zone - The Heizzonen-Lesung of the zone.
 * @returns Whether switching on may be written.
 */
export const holidayPlannable = (zone: ZoneReading): boolean =>
    holidayTimeFormat(zone, 'urlaubEnde') !== undefined && holidayTrigger(zone) !== undefined;
