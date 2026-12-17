/**
 * What it is like outside the drawn house: the season, the weather and whether snow lies.
 *
 * @module widgets/families/house/shared/drawing/outside
 * @remarks
 * A `Drawing` is given it and hands it to all its parts: what snow lies on, what grows and what falls reads it here, so
 * no part has to be told, and only the parts it concerns are drawn anew.
 */
import { createContext, useContext } from 'react';

import type { WeatherState } from '../deviceList';
import type { Season } from '../season';

/** What it is like outside. */
export interface Outside {
    /** The season; none without a location. */
    readonly season?: Season;
    /** Whether it is the time of the Christmas tree. */
    readonly christmas: boolean;
    /** The weather; none where nobody knows, which is drawn as a clear sky. */
    readonly weather?: WeatherState;
    /** Whether snow lies. */
    readonly snow: boolean;
}

/** Nothing is known: green, clear and without snow. */
export const NEUTRAL: Outside = { christmas: false, snow: false };

/** What the parts of a drawing read; a `Drawing` provides it. */
export const OutsideContext = createContext(NEUTRAL);

/**
 * What it is like outside the drawing the calling part stands in.
 *
 * @returns The season, the weather and the snow.
 */
export const useDrawnOutside = (): Outside => useContext(OutsideContext);

/**
 * Whether the clouds close the sky: neither sun nor stars are to be seen.
 *
 * @param outside - What it is like outside.
 * @param outside.weather - The weather.
 * @returns Whether they do.
 */
export const isOvercast = ({ weather }: Pick<Outside, 'weather'>): boolean =>
    weather === 'rain' || weather === 'snow' || weather === 'hail';
