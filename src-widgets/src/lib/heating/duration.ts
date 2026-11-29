/**
 * Durations as a Wertezuordnung stores their unit (ADR-0120): `s` or `min`.
 *
 * @module lib/heating/duration
 * @remarks
 * The reading direction turns a reported amount into milliseconds; the runtime never guesses a
 * unit — a duration without one has no known length.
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
