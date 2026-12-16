/**
 * The main phases of the moon: when it is new, in its first quarter, full and in its last quarter.
 *
 * @module widgets/families/datetime/shared/moonPhases
 * @remarks
 * After Jean Meeus, „Astronomical Algorithms“, chapter 49: the mean phase, corrected by the anomalies of sun and
 * moon and by the planets; good to well under a minute. Pure; the moments are the same everywhere.
 */
import { DAY } from '@/widgets/families/shared/durations';
import type { MoonName } from './moon';
import { SYNODIC_MONTH, TERRESTRIAL_AHEAD } from './moonPosition';
import { cos, sin } from '@/widgets/families/shared/sun';

/** The name of a main phase, in the order the moon passes them. */
export type MainPhaseName = Extract<MoonName, 'new' | 'firstQuarter' | 'full' | 'lastQuarter'>;

const NAMES: readonly MainPhaseName[] = ['new', 'firstQuarter', 'full', 'lastQuarter'];

/** A main phase. */
export interface MainPhase {
    readonly name: MainPhaseName;
    /** When it falls, in ms. */
    readonly at: number;
}

/** The Julian day of the Unix epoch. */
const UNIX_EPOCH = 2440587.5;

/** The new moon of 6 January 2000, from which the lunations count, as a Julian Ephemeris Day. */
const FIRST_NEW_MOON = 2451550.09766;

/** The corrections of the new and the full moon, in days, after the term with the sun's anomaly alone. */
const NEW_AND_FULL_TERMS = (mm: number, m: number, f: number, node: number): number =>
    -0.00111 * sin(mm - 2 * f) -
    0.00057 * sin(mm + 2 * f) -
    0.00042 * sin(3 * mm) -
    0.00017 * sin(node) -
    0.00007 * sin(mm + 2 * m) +
    0.00004 * sin(2 * mm - 2 * f) +
    0.00004 * sin(3 * m) +
    0.00003 * sin(mm + m - 2 * f) +
    0.00003 * sin(2 * mm + 2 * f) -
    0.00003 * sin(mm + m + 2 * f) +
    0.00003 * sin(mm - m + 2 * f) -
    0.00002 * sin(mm - m - 2 * f) -
    0.00002 * sin(3 * mm + m) +
    0.00002 * sin(4 * mm);

/** The planetary arguments of Meeus table 49.A: their start and their step per lunation, and their amplitude. */
const PLANETS: readonly (readonly [number, number, number])[] = [
    [299.77, 0.107408, 325],
    [251.88, 0.016321, 165],
    [251.83, 26.651886, 164],
    [349.42, 36.412478, 126],
    [84.66, 18.206239, 110],
    [141.74, 53.303771, 62],
    [207.14, 2.453732, 60],
    [154.84, 7.30686, 56],
    [34.52, 27.261239, 47],
    [207.19, 0.121824, 42],
    [291.34, 1.844379, 40],
    [161.72, 24.198154, 37],
    [239.56, 25.513099, 35],
    [331.55, 3.592518, 23],
];

/**
 * When a main phase falls.
 *
 * @param k - The lunations since the new moon of 6 January 2000: a whole number for a new moon, a quarter more for
 *   the first quarter, a half for the full moon, three quarters for the last quarter.
 * @returns The moment in ms.
 */
