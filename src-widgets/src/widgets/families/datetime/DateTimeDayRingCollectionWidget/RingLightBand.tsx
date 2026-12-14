/**
 * The band of the Lichtphasen on the ring: the six phases of the day at the Standort in their fixed colours, between
 * the neutral track and the Jetzt-Marke, in place of the sky of the 24-hour ring.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/RingLightBand
 * @remarks
 * It reads the sun of the widget each minute and hands its day on, so the band is drawn again only with a new day,
 * place, theme or size. It lies on the band of the track as the sky does, with the track's Haarlinie at both edges:
 * the ring stays neutral. Without a time, without a Standort and while one is awaited there is no band: the neutral
 * track beneath stays (`RingFace`).
 */
import { Box } from '@mui/material';
import { memo, useMemo, type ReactElement } from 'react';

import { useDaySun } from '@/widgets/families/datetime/shared/daySun';
import type { DaySun } from '@/widgets/families/datetime/shared/sunCore';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import { lightPhaseBandOf } from './ringLightPhases';

/** Props of {@link RingLightBand}. */
export interface RingLightBandProps {
    readonly diameter: number;
    readonly band: number;
    /** How far the Jetzt-Marke reaches beyond the band. */
    readonly reach: number;
}

/** Props of {@link PhaseBand}. */
interface PhaseBandProps extends RingLightBandProps {
    /** The day with its place, the same object while the day and the place are. */
    readonly day: DaySun['day'];
    /** The IANA name of the widget's zone. */
    readonly zone: string;
}

/**
 * The phases on the band.
 *
 * @param props - See {@link PhaseBandProps}.
 * @param props.day - The day with its place.
 * @param props.zone - The widget's zone.
 * @param props.diameter - The ring's diameter.
 * @param props.band - The width of its band.
 * @param props.reach - How far the Jetzt-Marke reaches beyond the band.
 * @returns The band, as large as the ring.
 */
const PhaseBand = memo(function PhaseBand({ day, zone, diameter, band, reach }: PhaseBandProps): ReactElement {
    const { hairline } = useNeutralColors();
    const phases = useMemo(() => lightPhaseBandOf(day, zone), [day, zone]);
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
                data-datetime-light-phases=""
                style={{ backgroundImage: phases, maskImage: ring, WebkitMaskImage: ring }}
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
});

/**
 * The band, where there is a sun.
 *
 * @param props - See {@link RingLightBandProps}.
 * @param props.diameter - The ring's diameter.
 * @param props.band - The width of its band.
 * @param props.reach - How far the Jetzt-Marke reaches beyond the band.
 * @returns The band; nothing without a sun.
 */
export default function RingLightBand({ diameter, band, reach }: RingLightBandProps): ReactElement | null {
    const daySun = useDaySun();
    if (!daySun) {
        return null;
    }
    return (
        <PhaseBand
            day={daySun.day}
            zone={daySun.now.zone}
            diameter={diameter}
            band={band}
            reach={reach}
        />
    );
}
