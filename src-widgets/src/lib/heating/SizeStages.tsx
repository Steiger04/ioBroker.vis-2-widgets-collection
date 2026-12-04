/**
 * The size-stage module of the heating family (ADR-0122 Nr. 5): from the measured Content-Box and a
 * type's rule to Voll, Einfach or the Mini tile.
 *
 * @module lib/heating/SizeStages
 * @remarks
 * Interface: a type hands over its pure rule `(box, own data) → stage`, draws Voll and Einfach itself
 * (`renderStage`; in the widget the call carries the widget's dialog, `StageDialog`, so a stage may
 * open it from a trigger of its own — inside the dialog it carries none) and fills the tile (`renderTile`: main value, line, optional controls) in the area
 * the hull leaves it (`TileArea`: the box below the head row and its gap, with the gaps the hull
 * sets between the type's parts and the head row's height — computed, not measured again; Nachtrag
 * K3). The type may name a damped factor for the head row (`TileContent.headScale`, ADR-0122
 * Nachtrag „Maßstab und Anordnungswahl“ Nr. 9): the hull draws name, open symbol and status sign at
 * it; the area stays the one at the design's head, so the type counts the head's growth in its own
 * fit (`TileArea.head`). It names
 * itself (`typeName`, `name`), its status (`status`: the chip's tone or a Meldung) and its
 * Mini-Dialog's size (`dialogSize`, from its Start-Anordnung); it may react to the dialog closing
 * (`onDialogClose`).
 *
 * Hidden behind it:
 * - the measuring: the frame's Content-Box (`useContentBox`, ADR-0098); before the first measurement
 *   the content area stays empty (Nr. 3);
 * - the `ansicht` cap: the effective stage is the lower of the box's stage and `ansicht` (Nr. 2);
 * - the Inhaltsabstand (`inset`, Nachtrag 2026-11-27): the type's inner spacing in the theme's
 *   spacing units, kept all round Voll and Einfach, half of it in the tile, all of it in the
 *   Mini-Dialog; the rule reads the box without it, so a large one lowers the stage. With Theme-Ecken
 *   it counts towards the Eckeneinzug per side (ADR-0122 Nachtrag 2026-11-28): the box lies inside
 *   the frame's inset already, so only what the Inhaltsabstand keeps beyond it comes off;
 * - the tile hull and its measures (a `body2` head row, gaps in spacing units — the area's
 *   arithmetic reads them from the theme it draws in): the whole surface is one button (keyboard by
 *   the platform), the name, the open symbol and the status sign — the warning triangle in the
 *   Meldungsfarbe for a Meldung (Störung full, Hinweis tinted), else no sign (ADR-0124 Nr. 4,
 *   Nachtrag 2 2026-11-27: no dots) — and the status in the accessible name;
 * - the widget's one Mini-Dialog (`lib/heating/MiniDialog`, Nr. 6, 7; Nachtrag 2026-11-30 K6), opened
 *   from the tile or from a stage's trigger: its open state lives here, above the stages, so it
 *   survives a stage change; it shows this module again, which inside the dialog draws the stage of
 *   the dialog's own box, without the `ansicht` cap and never below Einfach, and offers no stage a
 *   dialog there (at most two levels); on closing the focus returns to the trigger — to the tile if
 *   the trigger is gone with its stage.
 *
 * In the editor Mini shows the tile; a locked widget opens the dialog as at runtime — there is no
 * edit path of its own (Nr. 8). The host drops its edit overlay only for a locked widget here: it
 * hides its helpers for can.js widgets alone, so that way does not reach a React widget.
 */
import OpenInFull from '@mui/icons-material/OpenInFull';
import { Box, ButtonBase, Typography, useTheme, type Theme } from '@mui/material';
import { useContext, useEffect, useRef, useState, type ReactElement, type ReactNode, type Ref } from 'react';

import useContentBox from '../../hooks/useContentBox';
import { insetPadding, sideBySide, type Sides } from '../theme/cornerInset';
import { cssLengthPx, rootFontPx, themeSpacingPx } from '../theme/themeSpacing';
import MiniDialog, { InMiniDialogContext } from './MiniDialog';
import { Raised } from './EntrySurface';
import { useReducedMotion } from '../widgetFamily/motion';
import { contentInsetUnits } from '../widgetFamily/contentInset';
import {
    cappedStage,
    dialogStage,
    measuredBoxOf,
    type DrawnStage,
    type MeasuredBox,
    type SizeRule,
} from '../widgetFamily/stageRule';
import { neutralColors } from '../widgetFamily/neutralColors';
import { toneColors, type HeatingTone } from './tones';

