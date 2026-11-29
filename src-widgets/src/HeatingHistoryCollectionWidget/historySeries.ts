/**
 * The series math of the Verlauf: the window of a range, the request of a series, the Verdichtung
 * per step, the valve mean per step, the set point's changes and the live end (stage-3 spec
 * „Verlauf (Typ)“, Grilling Q35).
 *
 * @module HeatingHistoryCollectionWidget/historySeries
 * @remarks
 * Heute reads from local midnight to now, its axis runs to the next midnight; 7 Tage reads six full
 * days plus today. Ist and the valves are means per step (Heute 5 min, 7 Tage 1 h), the set point
 * its changes (a step curve). The server's step means are binned again on the client, so two valves
 * meet in the same step whatever times the history instance stamps. Only numbers count; a
 * record outside the window drops, except the set point's last value before the window, which
 * starts its step at the window's start. Pure; no socket, no component.
 */
import { windowToOptions } from '../lib/history/historyOptions';

/** The range the Verlauf shows: today or the last seven days (a view state, not stored). */
export type HistoryRange = 'heute' | 'woche';

/** One point of a series: time (ms) and value. */
export type HistoryPoint = readonly [number, number];

/** A record as the history instance returns it. */
export interface HistoryRecord {
    readonly ts: number;
    readonly val: unknown;
}

/** The window of a range. */
export interface RangeWindow {
    /** Start of the read (local midnight), ms. */
    readonly start: number;
    /** End of the read: now, ms. */
    readonly end: number;
    /** End of the time axis: the next local midnight, ms. */
    readonly axisEnd: number;
    /** The step of the means, ms. */
    readonly step: number;
}

/** How a series is asked for: means per step, or the changes. */
export type RequestKind = 'mittel' | 'wechsel';

/** How a series is drawn: a line of means, a step curve, bars per step. */
export type SeriesShape = 'linie' | 'stufe' | 'balken';

