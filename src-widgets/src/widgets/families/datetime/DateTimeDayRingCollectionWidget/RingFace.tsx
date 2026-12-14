/**
 * The still part of the 24-hour ring: its band as a neutral track and the four hours inside it.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/RingFace
 * @remarks
 * Drawn again only with a new size, theme or setting, never with the time: nothing here reads „now“. The track is
 * the Erhöhte Fläche with its Haarlinie, as the empty hull of the Himmelsband. Between them a short tick stands for every other hour. The hours stand inside the band in
 * the Neutralstufe's label, without Ziffernplätze: noon at the top, midnight at the bottom, 6 on the left, 18 on the
 * right.
 */
import { Box, Typography, useTheme } from '@mui/material';
import { memo, type CSSProperties, type ReactElement } from 'react';

import { familyTick } from '@/widgets/families/datetime/shared/familyTones';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import type { DayRingPlan } from './dayRingPlan';
import { LABEL_TEXT, TEXT_LINE } from './dayRingTexts';
import { RING_HOURS, type RingHour } from './ringAxis';

/** Props of {@link RingFace}. */
export interface RingFaceProps {
    readonly diameter: number;
    readonly band: number;
    /** How far the Jetzt-Marke reaches beyond the band: the band keeps that far inside the box. */
    readonly reach: number;
    readonly gap: number;
    /** The size of the hours; none without them. */
    readonly hoursFont: number | false;
    /** The text of each hour. */
    readonly hourTexts: Readonly<Record<RingHour, string>>;
}

/** The hours between the four named ones, each a short tick inside the band. */
const BETWEEN_HOURS = Array.from({ length: 24 }, (_, hour) => hour).filter(hour => hour % 6 !== 0);

/** Where an hour stands inside the band, from the edge of the inner circle. */
const PLACES: Readonly<Record<RingHour, (inset: number) => CSSProperties>> = {
    0: inset => ({ left: '50%', bottom: inset, transform: 'translateX(-50%)' }),
    6: inset => ({ left: inset, top: '50%', transform: 'translateY(-50%)' }),
    12: inset => ({ left: '50%', top: inset, transform: 'translateX(-50%)' }),
    18: inset => ({ right: inset, top: '50%', transform: 'translateY(-50%)' }),
};

/**
 * The band and the hours.
 *
 * @param props - See {@link RingFaceProps}.
 * @param props.diameter - The ring's diameter.
 * @param props.band - The width of its band.
 * @param props.reach - How far the Jetzt-Marke reaches beyond the band.
 * @param props.gap - The gap between band and hours.
 * @param props.hoursFont - The size of the hours, none without them.
 * @param props.hourTexts - The text of each hour.
 * @returns The face, as large as the ring.
 */
function RingFace({ diameter, band, reach, gap, hoursFont, hourTexts }: RingFaceProps): ReactElement {
    const { hairline, raised, label } = useNeutralColors();
    const tick = familyTick(useTheme());
    const middle = diameter / 2;
    const outer = middle - reach;

    return (
        <Box sx={{ position: 'absolute', inset: 0 }}>
            <svg
                data-datetime-track=""
                width={diameter}
                height={diameter}
                viewBox={`0 0 ${diameter} ${diameter}`}
                aria-hidden
                style={{ position: 'absolute', inset: 0, overflow: 'visible' }}
            >
                <circle
                    cx={middle}
                    cy={middle}
                    r={outer - band / 2}
                    fill="none"
                    stroke={raised.first.surface}
                    strokeWidth={band}
                />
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
                {hoursFont !== false &&
                    BETWEEN_HOURS.map(hour => (
                        <line
                            key={hour}
                            x1={middle}
                            y1={reach + band + 0.35 * gap}
                            x2={middle}
                            y2={reach + band + 0.95 * gap}
                            stroke={tick}
                            strokeWidth={Math.max(1, 0.13 * gap)}
                            strokeLinecap="round"
                            transform={`rotate(${hour * 15} ${middle} ${middle})`}
                        />
                    ))}
            </svg>
            {hoursFont !== false &&
                RING_HOURS.map(hour => (
                    <Typography
                        key={hour}
                        variant="inherit"
                        component="span"
                        aria-hidden
                        data-datetime-hour={hour}
                        style={{ ...PLACES[hour](reach + band + gap), fontSize: hoursFont }}
                        sx={{
                            ...LABEL_TEXT,
                            position: 'absolute',
                            lineHeight: TEXT_LINE,
                            whiteSpace: 'nowrap',
                            color: label,
                        }}
                    >
                        {hourTexts[hour]}
                    </Typography>
                ))}
        </Box>
    );
}

export default memo(RingFace);

/** The plan's measures a face is drawn with. */
export const faceOf = ({ diameter, band, mark, gap, fonts, shown }: DayRingPlan): Omit<RingFaceProps, 'hourTexts'> => ({
    diameter,
    band,
    reach: mark.reach,
    gap,
    hoursFont: shown.hours && fonts.hours,
});