/** The status a type names for its tile: the chip's tone, a Meldung over it, and its words. */
export interface TileStatus {
    /** The tone of the type's chip. */
    tone: Extract<HeatingTone, 'neutral' | 'heizt' | 'kühl'>;
    /** A Meldung, which wins over the tone. */
    message?: Extract<HeatingTone, 'störung' | 'hinweis'>;
    /** The status in words, for the accessible name (the chip's or the Meldung's text). */
    label?: string;
}

/** The tile hull's gaps in spacing units: between the tile's rows, between a control and the main value. */
const TILE_GAP_UNITS = { row: 0.5, control: 0.75 } as const;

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

/**
 * The Inhaltsabstand in px in the theme it draws in.
 *
 * @param theme - The theme.
 * @param stored - The stored Inhaltsabstand ({@link contentInsetUnits} reads it).
 * @returns The px; for a spacing that does not read as px, 8 px a unit (the standard theme's).
 */
export function contentInsetPx(theme: Theme, stored: unknown): number {
    return themeSpacingPx(theme, contentInsetUnits(stored));
}

/** The box inside a spacing per side (never below 0). */
const insideSides = (box: MeasuredBox, { top, right, bottom, left }: Sides): MeasuredBox => ({
    width: Math.max(0, box.width - left - right),
    height: Math.max(0, box.height - top - bottom),
});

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
    const linePx =
        fontPx === undefined
            ? undefined
            : typeof lineHeight === 'number' || /^\s*\d*\.?\d+\s*$/.test(String(lineHeight))
              ? Number(lineHeight) * fontPx
              : cssLengthPx(lineHeight, rootPx);
    const measures: TileHullMeasures = {
        head: linePx === undefined ? STANDARD_TILE_HULL.head : Math.round(Math.max(linePx, OPEN_SYMBOL_SIZE)),
        rowGap: themeSpacingPx(theme, TILE_GAP_UNITS.row),
        controlGap: themeSpacingPx(theme, TILE_GAP_UNITS.control),
    };
    tileHullCache.set(theme, measures);
    return measures;
}

/**
 * The theme's measures a type's plan counts with (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“:
 * theme typography and spacing stay the basis): one spacing unit, the `body1` text's size and line
 * height, the `h3` size — all in px but the line height, a factor of the font.
 */
export interface ThemeMeasures {
    readonly spacing: number;
    readonly text: number;
    readonly textLine: number;
    readonly h3: number;
}

/**
 * The standard theme's measures — also what a theme value stands in for that does not read as px
 * (e.g. a size in em or a CSS variable without the theme's value).
 */
export const STANDARD_THEME_MEASURES: ThemeMeasures = { spacing: 8, text: 16, textLine: 1.5, h3: 48 };

/** The measures per theme: a theme with CSS variables builds its style sheets to answer. */
const themeMeasuresCache = new WeakMap<Theme, ThemeMeasures>();

/**
 * The theme's measures a type's plan counts with, read as the theme draws them.
 *
 * @param theme - The theme the type draws in.
 * @returns The measures; the standard one for a value that does not read as px.
 */
