/**
 * Boost und Urlaub field definitions (heating family, ADR-0118 Nachtrag 2026-11-29, ADR-0120, ADR-0123).
 *
 * @remarks
 * The Raumthermostat's binding and widget values (main Bedeutung `soll`, the valve list, `komfort`,
 * `absenk` — the holiday temperature starts at it —, `ansicht`, `inhaltsabstand`) plus the parameters
 * of its ordered writes; their objects are typed by the `${string}Object` index of the common-object
 * fields, their Wertezuordnungen by the `${string}Zuordnung` index.
 */
import type { HeatingThermostatFieldsRxData } from './heating-thermostat-fields';

export interface HeatingBoostHolidayFieldsRxData extends HeatingThermostatFieldsRxData {
    /** Boost duration, written before Boost starts (unit in its Wertezuordnung). */
    boostDauer?: string;
    /** Start of the holiday. */
    urlaubBeginn?: string;
    /** Temperature during the holiday. */
    urlaubTemperatur?: string;
}
