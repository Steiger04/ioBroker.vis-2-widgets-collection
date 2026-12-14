/**
 * The smallest edge of a control of the family's operating types (ADR-0122 Nachtrag „the types one operates“).
 *
 * @module widgets/families/datetime/shared/controlEdge
 * @remarks
 * The neighbours on the wheels and Wochentag keys never fall below it, whatever the Maßstab (a deviation from the shared 40 px, handed to the
 * scale rule as its smallest control edge). Pure.
 */

/** A neighbour on a wheel and a Wochentag key: at least 44 px. */
export const CONTROL_EDGE = 44;
