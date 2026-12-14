/**
 * The moon of a day of the Monatsblatt, a Mondtag (ADR-0145 no. 5): the Mondbild above the day's disc, the drawn crescent
 * until it stands, a ring round it on the day of a full or new moon.
 *
 * @module widgets/families/datetime/shared/DayMoon
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import useCardSurface from '@/core/widget/useCardSurface';
import { blackOrWhite } from '@/widgets/families/shared/colorStepping';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import { moonInk } from './moon';
import MoonPicture from './MoonPicture';

/** What the type tells of a day's moon. */
export interface SheetMoon {
    /** Its phase at the evening, 0 the new moon, 0.5 the full moon. */
    readonly phase: number;
    /** The full or new moon that falls on the day: the day stands out. */
    readonly main?: 'full' | 'new';
}

/** The box of the moon round its disc of radius 1, with room for the ring. */
const BOX = 1.1;

/** How far the moon of a foreign or locked day steps back. */
const QUIET = 0.45;

/** Props of {@link DayMoon}. */
interface DayMoonProps {
    /** The moon; none: its room stays empty (no Zone des Widgets to place the evening in). */
    readonly moon: SheetMoon | undefined;
    /** Its edge in px. */
    readonly size: number;
    /** Whether it is seen from the southern hemisphere. */
    readonly south: boolean;
    /** The colour of its crescent and ring, as the day's number has it; none: the text's. */
    readonly ink?: string;
    /** Whether the day is foreign or locked: its moon steps back as its number does. */
    readonly quiet?: boolean;
}

/**
 * The moon of a day.
 *
 * @param props - See {@link DayMoonProps}.
 * @param props.moon - The moon.
 * @param props.size - Its edge.
 * @param props.south - Whether from the south.
 * @param props.ink - The colour of the crescent and the ring.
 * @param props.quiet - Whether the day is foreign or locked.
 * @returns The moon in its box.
 */
export default function DayMoon({ moon, size, south, ink, quiet = false }: DayMoonProps): ReactElement {
    const { label } = useNeutralColors();
    const text = useCardSurface()?.text ?? label;
    const dark = blackOrWhite(ink ?? text) === '#fff';
    return (
        <Box
            component="svg"
            data-sheet-moon=""
            data-sheet-moon-main={moon?.main}
            aria-hidden
            viewBox={`${-BOX} ${-BOX} ${2 * BOX} ${2 * BOX}`}
            sx={{
                display: 'block',
                flex: 'none',
                width: size,
                height: size,
                color: ink,
                overflow: 'visible',
                opacity: quiet ? QUIET : undefined,
            }}
        >
            {moon && (
                <MoonPicture
                    phase={moon.phase}
                    diameter={size / BOX}
                    south={south}
                    fallback={
                        <>
                            <circle
                                r="0.95"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="0.08"
                            />
                            <path
                                d={moonInk(moon.phase, { south, dark })}
                                fill="currentColor"
                                fillRule="evenodd"
                            />
                        </>
                    }
                />
            )}
            {moon?.main && (
                <circle
                    data-sheet-moon-ring=""
                    r="1.05"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="0.1"
                />
            )}
        </Box>
    );
}