function momentOfPhase(k: number): number {
    const t = k / 1236.85;
    const t2 = t * t;
    const t3 = t2 * t;
    const t4 = t3 * t;
    const mean = FIRST_NEW_MOON + SYNODIC_MONTH * k + 0.00015437 * t2 - 0.00000015 * t3 + 0.00000000073 * t4;
    const e = 1 - 0.002516 * t - 0.0000074 * t2;
    const m = 2.5534 + 29.1053567 * k - 0.0000014 * t2 - 0.00000011 * t3;
    const mm = 201.5643 + 385.81693528 * k + 0.0107582 * t2 + 0.00001238 * t3 - 0.000000058 * t4;
    const f = 160.7108 + 390.67050284 * k - 0.0016118 * t2 - 0.00000227 * t3 + 0.000000011 * t4;
    const node = 124.7746 - 1.56375588 * k + 0.0020672 * t2 + 0.00000215 * t3;
    const quarter = Math.round((k - Math.floor(k)) * 4);

    let correction: number;
    if (quarter === 0 || quarter === 2) {
        const full = quarter === 2;
        correction =
            (full ? -0.40614 : -0.4072) * sin(mm) +
            (full ? 0.17302 : 0.17241) * e * sin(m) +
            (full ? 0.01614 : 0.01608) * sin(2 * mm) +
            (full ? 0.01043 : 0.01039) * sin(2 * f) +
            (full ? 0.00734 : 0.00739) * e * sin(mm - m) -
            (full ? 0.00515 : 0.00514) * e * sin(mm + m) +
            (full ? 0.00209 : 0.00208) * e * e * sin(2 * m) +
            0.00056 * e * sin(2 * mm + m) +
            0.00042 * e * sin(m + 2 * f) +
            0.00038 * e * sin(m - 2 * f) -
            0.00024 * e * sin(2 * mm - m) +
            NEW_AND_FULL_TERMS(mm, m, f, node);
    } else {
        const w =
            0.00306 -
            0.00038 * e * cos(m) +
            0.00026 * cos(mm) -
            0.00002 * cos(mm - m) +
            0.00002 * cos(mm + m) +
            0.00002 * cos(2 * f);
        correction =
            -0.62801 * sin(mm) +
            0.17172 * e * sin(m) -
            0.01183 * e * sin(mm + m) +
            0.00862 * sin(2 * mm) +
            0.00804 * sin(2 * f) +
            0.00454 * e * sin(mm - m) +
            0.00204 * e * e * sin(2 * m) -
            0.0018 * sin(mm - 2 * f) -
            0.0007 * sin(mm + 2 * f) -
            0.0004 * sin(3 * mm) -
            0.00034 * e * sin(2 * mm - m) +
            0.00032 * e * sin(m + 2 * f) +
            0.00032 * e * sin(m - 2 * f) -
            0.00028 * e * e * sin(mm + 2 * m) +
            0.00027 * e * sin(2 * mm + m) -
            0.00017 * sin(node) -
            0.00005 * sin(mm - m - 2 * f) +
            0.00004 * sin(2 * mm + 2 * f) -
            0.00004 * sin(mm + m + 2 * f) +
            0.00004 * sin(mm - 2 * m) +
            0.00003 * sin(mm + m - 2 * f) +
            0.00003 * sin(3 * m) +
            0.00002 * sin(2 * mm - 2 * f) +
            0.00002 * sin(mm - m + 2 * f) -
            0.00002 * sin(3 * mm + m) +
            (quarter === 1 ? w : -w);
    }
    const planets = PLANETS.reduce(
        (sum, [start, step, amplitude], index) =>
            sum + amplitude * sin(start + step * k - (index === 0 ? 0.009173 * t2 : 0)),
        0,
    );
    const ephemerisDay = mean + correction + planets / 1e6;
    return (ephemerisDay - UNIX_EPOCH) * DAY - TERRESTRIAL_AHEAD;
}

/**
 * The next main phases of the moon.
 *
 * @param at - From when, in ms: a phase that falls right then counts.
 * @param count - How many.
 * @returns The phases in the order they fall.
 */
export function mainPhasesFrom(at: number, count: number): MainPhase[] {
    const phases: MainPhase[] = [];
    // Half a lunation back from the mean phase: the true one strays from it by up to about 14 hours.
    let k = Math.floor(((at / DAY + UNIX_EPOCH - FIRST_NEW_MOON) / SYNODIC_MONTH) * 4) / 4 - 0.5;
    while (phases.length < count) {
        const moment = momentOfPhase(k);
        if (moment >= at) {
            phases.push({ name: NAMES[Math.round((k - Math.floor(k)) * 4)], at: moment });
        }
        k += 0.25;
    }
    return phases;
}
