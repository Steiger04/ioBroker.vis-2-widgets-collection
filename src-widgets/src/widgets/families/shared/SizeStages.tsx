/**
 * The size-stage module (ADR-0122 Nr. 5): from the measured Content-Box and a type's rule to Voll,
 * Einfach or the Mini tile.
 *
 * @module widgets/families/shared/SizeStages
 * @remarks
 * Interface: a type hands over its pure rule `(box, own data) → stage`, draws Voll and Einfach itself
 * (`renderStage`; in the widget the call carries the widget's dialog, `StageDialog`, so a stage may
 * open it from a trigger of its own — inside the dialog it carries none) and draws the whole tile
 * (`renderTile`, for the box inside half the Inhaltsabstand; Nachtrag 2026-12-04 shared parts). It names
 * itself (`typeName`, `name`), its status in words (`statusText`) and its Mini-Dialog's size
 * (`dialogSize`, from its Start-Anordnung); it may react to the dialog closing (`onDialogClose`).
 * The module knows no family.
 *
 * Two deviations a type may hand in (ADR-0122 Nachtrag 2026-12-04, a widget that shows everything),
 * each the shared rule without it: `tap` — the dialog exists only while the widget shows less than
 * there is to see, and then the whole surface opens it in every stage, or, in the stages `tap.controls`
 * names, an open button the stage draws itself (Nachtrag 2026-12-07, the types one operates);
 * `dialogContentHeight` — the dialog leaves nothing out and scrolls (`widgets/families/shared/DialogScroll`).
 *
 * Hidden behind it:
 * - the measuring: the frame's Content-Box (`useContentBox`, ADR-0098); before the first measurement
 *   the content area stays empty (Nr. 3);
 * - the `ansicht` cap: the effective stage is the lower of the box's stage and `ansicht` (Nr. 2);
 * - the Inhaltsabstand (`inset`, Nachtrag 2026-11-27): the type's inner spacing in the theme's
 *   spacing units, kept all round Voll and Einfach, half of it in the tile, all of it in the
 *   Mini-Dialog; the rule reads the box without it, so a large one lowers the stage. With Theme-Ecken
 *   it counts towards the Eckeneinzug per side (ADR-0122 Nachtrag 2026-11-28): the box lies inside
 *   the frame's inset already, so only what the Inhaltsabstand keeps beyond it comes off. Under
 *   circle and ellipse the box still holds the frame's Rundungseinzug: per side the larger of it and
 *   the Inhaltsabstand comes off, so the content plans for the rectangle inside the round clip;
 * - the tap surface: one button beside the content (keyboard by the platform) — over the tile, named by
 *   the name, else the type name, and the status in words; with `tap` over the whole card, header,
 *   footer and spacing included;
 * - a ground of the type's own behind the tile (`tileGround`), as far as the card goes round its content: under
 *   the Eckeneinzug too, while the tile's text stays out of the corners;
 * - the widget's one Mini-Dialog (`widgets/families/shared/MiniDialog`, Nr. 6, 7; Nachtrag 2026-11-30 K6), opened
 *   from the tile or from a stage's trigger: its open state lives here, above the stages, so it
 *   survives a stage change; it shows this module again, which inside the dialog draws the stage of
 *   the dialog's own box, without the `ansicht` cap and never below Einfach, and offers no stage a
 *   dialog there (at most two levels); on closing the focus returns to the trigger — to the tile or the
 *   whole surface if the trigger is gone with its stage, to the widget if it has none any more (`tap`).
 *
 * In the editor Mini shows the tile; a locked widget opens the dialog as at runtime — there is no
 * edit path of its own (Nr. 8). The host drops its edit overlay only for a locked widget here: it
 * hides its helpers for can.js widgets alone, so that way does not reach a React widget.
 */
import { Box, ButtonBase, useTheme, type Theme } from '@mui/material';
import {
    useContext,
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
    type ReactElement,
    type ReactNode,
    type Ref,
} from 'react';
import { createPortal } from 'react-dom';

