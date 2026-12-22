/**
 * The colours things have, whatever the light: those of the drawing by day (ADR-0147), so it is the same house.
 *
 * @module widgets/families/house/shared/rendering/workshop/look/colors
 */
import { phaseColors, type PhaseColor } from '../../../drawing/dayPhase';
import type { OutsideDescription } from '../../../drawing/pictureDescription';

/** The colours of a scene. */
export type Colors = Readonly<Record<PhaseColor, string>>;

/**
 * The colours of a season; without one, as without a location, it is as green as in summer.
 *
 * @param outside - What it is like outside.
 * @param outside.season - The season.
 * @param outside.snow - Whether snow lies: then the hills are white.
 * @returns The colours.
 */
export const colorsOf = ({ season, snow }: Pick<OutsideDescription, 'season' | 'snow'>): Colors =>
    phaseColors('day', { season, christmas: false, snow });
