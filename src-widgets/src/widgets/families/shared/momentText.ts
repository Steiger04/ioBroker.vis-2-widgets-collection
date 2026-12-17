/**
 * How the widget families write a point in time in a line of text: since when or until when something holds, in the
 * host language and the zone of the device.
 *
 * @module widgets/families/shared/momentText
 * @remarks
 * The times of the date-and-time family follow the clock settings of their widget instead
 * (`widgets/families/datetime/shared/timeOfDay`).
 */

/** Writes a point in time with the given parts in the host language. */
function formatTime(time: number, lang: string, options: Intl.DateTimeFormatOptions): string {
    try {
        return new Intl.DateTimeFormat(lang, options).format(time);
    } catch {
        return new Intl.DateTimeFormat(undefined, options).format(time);
    }
}

/** Hours and minutes, two digits each. */
const CLOCK: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' };

/** Day and month, two digits each. */
const DATE: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit' };

/**
 * Writes since when something holds: today only the time, else day, month and time, from a year on with the year —
 * without an age, in the host language.
 *
 * @param time - The point in time (ms).
 * @param now - The current time (ms).
 * @param lang - The host language.
 * @returns E.g. `13:52`, or `24.11., 13:52` on another day (German).
 */
export function formatSince(time: number, now: number, lang: string): string {
    const day = new Date(time);
    const today = new Date(now);
    const sameDay =
        day.getFullYear() === today.getFullYear() &&
        day.getMonth() === today.getMonth() &&
        day.getDate() === today.getDate();
    if (sameDay) {
        return formatTime(time, lang, CLOCK);
    }
    const aYearAgo = new Date(now).setFullYear(today.getFullYear() - 1);
    return formatTime(time, lang, { ...DATE, ...(time <= aYearAgo ? { year: 'numeric' } : {}), ...CLOCK });
}

/**
 * Writes until when something holds: weekday, day, month and time, in the host language.
 *
 * @param time - The point in time (ms).
 * @param lang - The host language.
 * @returns E.g. `So., 29.11., 18:00` (German).
 */
export function formatUntil(time: number, lang: string): string {
    return formatTime(time, lang, { weekday: 'short', ...DATE, ...CLOCK });
}