import useCardElement from '@/core/widget/useCardElement';
import useCardSurface, {
    CardSurfaceContext,
    focusRingSx,
    surfaceTextSx,
    type CardSurface,
} from '@/core/widget/useCardSurface';
import useContentBox from '@/core/widget/useContentBox';
import { insetPadding, sideBySide, type Sides } from '@/core/theme/cornerInset';
import { cssLengthPx, lineHeightFactor, rootFontPx, themeSpacingPx } from '@/core/theme/themeSpacing';
import DialogScroll from './DialogScroll';
import MiniDialog, { InMiniDialogContext } from './MiniDialog';
import { useReducedMotion } from './motion';
import { contentInsetUnits } from './contentInset';
import {
    cappedStage,
    dialogStage,
    measuredBoxOf,
    type DrawnStage,
    type MeasuredBox,
    type SizeRule,
    type SizeStage,
} from './stageRule';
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
        textLine: lineHeightFactor(lineHeight) ?? standard.textLine,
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
    /**
     * The whole surface opens it here: the stage or the tile draws no trigger of its own, at most an
     * open symbol. Left out: the stage opens it from a trigger of its own.
     */
    readonly bySurface?: true;
}

/**
 * A type whose dialog exists only while the widget shows less than there is to see: the whole surface
 * opens it then, in every stage (ADR-0122 Nachtrag 2026-12-04).
 */
export interface TapOpening {
    /**
     * Whether the widget shows less in this stage and box (the one the type draws it in) than its
     * dialog does; pure, from the box and the settings. If not, there is no dialog to open.
     */
    opens: (stage: SizeStage, box: MeasuredBox) => boolean;
    /** The tap surface's accessible name. */
    label: string;
    /** What assistive technology reads after the name; never seen. */
    description?: ReactNode;
    /**
     * The stages that carry controls (ADR-0122 Nachtrag 2026-12-07, the types one operates): there the
     * whole surface never opens; the stage is handed the dialog, only while there is one, and opens it
     * from an open button it draws itself (where that button lies is the type's). Left out: none, the
     * whole surface opens in every stage.
     */
    controls?: readonly DrawnStage[];
}

/** What lies behind a tile: a surface of the type's own, and what the type draws on it. */
export interface TileGround {
    /** The surface, whole; the tile's rows and its tap surface take its text colour. */
    readonly surface: Pick<CardSurface, 'paint' | 'text'>;
    /** Drawn on it, hidden from assistive technology and never tapped. */
    readonly drawn?: ReactNode;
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
    /** Draws Voll or Einfach for the measured box; in the widget with its dialog, if there is one, inside the dialog without. */
    renderStage: (stage: DrawnStage, box: MeasuredBox, dialog?: StageDialog) => ReactNode;
    /**
     * Draws the whole tile for its box: one row or several, stacked from the tile's top to its
     * bottom edge with at least {@link TILE_ROW_GAP} between them. The call carries the dialog the
     * tile opens, if there is one: only then may the tile show an open symbol.
     */
    renderTile: (box: MeasuredBox, dialog?: StageDialog) => ReactNode;
    /** What lies behind the tile; without it the card. */
    tileGround?: TileGround;
    /**
     * When and by what name the whole surface opens the dialog. Without it there always is one: the
     * tile opens it, Voll and Einfach by a trigger of their own.
     */
    tap?: TapOpening;
    /** The Bezeichnung, for the accessible names. */
    name: string | undefined;
    /** The translated type name: the dialog's title, the accessible name without a Bezeichnung. */
    typeName: string;
    /** The type's status in words, which the tile's accessible name adds. */
    statusText?: string;
    /** The size of the type's Mini-Dialog: its start size less the standard Inhaltsabstand (`widgets/families/shared/startArrangement`). */
    dialogSize: MeasuredBox;
    /**
     * The height in px everything the type has to show needs in the dialog's area. With it the dialog
     * draws Voll and leaves nothing out: what the area does not hold scrolls. Without it the rule
     * decides there as well, down to Einfach.
     */
    dialogContentHeight?: (area: MeasuredBox) => number;
    /** The type's reaction to its Mini-Dialog closing, whichever way it closes. */
    onDialogClose?: () => void;
    /** A surface of the type's own behind its Mini-Dialog; the card's it hands to the frame itself. */
    surface?: CardSurface;
}

/**
 * What a box needs for a {@link TapSurface} in it. A stacking context of its own: controls a type
 * raises above the surface never show through a widget above.
 */
const UNDER_TAP_SURFACE = { position: 'relative', isolation: 'isolate' } as const;

/** The layer of a control that stands above a tap surface: tapping it never opens the dialog. */
export const ABOVE_TAP_SURFACE = { position: 'relative', zIndex: 1, display: 'flex', flex: 'none' } as const;

