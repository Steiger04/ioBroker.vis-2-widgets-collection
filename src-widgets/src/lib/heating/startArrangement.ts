/**
 * The Start-Anordnung of a heating type and the two sizes that follow from it (ADR-0122 Nachtrag
 * 2026-11-30, K2): the start size a placed widget is inserted with and the Mini-Dialog's size.
 *
 * @module lib/heating/startArrangement
 * @remarks
 * Each type names its Start-Anordnung beside its plan function, the one size source (ADR-0122
 * Nachtrag K7): the least box in which exactly that arrangement holds, read from the plan's own
 * arrangement at its least Maßstab and not rounded, and how the plan tells it in a box. Its content is
 * the type's standard content at its fullest: every line a bound device adds to that arrangement
 * shown (a Meldung, a running Urlaub, all Meldungen, the Zusatz's parts) and the longest default text
 * of all interface languages, so a placed widget keeps its Start-Anordnung whatever its device
 * reports. Its Kartenkopf stands unshortened (ADR-0123): the type name and summary of the standard
 * content in the longest language, at the Maßstab the widget draws ({@link showsVoll}). One rule
 * makes the rest for every type:
 * - **start size** — the least box plus the standard frame plus the largest Eckeneinzug, in whole
 *   spacing units (`startSizeAround`), wider by spacing units where the Start-Anordnung needs it
 *   without Theme-Ecken or in the Mini-Dialog (there the widget draws at a larger Maßstab);
 * - **Mini-Dialog size** — the start size less the standard Inhaltsabstand on both sides.
 *
 * No size stands as a constant beside the rule. Pure; no component.
 */
import { LARGEST_CORNER_INSET, ruleBoxOf, SPACING, STANDARD_INSET_SIDE, startSizeAround } from './standardFrame';

import type { MeasuredBox, SizeStage } from './stageRule';

/** How far a box widens at most to reach its promises, in px: beyond it the type's rule is broken. */
const MAX_WIDENING = 1024;

/** The Maßstäbe a plan chooses are rounded; within this they are the same. */
const SCALE_EPSILON = 1e-9;

/** A type's Start-Anordnung as its plan names it. */
export interface StartArrangementRule {
    /**
     * The least box in which exactly the Start-Anordnung holds with the type's fullest standard
     * content: the box the type's rule reads (inside frame and Inhaltsabstand), in px, not rounded.
     */
    readonly least: MeasuredBox;
    /** The type's stage in a box with its standard content (its size rule). */
    readonly stage: (box: MeasuredBox) => SizeStage;
    /**
     * Whether a box shows the Start-Anordnung with that content: the rule gives Voll, the plan draws
     * it and its Kartenkopf stands unshortened at the Maßstab the widget draws.
     */
    readonly shows: (box: MeasuredBox) => boolean;
}

/** A type's Start-Anordnung with the sizes that follow from it. */
export interface StartArrangement extends StartArrangementRule {
    /** The outer size a placed widget starts at (its `visDefaultStyle`, its KI-Leitfaden). */
    readonly size: MeasuredBox;
    /** The size of its Mini-Dialog's content area: the start size less the standard Inhaltsabstand. */
    readonly dialogSize: MeasuredBox;
}

/**
 * The Mini-Dialog's size for a start size: less the standard Inhaltsabstand on both sides.
 *
 * @param size - The start size.
 * @returns The Mini-Dialog's size in px.
 */
const dialogSizeOf = (size: MeasuredBox): MeasuredBox => ({
    width: size.width - 2 * STANDARD_INSET_SIDE,
    height: size.height - 2 * STANDARD_INSET_SIDE,
});

/**
 * The box a Mini-Dialog of a size measures with the standard Inhaltsabstand and no Theme-Ecken
 * (`MiniDialog`): its content area inside the Inhaltsabstand at the sides and below — the title line
 * lies above it. The size-stage module reads this box in the dialog without taking anything off.
 *
 * @param dialogSize - The Mini-Dialog's size.
 * @returns The measured box in px.
 */
export const miniDialogAreaOf = (dialogSize: MeasuredBox): MeasuredBox => ({
    width: dialogSize.width - 2 * STANDARD_INSET_SIDE,
    height: dialogSize.height - STANDARD_INSET_SIDE,
});

/**
 * A type's Start-Anordnung with its start size and its Mini-Dialog size.
 *
 * @param rule - The Start-Anordnung as the type's plan names it.
 * @returns The Start-Anordnung and its sizes.
 */