export function themeMeasures(theme: Theme): ThemeMeasures {
    const cached = themeMeasuresCache.get(theme);
    if (cached) {
        return cached;
    }
    const rootPx = rootFontPx(theme);
    const { fontSize, lineHeight } = theme.typography.body1;
    const standard = STANDARD_THEME_MEASURES;
    const measures: ThemeMeasures = {
        spacing: themeSpacingPx(theme, 1),
        text: cssLengthPx(fontSize, rootPx) ?? standard.text,
        textLine:
            typeof lineHeight === 'number' || /^\s*\d*\.?\d+\s*$/.test(String(lineHeight))
                ? Number(lineHeight)
                : standard.textLine,
        h3: cssLengthPx(theme.typography.h3.fontSize, rootPx) ?? standard.h3,
    };
    themeMeasuresCache.set(theme, measures);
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
 * @param box - The measured Content-Box of the Mini stage.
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

/** The widget's Mini-Dialog as a stage may open it; only in the widget, never inside the dialog. */
export interface StageDialog {
    /** Whether the dialog is open. */
    readonly open: boolean;
    /** Opens it; the trigger is where the focus returns on closing. */
    readonly onOpen: (trigger: HTMLElement) => void;
}

/** Props of {@link SizeStages}. */
export interface SizeStagesProps<Data> {
    /** The type's pure rule. */
    rule: SizeRule<Data>;
    /** The type's own data the rule reads. */
    data: Data;
    /** The stored `ansicht`: the cap of the stage. */
    ansicht: unknown;
    /** The stored Inhaltsabstand in spacing units; unset or unusable reads the standard. */
    inset: unknown;
    /** Draws Voll or Einfach for the measured box; in the widget with its dialog, inside the dialog without. */
    renderStage: (stage: DrawnStage, box: MeasuredBox, dialog?: StageDialog) => ReactNode;
    /** Fills the tile in the area the hull leaves it. */
    renderTile: (area: TileArea) => TileContent;
    /** The Bezeichnung; empty shows no name line. */
    name: string | undefined;
    /** The translated type name: the dialog's title, the accessible name without a Bezeichnung. */
    typeName: string;
    /** The status of the tile's sign and accessible name. */
    status: TileStatus;
    /** The size of the type's Mini-Dialog: its start size less the standard Inhaltsabstand (`lib/heating/startArrangement`). */
    dialogSize: MeasuredBox;
    /** The type's reaction to its Mini-Dialog closing, whichever way it closes. */
    onDialogClose?: () => void;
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

    if (status.message) {
        const colors = toneColors(theme, status.message);
        return (
            <Box
                component="span"
                aria-hidden
                data-heating-status="triangle"
                data-tone={status.message}
                sx={{
                    width: STATUS_SIGN.width * factor,
                    height: STATUS_SIGN.height * factor,
                    flex: 'none',
                    // A Störung fills the triangle, a Hinweis tints it.
                    bgcolor: status.message === 'störung' ? colors.surface : colors.text,
                    clipPath: 'polygon(50% 0, 100% 100%, 0 100%)',
                }}
            />
        );
    }
    return null;
}

/** Props of {@link Tile}. */
interface TileProps {
    content: TileContent;
    name: string | undefined;
    typeName: string;
    status: TileStatus;
    /** The tile's inner spacing per side in px (half the Inhaltsabstand, counted towards the Eckeneinzug). */
    inset: Sides;
    open: boolean;
    onOpen: (trigger: HTMLElement) => void;
    buttonRef: Ref<HTMLButtonElement>;
}

/**
 * The Mini tile: the type's content under the hull's head, the whole surface one button.
 *
 * @param props - Component props.
 * @param props.content - What the type puts into the tile.
 * @param props.name - The Bezeichnung.
 * @param props.typeName - The translated type name.
 * @param props.status - The type's status.
 * @param props.inset - The tile's inner spacing per side in px.
 * @param props.open - Whether the dialog is open.
 * @param props.onOpen - Opens the dialog from the tile's button.
 * @param props.buttonRef - The tile's button.
 * @returns The tile.
 */
function Tile({ content, name, typeName, status, inset, open, onOpen, buttonRef }: TileProps): ReactElement {
    const reducedMotion = useReducedMotion();
    const theme = useTheme();
    const quiet = neutralColors(theme);
    const factor = content.headScale ?? 1;
    const label = [name || typeName, status.label].filter(Boolean).join(', ');
    const hasControls = content.start != null || content.end != null;

    return (
        <Box
            data-heating-tile=""
            sx={{
                position: 'relative',
                // A stacking context of its own: the raised controls above the tile button never show through a widget above.
                isolation: 'isolate',
                width: '100%',
                height: '100%',
                boxSizing: 'border-box',
                // The button below covers the padding as well: the whole card stays one button.
                p: insetPadding(inset) ?? 0,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: TILE_GAP_UNITS.row,
                minWidth: 0,
                overflow: 'hidden',
            }}
        >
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
                    sx={{ fontSize: OPEN_SYMBOL_SIZE * factor, flex: 'none', color: quiet.label }}
                />
            </Box>
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: hasControls ? 'space-between' : 'flex-start',
                    gap: TILE_GAP_UNITS.control,
                    minWidth: 0,
                }}
            >
                <Raised>{content.start}</Raised>
                {content.main}
                <Raised>{content.end}</Raised>
            </Box>
            {content.line == null ? null : <Box sx={{ minWidth: 0 }}>{content.line}</Box>}
            <ButtonBase
                ref={buttonRef}
                aria-label={label}
                aria-haspopup="dialog"
                aria-expanded={open}
                disableRipple={reducedMotion}
                onClick={event => onOpen(event.currentTarget)}
                sx={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 0,
                    borderRadius: 'inherit',
                    transition: reducedMotion ? 'none' : 'background-color 150ms',
                    '&:hover': { bgcolor: quiet.hover },
                    '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -2 },
                }}
            />
        </Box>
    );
}

