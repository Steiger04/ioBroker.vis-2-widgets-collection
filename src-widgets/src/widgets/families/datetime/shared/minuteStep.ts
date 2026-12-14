/**
 * The Minutenschritt of the types one sets a time on (ADR-0136 no. 4, ADR-0142 no. 7): its choices as stored, its
 * default, and how a stored one reads.
 *
 * @module widgets/families/datetime/shared/minuteStep
 */

/** The Minutenschritte, stored as text like every choice of the family. */
export const MINUTE_STEPS = ['1', '5', '10', '15', '30'] as const;

/** The Minutenschritt of a fresh widget. */
export const DEFAULT_MINUTE_STEP = '5';

/**
 * The Minutenschritt in minutes: an unknown stored value reads as the default (a field of the operation, spec
 * „Unbekannte gespeicherte Werte“).
 *
 * @param stored - The stored `minutenschritt`.
 * @returns The step in minutes.
 */
export const minuteStepOf = (stored: unknown): number =>
    Number((MINUTE_STEPS as readonly unknown[]).includes(String(stored)) ? stored : DEFAULT_MINUTE_STEP);