export function startArrangementOf(rule: StartArrangementRule): StartArrangement {
    // The plan's least box counts the Kartenkopf at its least Maßstab; where the widget draws larger
    // there, the box widens a px at a time until the Start-Anordnung shows.
    let least = rule.least;
    for (let px = 1; !rule.shows(least); px++) {
        if (px > MAX_WIDENING) {
            throw new Error('the Start-Anordnung shows in no box of its least height');
        }
        least = { ...rule.least, width: Math.floor(rule.least.width) + px };
    }
    let size = startSizeAround(least);
    // Without Theme-Ecken and in the Mini-Dialog the box is larger and the widget draws at a larger
    // Maßstab: the start size widens a spacing unit at a time until it shows there too.
    const holds = (outer: MeasuredBox): boolean =>
        [ruleBoxOf(outer), ruleBoxOf(outer, LARGEST_CORNER_INSET), miniDialogAreaOf(dialogSizeOf(outer))].every(
            rule.shows,
        );
    for (let px = 0; !holds(size); px += SPACING) {
        if (px > MAX_WIDENING) {
            throw new Error('the Start-Anordnung shows at no start size of its height');
        }
        size = { ...size, width: size.width + SPACING };
    }
    return { ...rule, least, size, dialogSize: dialogSizeOf(size) };
}

/**
 * Whether the Kartenkopf's lines stand unshortened where the widget draws (ADR-0123): the widget
 * draws at the Maßstab its plan chooses without them; they fit there where the plan, counting them,
 * reaches at least that Maßstab in the same box — a need grows with the Maßstab.
 *
 * @param counted - The Maßstab the plan chooses counting the unshortened lines.
 * @param drawn - The Maßstab the widget draws at.
 * @returns Whether they fit.
 */
const keepsLinesAt = (counted: number, drawn: number): boolean => counted >= drawn - SCALE_EPSILON;

/** A plan of Voll as far as the Start-Anordnung reads it: the Maßstab it draws at. */
interface ScaledPlan {
    readonly sizes: { readonly scale: number };
}

/** How a type tells Voll with a content in a box: its size rule and its plan of Voll. */
export interface VollReading<Content, Plan extends ScaledPlan> {
    /** The type's stage in a box with a content. */
    readonly stage: (box: MeasuredBox, content: Content) => SizeStage;
    /** The type's plan of Voll in a box with a content. */
    readonly plan: (box: MeasuredBox, content: Content) => Plan;
}

/**
 * Whether a box shows Voll with a content as the widget draws it, its Kartenkopf unshortened there:
 * the rule gives Voll counting the Kartenkopf, the plan draws the arrangement the Start-Anordnung
 * names both counting it and as the widget draws (its plan knows no Kartenkopf texts), and the lines
 * fit at the Maßstab the widget draws ({@link keepsLinesAt}). The part of a type's `shows` that every
 * type shares.
 *
 * @param box - The box the rule reads.
 * @param reading - The type's size rule and plan of Voll.
 * @param content - The content with its Kartenkopf counted, and as the widget draws it.
 * @param content.counted - The content with the unshortened Kartenkopf lines.
 * @param content.drawn - The same content without them.
 * @param arranged - Whether a plan draws the Start-Anordnung's arrangement; absent: Voll has one.
 * @returns Whether it shows.
 */
export function showsVoll<Content, Plan extends ScaledPlan>(
    box: MeasuredBox,
    reading: VollReading<Content, Plan>,
    content: { readonly counted: Content; readonly drawn: Content },
    arranged: (plan: Plan) => boolean = () => true,
): boolean {
    if (reading.stage(box, content.counted) !== 'voll') {
        return false;
    }
    const counted = reading.plan(box, content.counted);
    const drawn = reading.plan(box, content.drawn);
    return arranged(counted) && arranged(drawn) && keepsLinesAt(counted.sizes.scale, drawn.sizes.scale);
}

/**
 * The least box that holds each of several boxes: the larger width and the larger height — for a
 * Start-Anordnung whose fullest content has variants that do not show together.
 *
 * @param boxes - The boxes.
 * @returns The box in px.
 */
export const largestBox = (...boxes: readonly MeasuredBox[]): MeasuredBox => ({
    width: Math.max(...boxes.map(box => box.width)),
    height: Math.max(...boxes.map(box => box.height)),
});

/**
 * The start size as the widget's style: width and height in px.
 *
 * @param start - The type's Start-Anordnung.
 * @returns The style's width and height.
 */
export const startStyleOf = (start: StartArrangement): { width: string; height: string } => ({
    width: `${start.size.width}px`,
    height: `${start.size.height}px`,
});
