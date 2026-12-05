/**
 * The phase of the moon, and how it is drawn.
 *
 * @module lib/datetime/moon
 * @remarks
 * How far the moon is ahead of the sun on the ecliptic, by the largest terms of the lunar theory in Jean Meeus,
 * „Astronomical Algorithms“: good to half an hour. Pure; it needs no place.
 */
import { centuriesOf, sin, sunLongitude } from './sun';

/** The apparent longitude of the moon on the ecliptic, in degrees. */
function moonLongitude(centuries: number): number {
    const mean = 218.31645 + 481267.88124 * centuries;
    const elongation = 297.85019 + 445267.11145 * centuries;
    const sunAnomaly = 357.52911 + 35999.05029 * centuries;
    const anomaly = 134.9634 + 477198.86751 * centuries;
    const latitude = 93.27209 + 483202.01753 * centuries;
    return (
        mean +
        6.288774 * sin(anomaly) +
        1.274027 * sin(2 * elongation - anomaly) +
        0.658314 * sin(2 * elongation) +
        0.213618 * sin(2 * anomaly) -
        0.185116 * sin(sunAnomaly) -
        0.114332 * sin(2 * latitude)
    );
}

/**
 * The phase of the moon.
 *
 * @param at - The time in ms.
 * @returns From 0, the new moon, over 0.5, the full moon, to the next new moon, always less than 1.
 */
export function moonPhase(at: number): number {
    const centuries = centuriesOf(at);
    const ahead = (moonLongitude(centuries) - sunLongitude(centuries)) / 360;
    return ahead - Math.floor(ahead);
}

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
