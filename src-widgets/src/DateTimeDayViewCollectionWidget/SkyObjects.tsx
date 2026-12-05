/**
 * The sun and the stars on the „Himmel im Hintergrund“ of the Tagesblick.
 *
 * @module DateTimeDayViewCollectionWidget/SkyObjects
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import useCardSurface from '../hooks/useCardSurface';
import { calendarDayOf, startOfDay } from '../lib/datetime/calendarDay';
import { useLocation } from '../lib/datetime/location';
import { useNow, type Now } from '../lib/datetime/now';
import { HORIZON, sunHeight } from '../lib/datetime/sun';
import { SUN_YELLOW } from '../lib/datetime/sunColors';
import type { MeasuredBox } from '../lib/widgetFamily/stageRule';
import type { DayViewPlan } from './dayViewPlan';
import { discOn, starsOn } from './skyPlaces';

/** How strong the stars are once it is night, and the heights of the sun at which they come and are all there. */
const STARS = { opacity: 0.85, from: -4, full: -12 } as const;

/** The disc with its glow, which reaches the edge of its square. */
const SUN = `radial-gradient(closest-side, ${SUN_YELLOW} 54%, ${SUN_YELLOW}66 57%, ${SUN_YELLOW}00)`;

/** The part of the calendar day that has passed. */
function passedOf({ at, zone }: Now): number {
    const day = calendarDayOf(at, zone);
    const from = startOfDay(day, zone);
    return (at - from) / (startOfDay(day + 1, zone) - from);
}

/** Props of {@link SkyObjects}. */
interface SkyObjectsProps {
    /** The box of the arrangement; its element is their `position: relative`. */
    readonly box: MeasuredBox;
    readonly plan: DayViewPlan;
}

/**
 * The sun by day and the stars by night, where no text is. Every arrangement draws them; they are there only
 * on a sky.
 *
 * @param props - See {@link SkyObjectsProps}.
 * @param props.box - The box of the arrangement.
 * @param props.plan - The plan it is drawn by.
 * @returns The sun or the stars; nothing where the widget has no sky.
 */
export default function SkyObjects({ box, plan }: SkyObjectsProps): ReactElement | null {
    const onSky = !!useCardSurface();
    const now = useNow('minute');
    const { point } = useLocation();
    if (!onSky || !now || !point) {
        return null;
    }
    const height = sunHeight(now.at, point);
    const sun = height > HORIZON ? discOn(box, plan, { passed: passedOf(now), height }) : undefined;
    const night = Math.min(1, (STARS.from - height) / (STARS.from - STARS.full));

    return (
        <Box
            aria-hidden
            sx={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
                '& > *': { position: 'absolute', borderRadius: '50%' },
                // There the texts pass over the whole sky.
                '[data-widget-family-scroll] &': { display: 'none' },
            }}
        >
            {sun && (
                <div
                    data-datetime-disc=""
                    style={{ ...sun, background: SUN }}
                />
            )}
            {night > 0 &&
                starsOn(box, plan.texts, plan.scale).map((star, index) => (
                    <div
                        key={index}
                        data-datetime-star=""
                        style={{ ...star, background: '#fff', opacity: night * STARS.opacity }}
                    />
                ))}
        </Box>
    );
}
