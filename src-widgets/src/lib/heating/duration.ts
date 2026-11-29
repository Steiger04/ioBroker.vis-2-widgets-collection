/**
 * Durations as a Wertezuordnung stores their unit (ADR-0120): `s` or `min`.
 *
 * @module lib/heating/duration
 * @remarks
 * The reading direction turns a reported amount into milliseconds; the runtime never guesses a
 * unit — a duration without one has no known length. The writing direction (ADR-0120, Nachtrag
 * 2026-11-29) turns the minutes a card chooses into whole units, rounded up, since devices take no
 * fractions: a chosen duration is never cut short.
 */
import type { MappingUnit } from './valueMapping';

/** Milliseconds per unit. */
const MS_PER_UNIT: Readonly<Record<MappingUnit, number>> = { s: 1000, min: 60_000 };

/**
 * Reads a reported amount as a duration.
 *
 * @param amount - The reported number.
 * @param unit - The stored unit.
 * @returns The duration in milliseconds.
 */
export const durationMs = (amount: number, unit: MappingUnit): number => amount * MS_PER_UNIT[unit];

/** Below this a remainder is a floating-point error, not a fraction of a unit. */
const FLOAT_ERROR = 1e-9;

/**
 * Writes a duration as the device takes it — the inverse of {@link durationMs}.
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
