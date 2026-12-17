/**
 * The day the lanes of the Lichtspur lie on: its sky from the sun over the house, and the hours of the clock.
 *
 * @module widgets/families/house/HouseLightTraceCollectionWidget/lightTraceDay
 * @remarks
 * The day is the last 24 hours, not a day of the calendar. The lanes lie on it by the time that passed, so on the day
 * the clock is changed an hour is as wide as on any other, and the hours stand where the clock showed them. Pure.
 */
import { solidMix } from '@/core/theme/contrast';
import { HOUR, MINUTE } from '@/widgets/families/shared/durations';
import { formatterOf } from '@/widgets/families/shared/formatters';
import { skyAt } from '@/widgets/families/shared/sky';
import { sunHeight, type GeoPoint } from '@/widgets/families/shared/sun';
import type { Span } from './lightTrace';

/** The night the sky is darkened with, so light, windows and door stand out from it at noon as well. */
const NIGHT = '#0e1434';

/** How much of the sky is left then. */
const SKY_LEFT = 0.6;

/** The height of the sun for a day without a location: one between light and dark, the same all day. */
const NEUTRAL_HEIGHT = -8;

/** How many stretches the colours change evenly over: one for each half hour. */
const STRETCHES = 48;

/**
 * The colours of the sky over a span of time, evenly apart.
 *
 * @param span - The span.
 * @param span.start - Its start.
 * @param span.end - Its end.
 * @param place - Where the house stands; without it nothing is made up, the sky is the same all day.
 * @returns The colours, from start to end.
 */
export function skyStops({ start, end }: Span, place: GeoPoint | undefined): readonly string[] {
    return Array.from({ length: STRETCHES + 1 }, (_, index) => {
        const height = place ? sunHeight(start + (index / STRETCHES) * (end - start), place) : NEUTRAL_HEIGHT;
        return solidMix(skyAt(height).low, NIGHT, SKY_LEFT) ?? NIGHT;
    });
}

/** An hour below the lanes. */
export interface HourMark {
    readonly at: number;
    readonly text: string;
}

/** How far apart the hours stand on the clock. */
const EVERY_HOURS = 6;

/** The finest step the zones of the earth lie apart by. */
const QUARTER = 15 * MINUTE;

/**
 * The hours of the clock to stand below a span of time: every sixth.
 *
 * @param span - The span.
 * @param span.start - Its start.
 * @param span.end - Its end.
 * @param zone - The zone.
 * @param lang - The language.
 * @returns The hours, in order.
 */
export function hourMarks({ start, end }: Span, zone: string, lang: string): readonly HourMark[] {
    const clock = formatterOf('en-GB', { hour: 'numeric', minute: 'numeric', hourCycle: 'h23', timeZone: zone });
    const written = formatterOf(lang, { hour: 'numeric', timeZone: zone });
    const marks: HourMark[] = [];
    for (let at = Math.ceil(start / QUARTER) * QUARTER; at <= end; at += QUARTER) {
        const [hour, minute] = clock.format(at).split(':').map(Number);
        const last = marks[marks.length - 1];
        // Where the clock goes back over it, an hour comes twice.
        if (minute === 0 && hour % EVERY_HOURS === 0 && !(last && at - last.at <= 2 * HOUR)) {
            const parts = written.formatToParts(at);
            const text = parts
                .filter(({ type }) => type === 'hour' || type === 'dayPeriod')
                .map(({ type, value }) =>
                    type === 'hour' && parts.every(part => part.type !== 'dayPeriod') ? value.padStart(2, '0') : value,
                )
                .join(' ');
            marks.push({ at, text });
        }
    }
    return marks;
}
