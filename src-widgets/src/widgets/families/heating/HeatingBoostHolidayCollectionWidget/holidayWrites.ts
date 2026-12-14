/**
 * Where a Heizzone's Urlaub is written (ADR-0120 Nachtrag 2026-11-29): its trigger, the way off, the
 * time format of its points in time, and whether it may be planned at all.
 *
 * @module widgets/families/heating/HeatingBoostHolidayCollectionWidget/holidayWrites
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
 *
 * Whether a step exists is the write module's step question (`widgets/families/heating/shared/useOrderedWrite`
 * `stepExists`, ADR-0120 Nachtrag 2026-11-30 K5).
 */
import { deviceTimePoint } from '@/widgets/families/heating/shared/timePoint';
import { stepExists, type WriteStep } from '@/widgets/families/heating/shared/useOrderedWrite';
import { operatingModeTarget } from '@/widgets/families/heating/shared/zoneOff';
import type { ZoneReading } from '@/widgets/families/heating/shared/zoneReading';

/**
 * The stored time format of a writable point in time of the Urlaub.
 *
 * @param zone - The Heizzonen-Lesung of the zone.
 * @param field - Beginn or Ende.
 * @returns The format; none while unbound, not writable or without a format the writer can write.
 */
export function holidayTimeFormat(zone: ZoneReading, field: 'urlaubBeginn' | 'urlaubEnde'): string | undefined {
    const format = zone.meaning(field).mapping?.zeitformat;
    // A point in time in that format as the step would carry it: the step question decides.
    const probe = format ? deviceTimePoint(0, format) : undefined;
    return format && probe !== undefined && stepExists(zone, { field, value: probe }) ? format : undefined;
}

/**
 * The step that switches the Urlaub on.
 *
 * @param zone - The Heizzonen-Lesung of the zone.
 * @returns The trigger; none where nothing may start it.
 */
export function holidayTrigger(zone: ZoneReading): WriteStep | undefined {
    const steps: WriteStep[] = [
        { field: 'urlaub', neutral: 'an' },
        { field: 'betriebsartSetzen', neutral: 'urlaub' },
        { field: 'betriebsart', neutral: 'urlaub' },
    ];
    return steps.find(step => stepExists(zone, step));
}

/**
 * The step that switches the Urlaub off (also a geplant one).
 *
 * @param zone - The Heizzonen-Lesung of the zone.
 * @returns The step; none where nothing may end it.
 */
export function holidayOff(zone: ZoneReading): WriteStep | undefined {
    const target = operatingModeTarget(zone);
    const steps: WriteStep[] = [
        { field: 'urlaub', neutral: 'aus' },
        { field: target, neutral: 'auto' },
        { field: target, neutral: 'manuell' },
    ];
    return steps.find(step => stepExists(zone, step));
}

/**
 * Whether the Urlaub may be planned: a writable Ende with its time format and a trigger.
 *
 * @param zone - The Heizzonen-Lesung of the zone.
 * @returns Whether switching on may be written.
 */
export const holidayPlannable = (zone: ZoneReading): boolean =>
    holidayTimeFormat(zone, 'urlaubEnde') !== undefined && holidayTrigger(zone) !== undefined;
