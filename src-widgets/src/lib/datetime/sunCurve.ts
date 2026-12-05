/**
 * The course of the sun over a day: how high it stands, above and below the horizon.
 *
 * @module lib/datetime/sunCurve
 * @remarks
 * Drawn from the same height as sunrise and sunset (`lib/datetime/sun`), so it meets its horizon at the
 * times written beside it, and along the day as it passes: one of 23 or 25 hours is as wide as any other.
 * It always fills its height; the night takes less of it than the day. Pure.
 */
import { HORIZON, sunHeight, type GeoPoint } from './sun';

/** A point of the curve, in shares of its width and, from the top, of its height. */
export interface CurvePoint {
    readonly x: number;
    readonly y: number;
}

/** A stretch of the curve that is all alike. */
export interface CurveStretch {
    /** Whether the sun is up. */
    readonly light: boolean;
    /** Whether it has passed. */
    readonly past: boolean;
    readonly points: readonly CurvePoint[];
}

/** The curve of a day. */
export interface SunCurve {
    /** Its stretches, one after the other; each starts where the last one ends. */
    readonly stretches: readonly CurveStretch[];
    /** Where the horizon lies, in shares of its height from the top. */
    readonly horizon: number;
    /** Where the sun stands now. */
    readonly sun: CurvePoint;
    /** How much of its light one sees now: all of it while it is up, nothing once the dusk is over. */
    readonly glow: number;
}

const STEP = 5 * 60_000;

/** How far below the horizon the sun still lights the sky well, in degrees: the civil dusk. */
const DUSK = 6;

/** How deep the night is drawn, a day as high being 1. */
const NIGHT_DEPTH = 0.3;

/**
 * The curve of a day.
 *
 * @param day - The day at its place.
 * @param day.from - When it starts, in ms.
 * @param day.to - When it ends.
 * @param day.place - The place.
 * @param now - The time it is, on that day.
 * @returns The curve.
 */
export function sunCurve(
    { from, to, place }: { readonly from: number; readonly to: number; readonly place: GeoPoint },
    now: number,
): SunCurve {
    const times = [now, to];
    for (let at = from; at < to; at += STEP) {
        times.push(at);
    }
    times.sort((a, b) => a - b);
    const heightAt = (at: number): number => sunHeight(at, place) - HORIZON;
    const heights = times.map(heightAt);
    const top = Math.max(0, ...heights);
    const whole = top - Math.min(0, ...heights) * NIGHT_DEPTH;
    const pointAt = (at: number, height: number): CurvePoint => ({
        x: (at - from) / (to - from),
        y: (top - (height < 0 ? height * NIGHT_DEPTH : height)) / whole,
    });

    const stretches: (CurveStretch & { points: CurvePoint[] })[] = [];
    const draw = (start: CurvePoint, end: CurvePoint, light: boolean, past: boolean): void => {
        const last = stretches[stretches.length - 1];
        if (last?.light === light && last.past === past) {
            last.points.push(end);
        } else {
            stretches.push({ light, past, points: [start, end] });
        }
    };
    for (let index = 1; index < times.length; index++) {
        const [before, after] = [heights[index - 1], heights[index]];
        const [start, end] = [pointAt(times[index - 1], before), pointAt(times[index], after)];
        const past = times[index] <= now;
        if (before < 0 === after < 0) {
            draw(start, end, after >= 0, past);
        } else {
            const share = before / (before - after);
            const meeting = pointAt(times[index - 1] + share * (times[index] - times[index - 1]), 0);
            draw(start, meeting, before >= 0, past);
            draw(meeting, end, after >= 0, past);
        }
    }
    const height = heightAt(now);
    return {
        stretches,
        horizon: top / whole,
        sun: pointAt(now, height),
        glow: Math.min(1, Math.max(0, 1 + height / DUSK)),
    };
}
