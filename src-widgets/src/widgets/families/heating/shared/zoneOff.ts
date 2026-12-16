/**
 * Aus of a Heizzone: where its operating mode is written and how Aus is written (stage-1 spec
 * „Bedienen“; ADR-0120 with its Nachträge).
 *
 * @module widgets/families/heating/shared/zoneOff
 * @remarks
 * A pure module over the Heizzonen-Lesung, read by the status rule (`zoneStatus`: the chip „Aus“
 * by the set-point's minimum) and by a type's actions (the pill Aus, the operating-mode segment).
 * The entry number comes with the Heizzonen-Lesung, bound once to it.
 *
 * - The operating mode is written into „Betriebsart setzen“ while bound, else into „Betriebsart“.
 * - Aus goes through the operating mode's value `aus` where its target maps it, else through the
 *   set-point's real minimum; without either there is no Aus.
 */
import type { MeaningField } from './meaningCatalog';
import type { DeviceValue } from '@/widgets/families/shared/valueMapping';
import type { ZoneReading } from './zoneReading';

/** The Bedeutungen the operating mode is written into. */
export type OperatingModeField = Extract<MeaningField, 'betriebsart' | 'betriebsartSetzen'>;

/** How Aus is written. */
export type ZoneOff =
    /** Through the operating mode: write `value` into `field`. */
    | { readonly kind: 'mode'; readonly field: OperatingModeField; readonly value: DeviceValue }
    /** Through the set-point: write its real minimum. */
    | { readonly kind: 'minimum'; readonly value: number };

/**
 * Where the operating mode is written: „Betriebsart setzen“ while bound, else „Betriebsart“ (a bound
 * „Betriebsart setzen“ never falls back, also where it maps a value not).
 *
 * @param zone - The Heizzonen-Lesung of the zone.
 * @returns The Bedeutung the operating mode is written into.
 */
export const operatingModeTarget = (zone: ZoneReading): OperatingModeField =>
    zone.meaning('betriebsartSetzen').kind === 'unbound' ? 'betriebsart' : 'betriebsartSetzen';

/**
 * How a Heizzone writes Aus: through the operating mode's target where it maps `aus`, else through
 * the set-point's real `common.min` — the one its pick stored (a Hilfs-ID stores the real range
 * only, never an invented 0). The status reads it too (the chip „Aus“ by the minimum).
 *
 * @param zone - The Heizzonen-Lesung of the zone.
 * @returns The way to write Aus; `undefined` when neither the operating mode maps `aus` nor the
 *   set-point has a real minimum.
 */
export function zoneOff(zone: ZoneReading): ZoneOff | undefined {
    const field = operatingModeTarget(zone);
    const value = zone.meaning(field).writeValue('aus');
    if (value !== undefined) {
        return { kind: 'mode', field, value };
    }
    const minimum = zone.meaning('soll').object.minValue;
    return minimum !== undefined ? { kind: 'minimum', value: minimum } : undefined;
}
