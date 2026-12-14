/**
 * Durations as a Wertezuordnung stores their unit (ADR-0120): `s` or `min`.
 *
 * @module widgets/families/heating/HeatingBoostHolidayCollectionWidget/duration
 * @remarks
 * The reading direction is `durationMs` of `widgets/families/shared/timeFormat`; the runtime never guesses
 * a unit — a duration without one has no known length. The heating stores only `s` and `min`
 * (`UNITS`), though the shared grammar reads `h` and `h:mm` as well. The writing direction
 * (ADR-0120, Nachtrag 2026-11-29) turns the minutes a card chooses into whole units, rounded up,
 * since devices take no fractions: a chosen duration is never cut short.
 */
import { MS_PER_UNIT } from '@/widgets/families/shared/timeFormat';
import type { MappingUnit } from '@/widgets/families/heating/shared/valueMapping';

/** Below this a remainder is a floating-point error, not a fraction of a unit. */
const FLOAT_ERROR = 1e-9;

/**
 * Writes a duration as the device takes it — the inverse of `durationMs` (`widgets/families/shared/timeFormat`).
 *
 * @param minutes - The chosen duration in minutes.
 * @param unit - The stored unit.
 * @returns Whole units, rounded up; `undefined` for a negative or invalid duration.
 */
export function deviceDuration(minutes: number, unit: MappingUnit): number | undefined {
    if (!Number.isFinite(minutes) || minutes < 0) {
        return undefined;
    }
    return Math.ceil((minutes * MS_PER_UNIT.min) / MS_PER_UNIT[unit] - FLOAT_ERROR);
}
