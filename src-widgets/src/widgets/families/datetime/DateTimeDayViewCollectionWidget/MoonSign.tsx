/**
 * The Mondzeichen in the Tagesblick: the Mondbild in a small disc, the drawn crescent until it stands (ADR-0145 Nr. 6).
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/MoonSign
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import useCardSurface from '@/core/widget/useCardSurface';
import { useLocation } from '@/widgets/families/datetime/shared/location';
import { moonInk, moonPhase } from '@/widgets/families/datetime/shared/moon';
import MoonPicture from '@/widgets/families/datetime/shared/MoonPicture';
import { blackOrWhite } from '@/widgets/families/shared/colorStepping';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import { SIGN_STYLE, signWidth } from './dateNeed';

/** Props of {@link MoonSign}. */
interface MoonSignProps {
    /** The time in ms. */
    readonly at: number;
    /** The Maßstab. */
    readonly scale: number;
}

/** The box of the sign round the disc of radius 1. */
const BOX = 1.1;

/**
 * The moon as it stands in the sky; without a place as in the north. Until its picture stands, the lit part in the
 * quiet colour of the text.
 *
 * @param props - See {@link MoonSignProps}.
 * @param props.at - The time.
 * @param props.scale - The Maßstab.
 * @returns The disc.
 */
export default function MoonSign({ at, scale }: MoonSignProps): ReactElement {
    const { source, point } = useLocation();
    const { label } = useNeutralColors();
    const ink = useCardSurface()?.text ?? label;
    const view = { south: (point?.latitude ?? 0) < 0, dark: blackOrWhite(ink) === '#fff' };
    const phase = moonPhase(at);
    return (
        <Box
            component="svg"
            data-datetime-moon=""
            aria-hidden
            // While its place is awaited: it would turn round.
            style={{ visibility: source !== 'none' && point === undefined ? 'hidden' : undefined }}
            viewBox={`${-BOX} ${-BOX} ${2 * BOX} ${2 * BOX}`}
            sx={SIGN_STYLE}
        >
            <MoonPicture
                phase={phase}
                diameter={signWidth(scale) / BOX}
                south={view.south}
                fallback={
                    <>
                        <circle
                            r="1"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="0.12"
                        />
                        <path
                            d={moonInk(phase, view)}
                            fill="currentColor"
                            fillRule="evenodd"
                        />
                    </>
                }
            />
        </Box>
    );
}
