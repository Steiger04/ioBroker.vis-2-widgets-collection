/**
 * The phase of the moon, and how it is drawn.
 *
 * @module widgets/families/datetime/shared/moon
 * @remarks
 * How far the moon is ahead of the sun on the ecliptic, by the lunar theory of Jean Meeus, „Astronomical Algorithms“
 * (`widgets/families/datetime/shared/moonPosition`): good to a minute. Pure; it needs no place.
 */
import { moonLightOf } from './moonPosition';

/**
 * The phase of the moon.
 *
 * @param at - The time in ms.
 * @returns From 0, the new moon, over 0.5, the full moon, to the next new moon, always less than 1.
 */
export const moonPhase = (at: number): number => moonLightOf(at).phase;

/** The phases by name, from one new moon to the next. */
const NAMES = [
    'new',
    'waxingCrescent',
    'firstQuarter',
    'waxingGibbous',
    'full',
    'waningGibbous',
    'lastQuarter',
    'waningCrescent',
] as const;

/** The name of a phase of the moon. */
export type MoonName = (typeof NAMES)[number];

/**
 * The name of the phase on a day. The new moon, the full moon and the quarters are moments: as in any calendar they
 * have the whole day they fall on, the rest has the days between.
 *
 * @param start - When the day starts, in ms.
 * @param end - When the next one does.
 * @returns The name.
 */
export function moonNameOf(start: number, end: number): MoonName {
    const [before, after] = [start, end].map(at => Math.floor(moonPhase(at) * 4));
    return NAMES[2 * after + (before === after ? 1 : 0)];
}

/** A disc of radius 1. */
const DISC = 'M0-1A1 1 0 0 0 0 1A1 1 0 0 0 0-1';

/**
 * What is inked of a moon of radius 1, filled `evenodd`. The lit part is the bright one on every card: light
 * ink draws it, dark ink draws the rest.
 *
 * @param phase - The phase ({@link moonPhase}).
 * @param view - How it is seen.
 * @param view.south - Whether from the southern hemisphere, where it stands the other way round.
 * @param view.dark - Whether the ink is darker than what it is drawn on.
 * @returns The path.
 */
export function moonInk(phase: number, { south, dark }: { south: boolean; dark: boolean }): string {
    // From the top down along the edge, back up where the light ends.
    const end = Math.cos(2 * Math.PI * phase);
    const right = phase < 0.5 !== south;
    const lit = `M0-1A1 1 0 0 ${Number(right)} 0 1A${Math.abs(end).toFixed(3)} 1 0 0 ${Number(right === end < 0)} 0-1`;
    return dark ? DISC + lit : lit;
}