/** Props of {@link TapSurface}. */
interface TapSurfaceProps {
    /** The accessible name. */
    label: string;
    /** What assistive technology reads after the name. */
    description?: ReactNode;
    /** The dialog it opens. */
    dialog: StageDialog;
    buttonRef: Ref<HTMLButtonElement>;
    /** The card it covers whole; without it the box it stands in (the parent positions it). */
    card?: HTMLElement;
}

/**
 * The button over the whole surface, beside the content it lies over.
 *
 * @param props - Component props.
 * @param props.label - The accessible name.
 * @param props.description - What assistive technology reads after the name.
 * @param props.dialog - The dialog it opens.
 * @param props.buttonRef - The button.
 * @param props.card - The card it covers whole.
 * @returns The button, after its description.
 */
function TapSurface({ label, description, dialog, buttonRef, card }: TapSurfaceProps): ReactElement {
    const reducedMotion = useReducedMotion();
    const quiet = neutralColors(useTheme());
    const descriptionId = useId();
    // On a surface of the type's own the hover is a ring in its text colour as the focus is: a tint over
    // the tile would take contrast from the text.
    const surface = useCardSurface();

    const button = (
        <>
            {description == null ? null : (
                <span
                    id={descriptionId}
                    hidden
                >
                    {description}
                </span>
            )}
            <ButtonBase
                ref={buttonRef}
                aria-label={label}
                aria-describedby={description == null ? undefined : descriptionId}
                aria-haspopup="dialog"
                aria-expanded={dialog.open}
                disableRipple={reducedMotion}
                onClick={event => dialog.onOpen(event.currentTarget)}
                sx={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 0,
                    // The rings take the rounding of the area they run along, which would clip them: the
                    // card hands it down, the tile has none of its own.
                    borderRadius: surface && !card ? 1 : 'inherit',
                    transition: reducedMotion ? 'none' : 'background-color 150ms',
                    '&:hover': surface ? { boxShadow: `inset 0 0 0 1px ${surface.text}` } : { bgcolor: quiet.hover },
                    '&.Mui-focusVisible': focusRingSx(surface),
                    // Only a card with this button in it is its box.
                    ...(card && { '*:has(> &)': UNDER_TAP_SURFACE }),
                }}
            />
        </>
    );
    return card ? createPortal(button, card) : button;
}

/** Props of {@link Tile}. */
interface TileProps {
    /** What the type draws into the tile, and the tap surface over it. */
    children: ReactNode;
    /** The tile's inner spacing per side in px (half the Inhaltsabstand, counted towards the Eckeneinzug). */
    inset: Sides;
    /** What lies behind it. */
    ground: TileGround | undefined;
    /** How far the card goes round the tile, per side in px: the ground fills it. */
    around: Sides | undefined;
}

/**
 * The Mini tile's hull.
 *
 * @param props - Component props.
 * @param props.children - What the type draws into the tile, and the tap surface over it.
 * @param props.inset - The tile's inner spacing per side in px.
 * @param props.ground - What lies behind it.
 * @param props.around - How far the card goes round the tile.
 * @returns The tile.
 */
function Tile({ children, inset, ground, around }: TileProps): ReactElement {
    const cardSurface = useCardSurface();
    const surface = useMemo(() => ground && { ...ground.surface, glassOpacity: 1 }, [ground]);
    return (
        <CardSurfaceContext.Provider value={surface ?? cardSurface}>
            <Box
                data-widget-family-tile=""
                sx={{
                    ...UNDER_TAP_SURFACE,
                    width: '100%',
                    height: '100%',
                    boxSizing: 'border-box',
                    // The tap surface covers the padding as well: the whole card stays one button.
                    p: insetPadding(inset) ?? 0,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: TILE_ROW_GAP,
                    minWidth: 0,
                    // The ground reaches beyond the tile; the card cuts it off at its corners.
                    overflow: ground ? 'visible' : 'hidden',
                    ...surfaceTextSx(surface),
                }}
            >
                {ground ? (
                    <Box
                        aria-hidden
                        data-widget-family-tile-ground=""
                        sx={{
                            position: 'absolute',
                            top: -(around?.top ?? 0),
                            right: -(around?.right ?? 0),
                            bottom: -(around?.bottom ?? 0),
                            left: -(around?.left ?? 0),
                            zIndex: -1,
                            overflow: 'hidden',
                            background: ground.surface.paint,
                            pointerEvents: 'none',
                        }}
                    >
                        {ground.drawn}
                    </Box>
                ) : null}
                {children}
            </Box>
        </CardSurfaceContext.Provider>
    );
}

