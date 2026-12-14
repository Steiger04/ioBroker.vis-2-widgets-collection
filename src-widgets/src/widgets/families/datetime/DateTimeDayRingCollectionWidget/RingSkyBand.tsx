/**
 * The sky of a day on the band of the 24-hour ring: day, dusk and night in the Himmelstöne with stars, by the time on the clock.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/RingSkyBand
 * @remarks
 * Drawn again only with a new day, place, theme or size, never with the minute: its parent reads „now“ and hands it
 * the day, the same object while the day and the place are. The colours change evenly over the 96 quarters of an
 * hour, as on the Himmelsband; the band keeps its Haarlinie at both edges, as the neutral track beneath does. The ring
 * goes by the clock (`ringAxis`): each quarter takes the colour of the moment its time stands on the clock, a repeated
 * hour that of its first time; an hour the clock skips takes the colours of the hour before, the same night sky.
 */
import { Box } from '@mui/material';
import { memo, useMemo, type ReactElement } from 'react';

import { MINUTE } from '@/widgets/families/datetime/shared/durations';
import { skyColorAt } from '@/widgets/families/datetime/shared/sky';
import { sunHeight } from '@/widgets/families/datetime/shared/sun';
import type { DaySun } from '@/widgets/families/datetime/shared/sunCore';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import { angleOfClock, clockMinutesOf } from './ringAxis';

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

/** The stars of a whole night, the height of the sun below which they shine, and the least band they have room on. */
const STARS = { count: 110, below: -9, band: 9 } as const;

/** A number between 0 and 1 for each star; the steps spread them evenly without a pattern. */
const scattered = (star: number, step: number): number => (0.23 + star * step) % 1;

/** A star on the band: where around the ring, how far across the band, how large and how bright it is. */
interface RingStar {
    readonly angle: number;
    readonly across: number;
    readonly size: number;
    readonly light: number;
}

/**
 * The stars over the night of a day.
 *
 * @param day - The day with its place.
 * @param zone - The IANA name of the widget's zone.
 * @returns The same ones for the same night.
 */
const ringStarsOf = (day: DaySun['day'], zone: string): RingStar[] =>
    Array.from({ length: STARS.count }, (_, star) => star)
        .filter(
            star =>
                sunHeight(momentOnClock(day, scattered(star, 0.618034) * MINUTES_OF_DAY, zone), day.place) <
                STARS.below,
        )
        .map(star => ({
            angle: angleOfClock(scattered(star, 0.618034) * MINUTES_OF_DAY),
            across: 0.16 + 0.68 * scattered(star, 0.754878),
            size: 0.45 + 0.75 * scattered(star, 0.56984) ** 3,
            light: 0.35 + 0.6 * scattered(star, 0.324718),
        }));

/** Props of {@link RingSkyBand}. */
export interface RingSkyBandProps {
    /** The day with its place (`widgets/families/datetime/shared/sunCore`). */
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
    const stars = useMemo(() => ringStarsOf(day, zone), [day, zone]);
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
                {band >= STARS.band &&
                    stars.map(({ angle, across, size, light }) => (
                        <circle
                            key={angle}
                            cx={middle}
                            cy={middle - outer + across * band}
                            r={size}
                            fill="#ffffff"
                            opacity={light}
                            transform={`rotate(${angle} ${middle} ${middle})`}
                        />
                    ))}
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