/**
 * The content of a heating type by its size stage.
 *
 * @param props - Component props, see {@link SizeStagesProps}; the Mini-Dialog shows the module
 * again with the same props.
 * @param props.rule - The type's pure rule.
 * @param props.data - The type's own data the rule reads.
 * @param props.ansicht - The stored `ansicht`.
 * @param props.inset - The stored Inhaltsabstand.
 * @param props.renderStage - Draws Voll or Einfach.
 * @param props.renderTile - Fills the tile in the area the hull leaves it.
 * @param props.name - The Bezeichnung.
 * @param props.typeName - The translated type name.
 * @param props.status - The tile's status.
 * @param props.dialogSize - The size of the type's Mini-Dialog.
 * @param props.onDialogClose - The type's reaction to the dialog closing.
 * @returns Nothing before the first measurement, else the type's stage or the tile (and the
 * Mini-Dialog, while open).
 */
export default function SizeStages<Data>(props: SizeStagesProps<Data>): ReactElement | null {
    const { rule, data, ansicht, inset, renderStage, renderTile, name, typeName, status, dialogSize, onDialogClose } =
        props;
    const contentBox = useContentBox();
    const box = measuredBoxOf(contentBox);
    const theme = useTheme();
    const inDialog = useContext(InMiniDialogContext);
    // Above the stages: an open dialog stays open when the widget grows out of Mini (Nr. 7).
    const [open, setOpen] = useState(false);
    const tileButton = useRef<HTMLButtonElement>(null);
    const [trigger, setTrigger] = useState<HTMLElement | null>(null);
    const openFrom = (element: HTMLElement): void => {
        setTrigger(element);
        setOpen(true);
    };

    // Closing returns the focus to the trigger (Nr. 6) — after the dialog's focus trap has let go, and
    // also when it was tapped without taking the focus. A trigger gone with its stage hands over to
    // the tile, if the widget shows one now.
    const wasOpen = useRef(false);
    useEffect(() => {
        if (wasOpen.current && !open) {
            (trigger?.isConnected ? trigger : tileButton.current)?.focus();
        }
        wasOpen.current = open;
    }, [open, trigger]);

    if (!box) {
        return null;
    }

    // The Mini-Dialog keeps the Inhaltsabstand around its area already; inside it counts none. In the
    // widget it counts towards the frame's Eckeneinzug per side: full around Voll and Einfach, half in
    // the tile.
    const insetPx = contentInsetPx(theme, inset);
    const ownInset = inDialog ? 0 : insetPx;
    // What the Inhaltsabstand keeps beyond the box per side: the box lies inside the frame's
    // Eckeneinzug already (ADR-0125), and the two count side by side — the larger keeps the content
    // off the card's edge, they never add up (ADR-0122 addendum 2026-11-28, no. 2).
    const frameInset = contentBox.cornerInset ?? 0;
    const stageSides = sideBySide(ownInset, frameInset).beyond;
    const tileSides = sideBySide(ownInset / 2, frameInset).beyond;
    const content = insideSides(box, stageSides);
    const stage = inDialog ? dialogStage(rule(box, data)) : cappedStage(rule(content, data), ansicht);

    return (
        <Box
            data-heating-stage={stage}
            // The collection theme's font for all of the content: chips, hint line and dial labels are
            // no Typography and would take the host page's font (the dialog renders this Box again).
            // Buttons (pills, segments, the tile — ButtonBase) do not inherit it by themselves: the
            // browser's UA stylesheet gives <button> the system font, so they get it set as well.
            sx={{
                width: '100%',
                height: '100%',
                minWidth: 0,
                minHeight: 0,
                fontFamily: t => t.typography.fontFamily,
                '& button': { fontFamily: t => t.typography.fontFamily },
            }}
        >
            {stage === 'mini' ? (
                <Tile
                    content={renderTile(tileArea(insideSides(box, tileSides), tileHullMeasures(theme)))}
                    name={name}
                    typeName={typeName}
                    status={status}
                    inset={tileSides}
                    open={open}
                    onOpen={openFrom}
                    buttonRef={tileButton}
                />
            ) : inDialog ? (
                renderStage(stage, box)
            ) : (
                <Box
                    data-heating-inset=""
                    sx={{
                        width: '100%',
                        height: '100%',
                        minWidth: 0,
                        minHeight: 0,
                        boxSizing: 'border-box',
                        p: insetPadding(stageSides) ?? 0,
                    }}
                >
                    {renderStage(stage, content, { open, onOpen: openFrom })}
                </Box>
            )}
            {inDialog ? null : (
                <MiniDialog
                    open={open}
                    onClose={() => {
                        setOpen(false);
                        onDialogClose?.();
                    }}
                    title={typeName}
                    label={name || typeName}
                    size={dialogSize}
                    inset={insetPx}
                >
                    <SizeStages {...props} />
                </MiniDialog>
            )}
        </Box>
    );
}
