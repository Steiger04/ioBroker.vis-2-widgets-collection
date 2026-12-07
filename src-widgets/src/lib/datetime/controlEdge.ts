/**
 * The smallest edge of a control of the family's operating types (ADR-0122 Nachtrag „the types one operates“).
 *
 * @module lib/datetime/controlEdge
 * @remarks
 * ± and Wochentag keys never fall below it, whatever the Maßstab (a deviation from the shared 40 px, handed to the
 * scale rule as its smallest control edge). Pure.
 */

/** ± and Wochentag keys: at least 44 px. */
export const CONTROL_EDGE = 44;