/** Props of {@link StageBox}. */
interface StageBoxProps {
    /** The stage drawn inside. */
    stage: SizeStage;
    /** The box as a target for the focus, never a tab stop. */
    focusRef?: Ref<HTMLDivElement>;
    children: ReactNode;
}

/**
 * The box round a type's content, in the widget and in its dialog.
 *
 * @param props - Component props.
 * @param props.stage - The stage drawn inside.
 * @param props.focusRef - The box as a target for the focus.
 * @param props.children - The content.
 * @returns The box.
 */
function StageBox({ stage, focusRef, children }: StageBoxProps): ReactElement {
    return (
        <Box
            ref={focusRef}
            tabIndex={focusRef ? -1 : undefined}
            data-widget-family-stage={stage}
            // The collection theme's font for all of the content: text outside a Typography would take
            // the host page's font (the dialog renders this Box again). Buttons do not inherit it by
            // themselves: the browser's UA stylesheet gives every <button> (ButtonBase, the tile's one
            // included) the system font, so they get it set as well.
            sx={{
                width: '100%',
                height: '100%',
                minWidth: 0,
                minHeight: 0,
                fontFamily: t => t.typography.fontFamily,
                '& button': { fontFamily: t => t.typography.fontFamily },
                // Nothing to operate, so no ring.
                ...(focusRef && { outline: 'none' }),
            }}
        >
            {children}
        </Box>
    );
}

/**
 * The type's content in its Mini-Dialog, for the dialog's own box: without the `ansicht` cap, never
 * below Einfach, with no dialog of its own (Nr. 7). The dialog keeps the Inhaltsabstand around its area
 * already.
 *
 * @param props - Component props, see {@link SizeStagesProps}.
 * @param props.rule - The type's pure rule.
 * @param props.data - The type's own data the rule reads.
 * @param props.inset - The stored Inhaltsabstand.
 * @param props.renderStage - Draws Voll or Einfach.
 * @param props.dialogContentHeight - The height everything needs in the dialog's area.
 * @param props.name - The Bezeichnung.
 * @param props.typeName - The translated type name.
 * @returns Nothing before the first measurement, else the type's stage.
 */
function DialogStages<Data>({
    rule,
    data,
    inset,
    renderStage,
    dialogContentHeight,
    name,
    typeName,
}: SizeStagesProps<Data>): ReactElement | null {
    const box = measuredBoxOf(useContentBox());
    const theme = useTheme();
    if (!box) {
        return null;
    }
    if (dialogContentHeight) {
        return (
            <StageBox stage="voll">
                <DialogScroll
                    area={box}
                    heightIn={dialogContentHeight}
                    spacing={contentInsetPx(theme, inset)}
                    label={name || typeName}
                >
                    {full => renderStage('voll', full)}
                </DialogScroll>
            </StageBox>
        );
    }
    const stage = dialogStage(rule(box, data));
    return <StageBox stage={stage}>{renderStage(stage, box)}</StageBox>;
}

/**
 * The type's content in the widget: its stage or the tile, and the widget's one Mini-Dialog.
 *
 * @param props - Component props, see {@link SizeStagesProps}; the Mini-Dialog shows the module
 * again with the same props.
 * @param props.rule - The type's pure rule.
 * @param props.data - The type's own data the rule reads.
 * @param props.ansicht - The stored `ansicht`.
 * @param props.inset - The stored Inhaltsabstand.
 * @param props.renderStage - Draws Voll or Einfach.
 * @param props.renderTile - Draws the whole tile for its box.
 * @param props.tileGround - What lies behind the tile.
 * @param props.tap - When and by what name the whole surface opens the dialog.
 * @param props.name - The Bezeichnung.
 * @param props.typeName - The translated type name.
 * @param props.statusText - The type's status in words.
 * @param props.dialogSize - The size of the type's Mini-Dialog.
 * @param props.onDialogClose - The type's reaction to the dialog closing.
 * @param props.surface - A surface of the type's own behind its Mini-Dialog.
 * @returns Nothing before the first measurement, else the type's stage or the tile (and the
 * Mini-Dialog, while open).
 */
