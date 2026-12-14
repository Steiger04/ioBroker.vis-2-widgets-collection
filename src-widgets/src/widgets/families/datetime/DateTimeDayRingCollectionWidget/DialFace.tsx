/**
 * The still part of the clock face: its ticks and its numerals.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/DialFace
 * @remarks
 * Drawn again only with a new size, theme or setting, never with the time: nothing here reads „now“. No circle at
 * the edge. The twelve hour ticks are longer and stronger than the minute ticks, rounded, all in the Neutralstufe's scale
 * tick, held at 3:1 on every card as it paints, under Glas too (`widgets/families/datetime/shared/familyTones`); the numerals 1 to 12 in the theme's font and its regular weight, in the Neutralstufe's label, without
 * Ziffernplätze. A 12-hour face in every language, without AM and PM.
 */
import { Box, Typography, useTheme } from '@mui/material';
import { memo, type ReactElement } from 'react';

import { familyTick } from '@/widgets/families/datetime/shared/familyTones';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import { layerOf } from './DialHands';
import { DIAL_NUMERALS, type DialLine, type DialNumerals } from './dialPlan';
import { LABEL_TEXT, TEXT_LINE } from './dayRingTexts';

/** Props of {@link DialFace}. */
export interface DialFaceProps {
    readonly diameter: number;
    /** The room between the edge of the face and the outer end of the ticks. */
    readonly inset: number;
    readonly hourTick: DialLine;
    /** The 48 minute ticks; none where they have no room. */
    readonly minuteTick?: DialLine;
    readonly numerals: DialNumerals;
    /** The size of the numerals. */
    readonly numeralFont: number;
    /** The radius the middles of the numerals stand on. */
    readonly numeralRadius: number;
}

/** The 60 ticks, the minute at the top first. */
const TICKS = Array.from({ length: 60 }, (_, minute) => minute);

/**
 * The ticks and the numerals.
 *
 * @param props - See {@link DialFaceProps}.
 * @param props.diameter - The face's diameter.
 * @param props.inset - The room between the edge and the ticks.
 * @param props.hourTick - An hour tick.
 * @param props.minuteTick - A minute tick, if they stand.
 * @param props.numerals - Which numerals it shows.
 * @param props.numeralFont - Their size.
 * @param props.numeralRadius - The radius their middles stand on.
 * @returns The face, as large as the clock.
 */
function DialFace({
    diameter,
    inset,
    hourTick,
    minuteTick,
    numerals,
    numeralFont,
    numeralRadius,
}: DialFaceProps): ReactElement {
    const { label } = useNeutralColors();
    const tick = familyTick(useTheme());
    const middle = diameter / 2;

    return (
        <Box sx={{ position: 'absolute', inset: 0 }}>
            <svg {...layerOf(diameter)}>
                {TICKS.map(minute => {
                    const line = minute % 5 === 0 ? hourTick : minuteTick;
                    if (!line) {
                        return null;
                    }
                    const { length, width } = line;
                    return (
                        <line
                            key={minute}
                            data-datetime-tick={minute % 5 === 0 ? 'hour' : 'minute'}
                            x1={middle}
                            y1={inset + (minute % 5 === 0 ? width / 2 : 0)}
                            x2={middle}
                            y2={inset + length - (minute % 5 === 0 ? width / 2 : 0)}
                            stroke={tick}
                            strokeWidth={width}
                            strokeLinecap={minute % 5 === 0 ? 'round' : undefined}
                            transform={`rotate(${minute * 6} ${middle} ${middle})`}
                        />
                    );
                })}
            </svg>
            {DIAL_NUMERALS[numerals].map(numeral => {
                const angle = (numeral * 30 * Math.PI) / 180;
                return (
                    <Typography
                        key={numeral}
                        variant="inherit"
                        component="span"
                        aria-hidden
                        data-datetime-numeral={numeral}
                        style={{
                            left: middle + numeralRadius * Math.sin(angle),
                            top: middle - numeralRadius * Math.cos(angle),
                            fontSize: numeralFont,
                        }}
                        sx={{
                            ...LABEL_TEXT,
                            position: 'absolute',
                            transform: 'translate(-50%, -50%)',
                            lineHeight: TEXT_LINE,
                            whiteSpace: 'nowrap',
                            color: label,
                        }}
                    >
                        {numeral}
                    </Typography>
                );
            })}
        </Box>
    );
}

export default memo(DialFace);
