/**
 * The sun and the stars on the „Himmel im Hintergrund“ of the Tagesblick.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/SkyObjects
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import useCardSurface from '@/core/widget/useCardSurface';
import { useDaySun } from '@/widgets/families/datetime/shared/daySun';
import { HORIZON } from '@/widgets/families/datetime/shared/sun';
import { sunLight } from '@/widgets/families/datetime/shared/courseColors';
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';
import type { DayViewPlan } from './dayViewPlan';
import { discOn, starsOn } from './skyPlaces';

/** How strong the stars are once it is night, and the heights of the sun at which they come and are all there. */
const STARS = { opacity: 0.85, from: -4, full: -12 } as const;

/** From how high on, in degrees, the disc is no redder than that of a higher sun. */
const WARM = 12;

/**
 * The sun in the light of its height: a hot disc and its glow, which reaches the edge of its square.
 *
 * @param height - Its height in degrees.
 * @returns The background of the square.
 */
function sunOf(height: number): string {
    const disc = sunLight(Math.max(height, WARM), 1);
    const glow = [
        [44, 0.62],
        [58, 0.34],
        [76, 0.12],
        [100, 0],
    ].map(([at, opacity]) => `${sunLight(height, opacity)} ${at}%`);
    return `radial-gradient(closest-side, #fffdf4 14%, ${disc} 37%, ${glow.join(', ')})`;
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
    const daySun = useDaySun();
    if (!onSky || !daySun) {
        return null;
    }
    const { height, passed } = daySun;
    const disc = height > HORIZON ? discOn(box, plan, { passed, height }) : undefined;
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
            {disc && (
                <div
                    data-datetime-disc=""
                    style={{ ...disc, background: sunOf(height) }}
                />
            )}
            {night > 0 &&
                starsOn(box, plan.texts, plan.scale).map((star, index) => (
                    <div
                        key={index}
                        data-datetime-star=""
                        style={{
                            ...star,
                            background: '#fff',
                            // Each as bright as it is, so no two look placed alike.
                            opacity: night * STARS.opacity * (0.45 + 0.55 * ((index * 0.618034 + 0.4) % 1)),
                        }}
                    />
                ))}
        </Box>
    );
}
