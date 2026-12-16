/**
 * The course of the sun over a day, and the tracks it draws over the year: how high it stands, above and below the
 * horizon.
 *
 * @module widgets/families/datetime/shared/sunCurve
 * @remarks
 * Drawn from the same height as sunrise and sunset (`widgets/families/shared/sun`), so it meets its horizon at the
 * times written beside it, and along the day as it passes: one of 23 or 25 hours is as wide as any other.
 * Its measure is the year of its place, not the day: the horizon stays where it is, and a day in December is
 * as low as it really is beside one in June. The Jahresspuren are the courses of the days between the solstices, as a
 * pinhole camera exposed for half a year (a solargraph) keeps them. Heights are drawn by their logarithm, for a low sun
 * to stand out; the course passes the horizon without a bend. Pure.
 */
import { DAY, HOUR } from '@/widgets/families/shared/durations';
import { HORIZON, sunHeight, type GeoPoint } from '@/widgets/families/shared/sun';

/** A point of the curve, in shares of its width and, from the top, of its height. */
export interface CurvePoint {
    readonly x: number;
    readonly y: number;
}

/** A point of the course of the sun. */
export interface CoursePoint extends CurvePoint {
    /** How high the sun stands there, in degrees above the horizon it rises over. */
    readonly height: number;
}

/** The course of the sun over a day among those of the year. */
export interface SunCourse {
    /** The course from midnight to midnight, with a point at every rise and set. */
    readonly points: readonly CoursePoint[];
    /** Its stretches above the horizon, each from a rise or the start of the day to a set or its end. */
    readonly daylight: readonly (readonly CoursePoint[])[];
    /** The Jahresspuren: the stretches above the horizon of the days from the June to the December solstice. */
    readonly tracks: readonly (readonly (readonly CoursePoint[])[])[];
    /** Where the horizon lies, in shares of its height from the top. */
    readonly horizon: number;
    /**
     * Where the sun stands at a moment of the day.
     *
     * @param at - The moment, in ms.
     * @returns The point of the course.
     */
    readonly sunAt: (at: number) => CoursePoint;
}

/** How many points the course of the day has, and how many a Jahresspur, besides those on the horizon. */
const STEPS = { course: 288, track: 96 } as const;

/** How many Jahresspuren there are, the solstices among them: about one every other week. */
const TRACKS = 13;

/** The days from the June solstice to the December solstice. */
const HALF_YEAR = 183;

/** From how many degrees on the drawing draws a height together, above and below the horizon. */
const SOFT = { day: 12, night: 3.2 } as const;

/** The least heights drawn, in degrees: where the sun hardly rises or sets all year, the horizon keeps its place. */
const LEAST = { day: 8, night: 12 } as const;

/** How far below the horizon the sun still lights the sky well, in degrees: the civil dusk. */
const DUSK = 6;

/** A height as it is drawn: the logarithm of it, one to one at the horizon. */
const drawnHeight = (height: number): number =>
    height < 0 ? -SOFT.night * Math.log(1 - height / SOFT.night) : SOFT.day * Math.log(1 + height / SOFT.day);

/** A moment of a day as a share of it, and how high the sun stands then. */
interface Sample {
    readonly x: number;
    readonly height: number;
}

/** The heights over a day that starts at a moment, with one of 0 between any two on both sides of the horizon. */
function samplesOf(from: number, length: number, place: GeoPoint, steps: number): Sample[] {
    const samples: Sample[] = [];
    let last: Sample | undefined;
    for (let step = 0; step <= steps; step++) {
        const x = step / steps;
        const sample = { x, height: sunHeight(from + x * length, place) - HORIZON };
        if (last && last.height < 0 !== sample.height < 0) {
            const share = last.height / (last.height - sample.height);
            samples.push({ x: last.x + share * (x - last.x), height: 0 });
        }
        samples.push(sample);
        last = sample;
    }
    return samples;
}

/** The stretches of a course above the horizon. */
function aboveOf(points: readonly CoursePoint[]): CoursePoint[][] {
    const stretches: CoursePoint[][] = [];
    let open: CoursePoint[] = [];
    for (const point of points) {
        if (point.height >= 0) {
            open.push(point);
        }
        if (point.height < 0 && open.length) {
            stretches.push(open);
            open = [];
        }
    }
    return [...stretches, open].filter(({ length }) => length > 1);
}

/**
 * The course of the sun over a day.
 *
 * @param day - The day at its place.
 * @param day.from - When it starts, in ms.
 * @param day.to - When it ends.
 * @param day.place - The place.
 * @returns The course.
 */
export function sunCourse({
    from,
    to,
    place,
}: {
    readonly from: number;
    readonly to: number;
    readonly place: GeoPoint;
}): SunCourse {
    const day = samplesOf(from, to - from, place, STEPS.course);
    // Whole days from this one, so that noon stays where it is on the clock of the day.
    const solstice = Math.round((Date.UTC(new Date(from + 12 * HOUR).getUTCFullYear(), 5, 21) - from) / DAY);
    const tracks = Array.from({ length: TRACKS }, (_track, index) => {
        const days = solstice + Math.round((index * HALF_YEAR) / (TRACKS - 1));
        return samplesOf(from + days * DAY, to - from, place, STEPS.track);
    });

    const heights = [day, ...tracks].flatMap(samples => samples.map(({ height }) => height));
    const top = drawnHeight(Math.max(LEAST.day, ...heights));
    const whole = top - drawnHeight(Math.min(-LEAST.night, ...heights));
    const pointOf = ({ x, height }: Sample): CoursePoint => ({ x, height, y: (top - drawnHeight(height)) / whole });

    const points = day.map(pointOf);
    return {
        points,
        daylight: aboveOf(points),
        tracks: tracks.map(samples => aboveOf(samples.map(pointOf))),
        horizon: top / whole,
        sunAt: at => pointOf({ x: (at - from) / (to - from), height: sunHeight(at, place) - HORIZON }),
    };
}

/**
 * How much of its light one sees of the sun: all of it while it is up, nothing once the dusk is over.
 *
 * @param height - How high it stands, in degrees above the horizon it rises over.
 * @returns The share, 0 to 1.
 */
export const glowOf = (height: number): number => Math.min(1, Math.max(0, 1 + height / DUSK));
