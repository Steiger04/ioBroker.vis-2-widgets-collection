/**
 * The bar of the Zeitraum: the track in the Neutralstufe's line, the Zeitraum in the Bedienakzent's tint, its elapsed
 * part in the Bedienakzent and the now mark in the Werttext, outside the window in the Neutralstufe's tick tone, held
 * at 3:1 on every card as it paints (the quiet tick, `lib/datetime/familyTones`; ADR-0138 Nr. 10). Hidden from a screen reader: the Lagezeile says what it shows (ADR-0143 Nr. 8).
 *
 * @module DateTimePeriodCollectionWidget/PeriodBar
 * @remarks
 * Its own markup; a memo, so it draws again only when where its parts lie changes — on the shared change of the
 * minute at most.
 */
import { Box } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { memo, type ReactElement } from 'react';

import { accentLineOnTint, quietTick } from '../lib/datetime/familyTones';
import { useAccentColors } from '../lib/widgetFamily/accentSurface';
import { useNeutralColors } from '../lib/widgetFamily/neutralSurface';
import type { BarGeometry, BarPart } from './barGeometry';

/** The bar's measures in px (Startwerte): its room, the track's and the mark's thickness. */
const BAR = { room: 16, track: 6, mark: 2 } as const;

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
    const theme = useTheme();
    const tick = quietTick(theme);
    // The elapsed part lies on the Zeitraum's tint: the line holds 3:1 there too.
    const elapsed = accentLineOnTint(theme);
    const room = BAR.room * scale;
    const track = {
        position: 'absolute',
        top: (room - BAR.track * scale) / 2,
        height: BAR.track * scale,
        borderRadius: 1,
    } as const;
    return (
        <Box
            data-period-bar
            aria-hidden="true"
            sx={{ position: 'relative', height: room }}
        >
            <Box
                sx={{ ...track, left: 0, right: 0 }}
                style={{ background: quiet.line }}
            />
            {geometry.parts.map(part => (
                <Box
                    key={`p${part.from}`}
                    data-period-segment
                    sx={track}
                    style={partStyle(part, accent.surface)}
                />
            ))}
            {geometry.elapsed.map(part => (
                <Box
                    key={`e${part.from}`}
                    data-period-elapsed
                    sx={track}
                    style={partStyle(part, elapsed)}
                />
            ))}
            {geometry.mark ? (
                <Box
                    data-period-mark
                    data-outside={String(geometry.mark.outside)}
                    sx={{
                        position: 'absolute',
                        top: 0,
                        width: BAR.mark,
                        height: room,
                        marginLeft: `${-BAR.mark / 2}px`,
                    }}
                    style={{
                        left: percent(geometry.mark.at),
                        background: geometry.mark.outside ? tick : 'currentColor',
                    }}
                />
            ) : null}
        </Box>
    );
}

export default memo(PeriodBar);
