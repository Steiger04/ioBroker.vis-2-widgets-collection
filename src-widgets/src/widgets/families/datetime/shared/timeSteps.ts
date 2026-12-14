/**
 * The steps of a Tageszeit on the Uhrzeit-Steller (ADR-0136 no. 4), shared by the Wecker and the Zeitraum (ADR-0138
 * no. 6).
 *
 * @module widgets/families/datetime/shared/timeSteps
 * @remarks
 * A Tageszeit counts minutes after midnight on the clock, 0 to 1439. The minute steps by the Minutenschritt and
 * carries into the hour (06:55 + 5 → 07:00, 23:55 + 5 → 00:00); a value off the grid steps to the next grid value in
 * that direction (06:32 → 06:35 / 06:30) and stays as it is until then. The hour steps by one round all 24 hours and
 * keeps its minute. A lower bound (a Zeitpunkt not before now) refuses a step below it. Pure.
 */

/** The two spinbuttons of the Steller. */
export type TimeField = 'hour' | 'minute';

/** Which way a step goes. */
export type StepDirection = 'down' | 'up';

/** Minutes of a day. */
const DAY = 1440;

/** A count of minutes as a Tageszeit, round the day. */
const onTheDay = (minutes: number): number => ((minutes % DAY) + DAY) % DAY;

/**
 * One step of a Tageszeit.
 *
 * @param minutes - The Tageszeit, minutes after midnight.
 * @param field - Which spinbutton steps.
 * @param direction - Which way.
 * @param step - The Minutenschritt (a divisor of 60).
 * @param min - A lower bound in minutes after midnight; none: every Tageszeit.
 * @returns The Tageszeit after the step; none where the step would fall below the bound.
 */
export function stepTime(
    minutes: number,
    field: TimeField,
    direction: StepDirection,
    step: number,
    min?: number,
): number | undefined {
    let next: number;
    if (field === 'hour') {
        next = onTheDay(minutes + (direction === 'up' ? 60 : -60));
    } else {
        const below = Math.floor(minutes / step) * step;
        const onGrid = below === minutes;
        next = onTheDay(direction === 'up' ? below + step : onGrid ? minutes - step : below);
    }
    return min !== undefined && next < min ? undefined : next;
}

/** Where Home and End take a spinbutton; none of either where no value of it is at or above the bound. */
export interface StepEnds {
    readonly first?: number;
    readonly last?: number;
}

/**
 * The ends of a spinbutton for Home and End: the hour from 0 to 23 with the minute kept, the minute from 0 to its last
 * grid value with the hour kept, each the first and last at or above a lower bound.
 *
 * @param minutes - The Tageszeit, minutes after midnight.
 * @param field - Which spinbutton.
 * @param step - The Minutenschritt.
 * @param min - A lower bound in minutes after midnight.
 * @returns The ends; empty where no value of the spinbutton is allowed.
 */
export function stepEnds(minutes: number, field: TimeField, step: number, min?: number): StepEnds {
    const hour = Math.floor(minutes / 60);
    const minute = minutes % 60;
    const values =
        field === 'hour'
            ? Array.from({ length: 24 }, (_value, index) => index * 60 + minute)
            : Array.from({ length: 60 / step }, (_value, index) => hour * 60 + index * step);
    const allowed = min === undefined ? values : values.filter(value => value >= min);
    return allowed.length ? { first: allowed[0], last: allowed[allowed.length - 1] } : {};
}
