/**
 * The size-stage module (ADR-0122 Nr. 5): from the measured Content-Box and a type's rule to Voll,
 * Einfach or the Mini tile.
 *
 * @module lib/widgetFamily/SizeStages
 * @remarks
 * Interface: a type hands over its pure rule `(box, own data) → stage`, draws Voll and Einfach itself
 * (`renderStage`; in the widget the call carries the widget's dialog, `StageDialog`, so a stage may
 * open it from a trigger of its own — inside the dialog it carries none) and draws the whole tile
 * (`renderTile`, for the box inside half the Inhaltsabstand; Nachtrag 2026-12-04 shared parts). It names
 * itself (`typeName`, `name`), its status in words (`statusText`) and its Mini-Dialog's size
 * (`dialogSize`, from its Start-Anordnung); it may react to the dialog closing (`onDialogClose`).
 * The module knows no family.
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
 * - the tile hull: the whole surface is one button (keyboard by the platform), named by the name, else
 *   the type name, and the status in words;
 * - the widget's one Mini-Dialog (`lib/widgetFamily/MiniDialog`, Nr. 6, 7; Nachtrag 2026-11-30 K6), opened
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
import { Box, ButtonBase, useTheme, type Theme } from '@mui/material';
import { useContext, useEffect, useRef, useState, type ReactElement, type ReactNode, type Ref } from 'react';

import useCardSurface, { type CardSurface } from '../../hooks/useCardSurface';
import useContentBox from '../../hooks/useContentBox';
import { insetPadding, sideBySide, type Sides } from '../theme/cornerInset';
import { cssLengthPx, rootFontPx, themeSpacingPx } from '../theme/themeSpacing';
import MiniDialog, { InMiniDialogContext } from './MiniDialog';
import { useReducedMotion } from './motion';
import { contentInsetUnits } from './contentInset';
import { cappedStage, dialogStage, measuredBoxOf, type DrawnStage, type MeasuredBox, type SizeRule } from './stageRule';
import { neutralColors } from './neutralColors';

/** The least gap between a tile's rows, in spacing units. */
export const TILE_ROW_GAP = 0.5;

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
    /**
     * Draws the whole tile for its box: one row or several, stacked from the tile's top to its
     * bottom edge with at least {@link TILE_ROW_GAP} between them.
     */
    renderTile: (box: MeasuredBox) => ReactNode;
    /** The Bezeichnung, for the accessible names. */
    name: string | undefined;
    /** The translated type name: the dialog's title, the accessible name without a Bezeichnung. */
    typeName: string;
    /** The type's status in words, which the tile's accessible name adds. */
    statusText?: string;
    /** The size of the type's Mini-Dialog: its start size less the standard Inhaltsabstand (`lib/widgetFamily/startArrangement`). */
    dialogSize: MeasuredBox;
    /** The type's reaction to its Mini-Dialog closing, whichever way it closes. */
    onDialogClose?: () => void;
    /** A surface of the type's own behind its Mini-Dialog; the card's it hands to the frame itself. */
    surface?: CardSurface;
}

/** Props of {@link Tile}. */
interface TileProps {
    /** What the type draws into the tile. */
    children: ReactNode;
    /** The tap surface's accessible name. */
    label: string;
    /** The tile's inner spacing per side in px (half the Inhaltsabstand, counted towards the Eckeneinzug). */
    inset: Sides;
    open: boolean;
    onOpen: (trigger: HTMLElement) => void;
    buttonRef: Ref<HTMLButtonElement>;
}

/**
 * The Mini tile: the type's content, the whole surface one button.
 *
 * @param props - Component props.
 * @param props.children - What the type draws into the tile.
 * @param props.label - The tap surface's accessible name.
 * @param props.inset - The tile's inner spacing per side in px.
 * @param props.open - Whether the dialog is open.
 * @param props.onOpen - Opens the dialog from the tile's button.
 * @param props.buttonRef - The tile's button.
 * @returns The tile.
 */
function Tile({ children, label, inset, open, onOpen, buttonRef }: TileProps): ReactElement {
    const reducedMotion = useReducedMotion();
    const quiet = neutralColors(useTheme());
    // On a surface of the type's own hover and focus are rings in its text colour: a tint over the tile
    // would take contrast from the text, and the primary colour need not read there.
    const onSurface = useCardSurface()?.text;

    return (
        <Box
            data-widget-family-tile=""
            sx={{
                position: 'relative',
                // A stacking context of its own: controls a type raises above the tile button never show through a widget above.
                isolation: 'isolate',
                width: '100%',
                height: '100%',
                boxSizing: 'border-box',
                // The button below covers the padding as well: the whole card stays one button.
                p: insetPadding(inset) ?? 0,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: TILE_ROW_GAP,
                minWidth: 0,
                overflow: 'hidden',
            }}
        >
            {children}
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
                    // The rings take the rounding of the content area they run along, which would clip them.
                    borderRadius: onSurface ? 1 : 'inherit',
                    transition: reducedMotion ? 'none' : 'background-color 150ms',
                    '&:hover': onSurface ? { boxShadow: `inset 0 0 0 1px ${onSurface}` } : { bgcolor: quiet.hover },
                    '&.Mui-focusVisible': {
                        outline: '2px solid',
                        outlineColor: onSurface ?? 'primary.main',
                        outlineOffset: -2,
                    },
                }}
            />
        </Box>
    );
}

/**
 * The content of a type by its size stage.
 *
 * @param props - Component props, see {@link SizeStagesProps}; the Mini-Dialog shows the module
 * again with the same props.
 * @param props.rule - The type's pure rule.
 * @param props.data - The type's own data the rule reads.
 * @param props.ansicht - The stored `ansicht`.
 * @param props.inset - The stored Inhaltsabstand.
 * @param props.renderStage - Draws Voll or Einfach.
 * @param props.renderTile - Draws the whole tile for its box.
 * @param props.name - The Bezeichnung.
 * @param props.typeName - The translated type name.
 * @param props.statusText - The type's status in words.
 * @param props.dialogSize - The size of the type's Mini-Dialog.
 * @param props.onDialogClose - The type's reaction to the dialog closing.
 * @param props.surface - A surface of the type's own behind its Mini-Dialog.
 * @returns Nothing before the first measurement, else the type's stage or the tile (and the
 * Mini-Dialog, while open).
 */
export default function SizeStages<Data>(props: SizeStagesProps<Data>): ReactElement | null {
    const {
        rule,
        data,
        ansicht,
        inset,
        renderStage,
        renderTile,
        name,
        typeName,
        statusText,
        dialogSize,
        onDialogClose,
        surface,
    } = props;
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
            data-widget-family-stage={stage}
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
                    label={[name || typeName, statusText].filter(Boolean).join(', ')}
                    inset={tileSides}
                    open={open}
                    onOpen={openFrom}
                    buttonRef={tileButton}
                >
                    {renderTile(insideSides(box, tileSides))}
                </Tile>
            ) : inDialog ? (
                renderStage(stage, box)
            ) : (
                <Box
                    data-widget-family-inset=""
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
                    surface={surface}
                >
                    <SizeStages {...props} />
                </MiniDialog>
            )}
        </Box>
    );
}
