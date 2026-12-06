/**
 * The sky of a day on the band of the 24-hour ring: day, dusk and night in the Himmelstöne, by the time on the clock.
 *
 * @module DateTimeDayRingCollectionWidget/RingSkyBand
 * @remarks
 * Drawn again only with a new day, place, theme or size, never with the minute: its parent reads „now“ and hands it
 * the day, the same object while the day and the place are. The colours change evenly over the 96 quarters of an
 * hour, as on the Himmelsband; the band keeps its Haarlinie at both edges, as the neutral track beneath does. The ring
 * goes by the clock (`ringAxis`): each quarter takes the colour of the moment its time stands on the clock, a repeated
 * hour that of its first time; an hour the clock skips takes the colours of the hour before, the same night sky.
 */
import { Box } from '@mui/material';
import { memo, useMemo, type ReactElement } from 'react';

import { MINUTE } from '../lib/datetime/durations';
import { skyColorAt } from '../lib/datetime/sky';
import type { DaySun } from '../lib/datetime/sunCore';
import { useNeutralColors } from '../lib/widgetFamily/neutralSurface';
import { clockMinutesOf } from './ringAxis';

/** How many stretches of the day the colours change evenly over: one for each quarter of an hour. */
const STRETCHES = 96;

/** Minutes on a clock in a day. */
const MINUTES_OF_DAY = 24 * 60;

/**
 * The moment of a day at which the clock in a zone shows a time.
 *
 * @param day - The day.
 * @param minutes - The time on the clock, in minutes since midnight, 0 to 1440.
 * @param zone - The IANA name of the zone.
 * @returns The moment in ms; at midnight the start or the end of the day.
 */
function momentOnClock(day: DaySun['day'], minutes: number, zone: string): number {
    if (minutes <= 0 || minutes >= MINUTES_OF_DAY) {
        return minutes <= 0 ? day.from : day.to;
    }
    const counted = day.from + minutes * MINUTE;
    // What the clock is ahead of the minutes counted since the start of the day: the hour it was put on or back.
    const ahead =
        ((clockMinutesOf(counted, zone) - minutes + 1.5 * MINUTES_OF_DAY) % MINUTES_OF_DAY) - MINUTES_OF_DAY / 2;
    return counted - ahead * MINUTE;
}

/**
 * The sky of a day around the ring, from midnight at the bottom clockwise.
 *
 * @param day - The day with its place.
 * @param zone - The IANA name of the widget's zone.
 * @returns The gradient.
 */
function ringSkyOf(day: DaySun['day'], zone: string): string {
    const colors = Array.from({ length: STRETCHES + 1 }, (_, i) =>
        skyColorAt(momentOnClock(day, (i / STRETCHES) * MINUTES_OF_DAY, zone), day.place),
    );
    return `conic-gradient(from 180deg, ${colors.join(', ')})`;
}

/** Props of {@link RingSkyBand}. */
export interface RingSkyBandProps {
    /** The day with its place (`lib/datetime/sunCore`). */
    readonly day: DaySun['day'];
    /** The IANA name of the widget's zone. */
    readonly zone: string;
    readonly diameter: number;
    readonly band: number;
    /** How far the Jetzt-Marke reaches beyond the band: the band keeps that far inside the box. */
    readonly reach: number;
}

/**
 * The sky on the band.
 *
 * @param props - See {@link RingSkyBandProps}.
 * @param props.day - The day with its place.
 * @param props.zone - The widget's zone.
 * @param props.diameter - The ring's diameter.
 * @param props.band - The width of its band.
 * @param props.reach - How far the Jetzt-Marke reaches beyond the band.
 * @returns The band in the colours of the sky, as large as the ring.
 */
function RingSkyBand({ day, zone, diameter, band, reach }: RingSkyBandProps): ReactElement {
    const { hairline } = useNeutralColors();
    const sky = useMemo(() => ringSkyOf(day, zone), [day, zone]);
    const middle = diameter / 2;
    const outer = middle - reach;
    // Only the band: from its inner to its outer edge, the hairlines over both.
    const ring = `radial-gradient(circle closest-side, transparent ${outer - band}px, #000 ${outer - band}px, #000 ${outer}px, transparent ${outer}px)`;

    return (
        <Box
            aria-hidden
            sx={{ position: 'absolute', inset: 0 }}
        >
            <Box
                data-datetime-sky=""
                style={{ backgroundImage: sky, maskImage: ring, WebkitMaskImage: ring }}
                sx={{ position: 'absolute', inset: 0 }}
            />
            <svg
                width={diameter}
                height={diameter}
                viewBox={`0 0 ${diameter} ${diameter}`}
                style={{ position: 'absolute', inset: 0, overflow: 'visible' }}
            >
                {[outer - 0.5, outer - band + 0.5].map(radius => (
                    <circle
                        key={radius}
                        cx={middle}
                        cy={middle}
                        r={radius}
                        fill="none"
                        stroke={hairline}
                        strokeWidth={1}
                    />
                ))}
            </svg>
        </Box>
    );
}

export default memo(RingSkyBand);
