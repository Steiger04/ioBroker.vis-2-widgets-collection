/**
 * The size stages with the tile of the types that have a name and a status: the shared ones
 * (`widgets/families/shared/SizeStages`) with a tile of head row, main value and footer line (ADR-0122 Nr. 5,
 * Nachtrag 2026-12-04 shared parts).
 *
 * @module widgets/families/shared/TileStages
 * @remarks
 * Interface: that of the shared size stages, but a type names its status (`status`: the
 * chip's tone or a Meldung) and fills its tile (`renderTile`: main value, line, optional controls)
 * in the area below the head row and its gap (`TileArea`, with the gaps between the type's parts and
 * the head row's height — computed, not measured again; Nachtrag K3). The type may name a damped
 * factor for the head row (`TileContent.headScale`, ADR-0122 Nachtrag „Maßstab und Anordnungswahl“
 * Nr. 9): name, open symbol and status sign draw at it; the area stays the one at the design's head,
 * so the type counts the head's growth in its own fit (`TileArea.head`).
 *
 * Hidden behind it: the tile's rows and their measures (a `body2` head row, gaps in spacing units —
 * the area's arithmetic reads them from the theme it draws in): the name, the open symbol and the
 * status sign — the warning triangle in the Meldungsfarbe for a Meldung (Störung full, Hinweis
 * tinted), else no sign (ADR-0124 Nr. 4, Nachtrag 2 2026-11-27: no dots) — and the status in the
 * tile's accessible name. On a ground of the type's own (`tileGround`) they take its text colour. The tap surface, the keyboard, the dialog and the focus are the shared
 * module's.
 */
import OpenInFull from '@mui/icons-material/OpenInFull';
import { Box, Typography, useTheme, type Theme } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

import useCardSurface from '@/core/widget/useCardSurface';
import { cssLengthPx, lineHeightFactor, rootFontPx, themeSpacingPx } from '@/core/theme/themeSpacing';
import SizeStages, { ABOVE_TAP_SURFACE, TILE_ROW_GAP, type SizeStagesProps } from './SizeStages';
import type { MeasuredBox } from './stageRule';
import { neutralColors } from './neutralColors';
import WarningTriangle from './WarningTriangle';
import { messageSignColor, type Tone } from './tones';

/** The status a type names for its tile: the chip's tone, a Meldung over it, and its words. */
export interface TileStatus {
    /** The tone of the type's chip. */
    tone: Extract<Tone, 'neutral' | 'heizt' | 'kühl'>;
    /** A Meldung, which wins over the tone. */
    message?: Extract<Tone, 'störung' | 'hinweis'>;
    /** The status in words, for the accessible name (the chip's or the Meldung's text). */
    label?: string;
}

/** The gap between a control and the main value, in spacing units. */
const CONTROL_GAP = 0.75;

/** The open symbol's size in px: the head row is never lower. */
const OPEN_SYMBOL_SIZE = 16;

/** The status sign's triangle in px. */
const STATUS_SIGN = { width: 10, height: 9 } as const;

/** The tile hull's drawn sizes in px: the head row and the two gaps it sets. */
export interface TileHullMeasures {
    readonly head: number;
    readonly rowGap: number;
    readonly controlGap: number;
}

/**
 * The hull's measures in the standard theme (spacing 8 px, a `body2` line of 20 px) — also what a
 * theme value stands in for that does not read as px (e.g. a spacing in em or a CSS variable
 * without the theme's value).
 */
const STANDARD_TILE_HULL: TileHullMeasures = { head: 20, rowGap: 4, controlGap: 6 };

/**
 * The name's font at the head row's factor: the theme's `body2` at 1 (its own rules included), else
 * its size times the factor — the line height follows.
 *
 * @param theme - The theme.
 * @param factor - The head row's factor.
 * @returns The `sx` font size, if any.
 */
const headFontSize = (theme: Theme, factor: number): { fontSize?: string } => {
    if (factor === 1) {
        return {};
    }
    const size = theme.typography.body2.fontSize;
    const px = cssLengthPx(size, rootFontPx(theme));
    return { fontSize: px === undefined ? `calc(${size} * ${factor})` : `${px * factor}px` };
};

/** The hull's measures per theme: a theme with CSS variables builds its style sheets to answer. */
const tileHullCache = new WeakMap<Theme, TileHullMeasures>();

/**
 * The tile hull's measures in the theme it draws in: the head row is one `body2` line (the name),
 * at least the open symbol; the gaps are the theme's spacing units.
 *
 * @param theme - The theme the hull draws in.
 * @returns The measures in px; the standard one for a value that does not read as px.
 */
export function tileHullMeasures(theme: Theme): TileHullMeasures {
    const cached = tileHullCache.get(theme);
    if (cached) {
        return cached;
    }
    const rootPx = rootFontPx(theme);
    const { fontSize, lineHeight } = theme.typography.body2;
    const fontPx = cssLengthPx(fontSize, rootPx);
    const factor = lineHeightFactor(lineHeight);
    const linePx =
        fontPx === undefined ? undefined : factor === undefined ? cssLengthPx(lineHeight, rootPx) : factor * fontPx;
    const measures: TileHullMeasures = {
        head: linePx === undefined ? STANDARD_TILE_HULL.head : Math.round(Math.max(linePx, OPEN_SYMBOL_SIZE)),
        rowGap: themeSpacingPx(theme, TILE_ROW_GAP),
        controlGap: themeSpacingPx(theme, CONTROL_GAP),
    };
    tileHullCache.set(theme, measures);
    return measures;
}

