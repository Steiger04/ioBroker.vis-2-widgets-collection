/**
 * The bar of the Zeitraum: time as a fine line in the Neutralstufe's line, the Zeitraum on it as a strong rounded bar
 * in the Bedienakzent's tint with a ring in its line, the elapsed part filled with that line (3:1 on the tint too,
 * ADR-0124 Nachtrag 2026-12-08), and „now“ as the family's bright point in its dark edge (`widgets/families/datetime/shared/sky`), so it
 * stands out from whatever lies beneath (ADR-0138 Nr. 10 and its Nachtrag 2026-12-13). Hidden from a screen reader: the Lagezeile says what it shows (ADR-0143 Nr. 8).
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/PeriodBar
 * @remarks
 * Its own markup; a memo, so it draws again only when where its parts lie changes — on the shared change of the
 * minute at most.
 */
import { Box } from '@mui/material';
import { memo, type ReactElement } from 'react';

import { NOW_MARK } from '@/widgets/families/datetime/shared/sky';
import { useAccentColors } from '@/widgets/families/shared/accentSurface';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import type { BarGeometry, BarPart } from './barGeometry';

/** The bar's measures in px (Startwerte): its room, the line's and the Zeitraum's thickness, the mark's and its edge. */
const BAR = { room: 16, track: 2, part: 8, mark: 14, edge: 2 } as const;

/** Props of {@link PeriodBar}. */
export interface PeriodBarProps {
    readonly geometry: BarGeometry;
    /** The Maßstab of the plan; 1 when left out. */
    readonly scale?: number;
}

/** A share as a CSS percentage. */
const percent = (share: number): string => `${share * 100}%`;

/** The style of a part on the track. */
const partStyle = ({ from, to }: BarPart, colour: string): React.CSSProperties => ({
    left: percent(from),
    width: percent(to - from),
    background: colour,
});

/**
 * The bar.
 *
 * @param props - Component props.
 * @param props.geometry - Where its parts lie.
 * @param props.scale - The Maßstab of the plan.
 * @returns The bar.
 */
function PeriodBar({ geometry, scale = 1 }: PeriodBarProps): ReactElement {
    const accent = useAccentColors();
    const quiet = useNeutralColors();
    const room = BAR.room * scale;
    /** A line or bar along the middle of the room. */
    const along = (thickness: number): { position: 'absolute'; top: string; height: string; borderRadius: number } => ({
        position: 'absolute',
        top: `${(room - thickness * scale) / 2}px`,
        height: `${thickness * scale}px`,
        borderRadius: 999,
    });
    return (
        <Box
            data-period-bar
            aria-hidden="true"
            sx={{ position: 'relative', height: room }}
        >
            <Box
                sx={{ ...along(BAR.track), left: 0, right: 0 }}
                style={{ background: quiet.line }}
            />
            {geometry.parts.map(part => (
                <Box
                    key={`p${part.from}`}
                    data-period-segment
                    sx={{ ...along(BAR.part), boxShadow: `inset 0 0 0 1px ${accent.line}` }}
                    style={partStyle(part, accent.surface)}
                />
            ))}
            {geometry.elapsed.map(part => (
                <Box
                    key={`e${part.from}`}
                    data-period-elapsed
                    sx={along(BAR.part)}
                    style={partStyle(part, accent.line)}
                />
            ))}
            {geometry.mark ? (
                <Box
                    data-period-mark
                    data-outside={String(geometry.mark.outside)}
                    sx={{
                        ...along(BAR.mark),
                        width: BAR.mark * scale,
                        boxSizing: 'border-box',
                        border: `${BAR.edge * scale}px solid ${NOW_MARK.edge}`,
                        backgroundColor: NOW_MARK.core,
                        backgroundClip: 'padding-box',
                        // At the ends of the line it stands inside it.
                        transform: `translateX(-${percent(geometry.mark.at)})`,
                    }}
                    style={{ left: percent(geometry.mark.at) }}
                />
            ) : null}
        </Box>
    );
}

export default memo(PeriodBar);
