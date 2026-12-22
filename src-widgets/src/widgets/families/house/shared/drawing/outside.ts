/**
 * What it is like outside the drawn house: the season, the weather and whether snow lies.
 *
 * @module widgets/families/house/shared/drawing/outside
 * @remarks
 * A `Drawing` is given it and hands it to all its parts: what snow lies on, what grows and what falls reads it here, so
 * no part has to be told, and only the parts it concerns are drawn anew.
 */
import { createContext, useContext } from 'react';

import { HORIZON } from '@/widgets/families/shared/sun';
import type { WeatherState } from '../deviceList';
import type { Season } from '../season';
import type { DayPhase } from './dayPhase';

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

/** How much of the sky the clouds take; a weather nobody knows is a clear one. */
export type Clouds = 'none' | 'some' | 'closed';

/**
 * The clouds in the sky: where something falls they close it.
 *
 * @param outside - What it is like outside.
 * @param outside.weather - The weather.
 * @returns How much of it they take.
 */
export const cloudsOf = ({ weather }: Pick<Outside, 'weather'>): Clouds =>
    weather === 'rain' || weather === 'snow' || weather === 'hail' ? 'closed' : weather === 'clouds' ? 'some' : 'none';

/**
 * Whether the clouds close the sky: neither sun nor stars are to be seen.
 *
 * @param outside - What it is like outside.
 * @returns Whether they do.
 */
export const isOvercast = (outside: Pick<Outside, 'weather'>): boolean => cloudsOf(outside) === 'closed';

/** The light outside at a moment. */
export interface LightOutside {
    readonly phase: DayPhase;
    /** The height of the sun in degrees; none without a location. */
    readonly sun?: number;
    readonly outside: Outside;
}

/**
 * The sun as far as it is to be seen.
 *
 * @param light - The light outside.
 * @param light.sun - The height of the sun.
 * @param light.outside - What it is like outside.
 * @returns Its height in degrees; none below the horizon, behind closed clouds or without a location.
 */
export const seenSun = ({ sun, outside }: Pick<LightOutside, 'sun' | 'outside'>): number | undefined =>
    sun !== undefined && sun > HORIZON && !isOvercast(outside) ? sun : undefined;

/** The height of the sun in degrees and where its middle stands from the top, in percent, between them in line. */
const CLIMB = [
    [HORIZON, 78],
    [6, 46],
    [60, 18],
] as const;

/**
 * Where the middle of the sun is seen in a picture.
 *
 * @param height - Its height in degrees.
 * @returns How far from the top, in percent.
 */
export function sunTop(height: number): number {
    const to = CLIMB.findIndex(([step]) => height < step);
    if (to < 1) {
        return CLIMB[CLIMB.length - 1][1];
    }
    const [fromHeight, fromTop] = CLIMB[to - 1];
    const [toHeight, toTop] = CLIMB[to];
    return Math.round(fromTop + ((height - fromHeight) / (toHeight - fromHeight)) * (toTop - fromTop));
}