/** The area a type fills in its tile, below the hull's head row and the gap under it. */
export interface TileArea extends MeasuredBox {
    /**
     * The head row's height in px at the design: a type that grows the head (`TileContent.headScale`)
     * takes the growth off this area.
     */
    readonly head: number;
    /** The gap the hull sets between the main row and the footer line, in px. */
    readonly rowGap: number;
    /** The gap the hull sets between a control and the main value, in px. */
    readonly controlGap: number;
}

/**
 * The area the tile hull leaves a type in a box: the same width, the height below the head row and
 * its gap (never below 0), and the hull's gaps between the type's parts — computed, no second
 * measurement.
 *
 * @param box - The tile's box (`SizeStages`).
 * @param hull - The hull's measures ({@link tileHullMeasures}); those of the standard theme by default.
 * @returns The area of the type's tile content.
 */
export function tileArea(box: MeasuredBox, hull: TileHullMeasures = STANDARD_TILE_HULL): TileArea {
    return {
        width: box.width,
        height: Math.max(0, box.height - hull.head - hull.rowGap),
        head: hull.head,
        rowGap: hull.rowGap,
        controlGap: hull.controlGap,
    };
}

/** What a type puts into its tile below the hull's head. */
export interface TileContent {
    /** The main value. */
    main: ReactNode;
    /** The footer line. */
    line?: ReactNode;
    /** A control before the main value, raised above the tile's button. */
    start?: ReactNode;
    /** A control after the main value, raised above the tile's button. */
    end?: ReactNode;
    /** The factor of the head row — name, open symbol and status sign —, damped; 1 by default. */
    headScale?: number;
}

/**
 * The tile's status sign: precedence Störung > Hinweis (ADR-0124 Nr. 4); without a Meldung none
 * (Nachtrag 2 2026-11-27: no dots — the chip's tone stays in the accessible name).
 *
 * @param props - Component props.
 * @param props.status - The type's status.
 * @param props.factor - The head row's factor.
 * @returns The triangle in the Meldungsfarbe, else nothing.
 */
function StatusSign({ status, factor }: { status: TileStatus; factor: number }): ReactElement | null {
    const theme = useTheme();
    const surface = useCardSurface();

    if (status.message) {
        return (
            <WarningTriangle
                width={STATUS_SIGN.width * factor}
                height={STATUS_SIGN.height * factor}
                // A Störung fills the triangle, a Hinweis tints it.
                color={surface?.text ?? messageSignColor(theme, status.message)}
                data-heating-status="triangle"
                data-tone={status.message}
            />
        );
    }
    return null;
}

/** Props of {@link TileRows}. */
interface TileRowsProps {
    content: TileContent;
    name: string | undefined;
    status: TileStatus;
}

/**
 * The rows of the tile: the head row over the type's content.
 *
 * @param props - Component props.
 * @param props.content - What the type puts into the tile.
 * @param props.name - The Bezeichnung.
 * @param props.status - The type's status.
 * @returns The rows; the tile stacks them.
 */
function TileRows({ content, name, status }: TileRowsProps): ReactElement {
    const theme = useTheme();
    const surface = useCardSurface();
    const factor = content.headScale ?? 1;
    const hasControls = content.start != null || content.end != null;

    return (
        <>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
                <StatusSign
                    status={status}
                    factor={factor}
                />
                {name ? (
                    <Typography
                        data-heating-tile-name=""
                        variant="body2"
                        noWrap
                        sx={{ flex: 1, minWidth: 0, fontWeight: 500, ...headFontSize(theme, factor) }}
                    >
                        {name}
                    </Typography>
                ) : (
                    <Box sx={{ flex: 1 }} />
                )}
                <OpenInFull
                    data-heating-open=""
                    aria-hidden
                    sx={{
                        fontSize: OPEN_SYMBOL_SIZE * factor,
                        flex: 'none',
                        color: surface?.text ?? neutralColors(theme).label,
                    }}
                />
            </Box>
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: hasControls ? 'space-between' : 'flex-start',
                    gap: CONTROL_GAP,
                    minWidth: 0,
                }}
            >
                {content.start == null ? null : <Box sx={ABOVE_TAP_SURFACE}>{content.start}</Box>}
                {content.main}
                {content.end == null ? null : <Box sx={ABOVE_TAP_SURFACE}>{content.end}</Box>}
            </Box>
            {content.line == null ? null : <Box sx={{ minWidth: 0 }}>{content.line}</Box>}
        </>
    );
}

/** Props of {@link TileStages}: this tile always opens a dialog (no `tap`). */
export interface TileStagesProps<Data> extends Omit<SizeStagesProps<Data>, 'renderTile' | 'statusText' | 'tap'> {
    /** Fills the tile in the area below its head row. */
    renderTile: (area: TileArea) => TileContent;
    /** The status of the tile's sign and accessible name. */
    status: TileStatus;
}

/**
 * The content of a type by its size stage.
 *
 * @param props - Component props, see {@link TileStagesProps}.
 * @param props.renderTile - Fills the tile in the area below its head row.
 * @param props.status - The tile's status.
 * @returns The shared size stages with this tile.
 */
export default function TileStages<Data>({ renderTile, status, ...stages }: TileStagesProps<Data>): ReactElement {
    const theme = useTheme();

    return (
        <SizeStages
            {...stages}
            statusText={status.label}
            renderTile={box => (
                <TileRows
                    content={renderTile(tileArea(box, tileHullMeasures(theme)))}
                    name={stages.name}
                    status={status}
                />
            )}
        />
    );
}
