/**
 * The colours things have, whatever the light: those of the drawing by day (ADR-0147), so it is the same house.
 *
 * @module widgets/families/house/shared/rendering/workshop/look/colors
 */
import { phaseColors, type PhaseColor } from '../../../drawing/dayPhase';
import type { Season } from '../../../season';

/** The colours of a scene. */
export type Colors = Readonly<Record<PhaseColor, string>>;

/**
 * The colours of a season.
 *
 * @param season - The season; none without a location, which is as green as in summer.
 * @returns The colours.
 */
export const colorsOf = (season?: Season): Colors => phaseColors('day', { season, christmas: false, snow: false });