function WidgetStages<Data>(props: SizeStagesProps<Data>): ReactElement | null {
    const {
        rule,
        data,
        ansicht,
        inset,
        renderStage,
        renderTile,
        tileGround,
        tap,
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
    const card = useCardElement();
    // Above the stages: an open dialog stays open when the widget grows out of Mini (Nr. 7).
    const [open, setOpen] = useState(false);
    const tapSurface = useRef<HTMLButtonElement>(null);
    const stageBox = useRef<HTMLDivElement>(null);
    const [trigger, setTrigger] = useState<HTMLElement | null>(null);
    const openFrom = (element: HTMLElement): void => {
        setTrigger(element);
        setOpen(true);
    };

    // Closing returns the focus to the trigger (Nr. 6) — after the dialog's focus trap has let go, and
    // also when it was tapped without taking the focus. A trigger gone with its stage hands over to
    // the tile, if the widget shows one now; with `tap` there may be no button any more, then to the
    // widget itself.
    const wasOpen = useRef(false);
    useEffect(() => {
        if (wasOpen.current && !open) {
            (trigger?.isConnected ? trigger : (tapSurface.current ?? stageBox.current))?.focus();
        }
        wasOpen.current = open;
    }, [open, trigger]);

    if (!box) {
        return null;
    }

    // The Inhaltsabstand counts towards the frame's Eckeneinzug per side: full around Voll and Einfach,
    // half in the tile.
    const insetPx = contentInsetPx(theme, inset);
    // What the Inhaltsabstand keeps beyond the box per side: the box lies inside the frame's
    // Eckeneinzug already (ADR-0125), and the two count side by side — the larger keeps the content
    // off the card's edge, they never add up (ADR-0122 addendum 2026-11-28, no. 2).
    // Under circle and ellipse the box still holds the Rundungseinzug: the content keeps it, side by
    // side with the Inhaltsabstand, so it plans for the rectangle inside the round clip.
    const frameInset = contentBox.cornerInset ?? 0;
    const { roundInset } = contentBox;
    const keptSides = (spacing: number): Sides =>
        roundInset ? sideBySide(spacing, roundInset).total : sideBySide(spacing, frameInset).beyond;
    const stageSides = keptSides(insetPx);
    const tileSides = keptSides(insetPx / 2);
    const content = insideSides(box, stageSides);
    const tileContent = insideSides(box, tileSides);
    const stage = cappedStage(rule(content, data), ansicht);
    // With `tap` the whole surface opens the dialog, except in a stage that carries controls: that one
    // opens it from a button of its own.
    const surfaceTap = tap && (stage === 'mini' || !tap.controls?.includes(stage)) ? tap : undefined;
    // The widget's dialog, if there is one to open here; the tile and a stage under `surfaceTap` open it
    // by the whole surface.
    const hasDialog = tap?.opens(stage, stage === 'mini' ? tileContent : content) !== false;
    const bySurface = stage === 'mini' || surfaceTap !== undefined;
    const dialog: StageDialog | undefined = hasDialog
        ? { open, onOpen: openFrom, ...(bySurface ? { bySurface: true as const } : undefined) }
        : undefined;
    const tileButton =
        dialog && !tap ? (
            <TapSurface
                label={[name || typeName, statusText].filter(Boolean).join(', ')}
                dialog={dialog}
                buttonRef={tapSurface}
            />
        ) : null;

    return (
        <StageBox
            stage={stage}
            focusRef={tap && trigger ? stageBox : undefined}
        >
            {stage === 'mini' ? (
                <Tile
                    inset={tileSides}
                    ground={tileGround}
                    around={contentBox.cornerInset}
                >
                    {renderTile(tileContent, dialog)}
                    {tileButton}
                </Tile>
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
                        // Nothing a stage stacks lies above the button over the card.
                        ...(surfaceTap ? { isolation: 'isolate' } : undefined),
                    }}
                >
                    {renderStage(stage, content, dialog)}
                </Box>
            )}
            {dialog && surfaceTap && card ? (
                <TapSurface
                    label={surfaceTap.label}
                    description={surfaceTap.description}
                    dialog={dialog}
                    buttonRef={tapSurface}
                    card={card}
                />
            ) : null}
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
        </StageBox>
    );
}

/**
 * The content of a type by its size stage: in the widget, and again in the Mini-Dialog it opens.
 *
 * @param props - Component props, see {@link SizeStagesProps}.
 * @returns Nothing before the first measurement, else the type's content for its box.
 */
export default function SizeStages<Data>(props: SizeStagesProps<Data>): ReactElement | null {
    return useContext(InMiniDialogContext) ? <DialogStages {...props} /> : <WidgetStages {...props} />;
}