/** A reported live value. */
export interface LiveValue {
    readonly value: number;
    /** When it was reported, ms. */
    readonly ts: number;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** The step of each range. */
const STEPS: Readonly<Record<HistoryRange, number>> = { heute: 5 * MINUTE, woche: HOUR };

/** Full days before today in each range. */
const DAYS_BEFORE: Readonly<Record<HistoryRange, number>> = { heute: 0, woche: 6 };

/** Local midnight `days` days after the day of `time`. */
const midnight = (time: number, days = 0): number => {
    const day = new Date(time);
    return new Date(day.getFullYear(), day.getMonth(), day.getDate() + days).getTime();
};

/**
 * The window of a range at a point in time.
 *
 * @param range - Heute or 7 Tage.
 * @param now - The current time, ms.
 * @returns Start, end, axis end and step.
 */
export function rangeWindow(range: HistoryRange, now: number): RangeWindow {
    return {
        start: midnight(now, -DAYS_BEFORE[range]),
        end: now,
        axisEnd: midnight(now, 1),
        step: STEPS[range],
    };
}

/**
 * The request of one series in a window.
 *
 * @param win - The window.
 * @param kind - Means per step, or the changes.
 * @param instance - The history instance the data point records with (`common.custom`).
 * @returns The `getHistory` options.
 */
export function requestOptions(win: RangeWindow, kind: RequestKind, instance: string): ioBroker.GetHistoryOptions {
    return kind === 'mittel'
        ? windowToOptions(win, { aggregate: 'average', step: win.step, instance })
        : windowToOptions(win, { aggregate: 'onchange', instance });
}

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

/** The step a time lies in, counted from the window's start. */
const stepIndex = (time: number, win: RangeWindow): number => Math.floor((time - win.start) / win.step);

/** Where a step is drawn: its middle, the open step at most at `limit`. */
const stepTime = (index: number, win: RangeWindow, limit: number): number =>
    Math.min(win.start + index * win.step + win.step / 2, limit);

/**
 * The Verdichtung: the mean of each step's numbers, at the step's middle (the open step at the
 * window's end).
 *
 * @param records - The records, in any order.
 * @param win - The window.
 * @returns One point per step with a number, in time order.
 */
export function stepMeans(records: readonly HistoryRecord[], win: RangeWindow): HistoryPoint[] {
    const sums = new Map<number, { sum: number; count: number }>();
    for (const { ts, val } of records) {
        if (!isNumber(val) || ts < win.start || ts > win.end) {
            continue;
        }
        const index = stepIndex(ts, win);
        const bucket = sums.get(index) ?? { sum: 0, count: 0 };
        bucket.sum += val;
        bucket.count += 1;
        sums.set(index, bucket);
    }
    return [...sums.entries()]
        .sort(([a], [b]) => a - b)
        .map(([index, { sum, count }]) => [stepTime(index, win, win.end), sum / count]);
}

/**
 * The valve mean per step: each step the mean of the valves that have a value there.
 *
 * @param valves - The step means of each recorded valve (same window).
 * @returns One point per step any valve has, in time order.
 */
export function valveMeans(valves: readonly (readonly HistoryPoint[])[]): HistoryPoint[] {
    const sums = new Map<number, { sum: number; count: number }>();
    for (const points of valves) {
        for (const [time, value] of points) {
            const bucket = sums.get(time) ?? { sum: 0, count: 0 };
            bucket.sum += value;
            bucket.count += 1;
            sums.set(time, bucket);
        }
    }
    return [...sums.entries()].sort(([a], [b]) => a - b).map(([time, { sum, count }]) => [time, sum / count]);
}

/**
 * The set point's changes in the window: its last value before the window at the window's start,
 * then each change.
 *
 * @param records - The records (the history instance adds the value before the window).
 * @param win - The window.
 * @returns The step curve's points, in time order, each a new value.
 */
export function setpointChanges(records: readonly HistoryRecord[], win: RangeWindow): HistoryPoint[] {
    const points: HistoryPoint[] = [];
    const sorted = records.filter(({ val }) => isNumber(val)).sort((a, b) => a.ts - b.ts);
    for (const { ts, val } of sorted) {
        if (ts > win.end) {
            break;
        }
        const point: HistoryPoint = [Math.max(ts, win.start), val as number];
        if (points.length && points[points.length - 1][0] === win.start && point[0] === win.start) {
            points[points.length - 1] = point;
        } else if (!points.length || points[points.length - 1][1] !== point[1]) {
            points.push(point);
        }
    }
    return points;
}

/**
 * The live end: a series' end follows the reported value without a new fetch. A line takes the
 * report at its time (if later than its last point) and holds it to now; the valve bars draw the
 * open step from the reported mean.
 *
 * @param points - The fetched points.
 * @param live - The reported value; none: the points stay.
 * @param now - The current time, ms.
 * @param win - The window of the fetch.
 * @param shape - How the series is drawn.
 * @returns The points with their live end.
 */
export function withLiveEnd(
    points: readonly HistoryPoint[],
    live: LiveValue | undefined,
    now: number,
    win: RangeWindow,
    shape: SeriesShape,
): readonly HistoryPoint[] {
    if (!live || now < win.start) {
        return points;
    }
    if (shape === 'balken') {
        const index = stepIndex(now, win);
        return [...points.filter(([time]) => stepIndex(time, win) !== index), [stepTime(index, win, now), live.value]];
    }
    const extended = [...points];
    const lastTime = (): number => (extended.length ? extended[extended.length - 1][0] : -Infinity);
    const reported = Math.max(live.ts, win.start);
    if (reported > lastTime()) {
        extended.push([reported, live.value]);
    }
    const end = Math.max(now, reported);
    if (end > lastTime()) {
        extended.push([end, live.value]);
    }
    return extended;
}

/**
 * The value of a series under the pointer: a step's last change before it, a mean or bar the
 * point nearest it within one step.
 *
 * @param points - The series' points.
 * @param time - The pointer's time, ms.
 * @param step - The window's step, ms.
 * @param shape - How the series is drawn.
 * @returns The value; none where the series has none.
 */
export function valueAt(
    points: readonly HistoryPoint[],
    time: number,
    step: number,
    shape: SeriesShape,
): number | undefined {
    if (shape === 'stufe') {
        let value: number | undefined;
        for (const [at, v] of points) {
            if (at > time) {
                break;
            }
            value = v;
        }
        return value;
    }
    let nearest: HistoryPoint | undefined;
    for (const point of points) {
        if (!nearest || Math.abs(point[0] - time) < Math.abs(nearest[0] - time)) {
            nearest = point;
        }
    }
    return nearest && Math.abs(nearest[0] - time) <= step ? nearest[1] : undefined;
}

/**
 * The newest value of a series.
 *
 * @param points - The series' points.
 * @returns Its last value; none without a point.
 */
export const latestValue = (points: readonly HistoryPoint[]): number | undefined =>
    points.length ? points[points.length - 1][1] : undefined;
