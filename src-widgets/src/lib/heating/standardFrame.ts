/**
 * The standard frame around a placed heating type: what the card takes off an outer widget size
 * before the type's content gets its box (ADR-0117, ADR-0122 Nachtrag 2026-11-27).
 *
 * @module lib/heating/standardFrame
 * @remarks
 * The frame in the standard configuration — as a palette insert leaves it, with no Rahmenvorgabe:
 * the card's inset (`Generic.wrapContent`, `calc(100% - 8px)`), the header and the footer line
 * (`CollectionBase`, one MUI `body2` line each, counted flat; empty by default, they keep their
 * line) and the base padding of 1 unit of 8 px on both sides. Inside it the size-stage module keeps
 * the standard Inhaltsabstand all round and hands the type's rule the rest. A start size is an
 * outer size: it must hold the content's need with all of this around it. Pure; no component.
 */
import { CONTENT_INSET } from './contentInset';

import type { MeasuredBox } from './stageRule';

/** The card's inset in px. */
const CARD_INSET = 8;

/** One `body2` line (0.875rem × 1.43) in px: the frame's header and footer line. */
const FRAME_LINE = 20;

/** The standard base padding on one side in px (1 unit of 8 px). */
const BASE_PADDING = 8;

/** The standard spacing unit in px. */
const SPACING = 8;

/** What the standard frame takes off an outer widget size, in px: 24 × 64. */
export const STANDARD_FRAME: MeasuredBox = {
    width: CARD_INSET + 2 * BASE_PADDING,
    height: CARD_INSET + 2 * FRAME_LINE + 2 * BASE_PADDING,
};

/** The standard Inhaltsabstand on both sides in px: 2 × 12. */
const STANDARD_INSET = 2 * CONTENT_INSET.standard * SPACING;

/**
 * The Content-Box the standard frame publishes for an outer widget size (the size-stage module's
 * input, the Inhaltsabstand still in it).
 *
 * @param outer - The outer widget size in px.
 * @returns The Content-Box in px.
 */
export const frameContentBoxOf = (outer: MeasuredBox): MeasuredBox => ({
    width: outer.width - STANDARD_FRAME.width,
    height: outer.height - STANDARD_FRAME.height,
});

/**
 * The box a type's rule reads for an outer widget size: the standard frame and the standard
 * Inhaltsabstand taken off.
 *
 * @param outer - The outer widget size in px.
 * @returns The box in px.
 */
export const ruleBoxOf = (outer: MeasuredBox): MeasuredBox => {
    const box = frameContentBoxOf(outer);
    return { width: box.width - STANDARD_INSET, height: box.height - STANDARD_INSET };
};

/**
 * The start size around a content's least box: the standard Inhaltsabstand and the standard frame
 * around it, rounded up to whole spacing units of 8 px — the outer size at which a placed widget
 * shows that content.
 *
 * @param least - The content's least box in px (the rule's input).
 * @returns The outer widget size in px.
 */
export const startSizeAround = (least: MeasuredBox): MeasuredBox => {
    const up = (px: number): number => Math.ceil(px / SPACING) * SPACING;
    return {
        width: up(least.width + STANDARD_INSET + STANDARD_FRAME.width),
        height: up(least.height + STANDARD_INSET + STANDARD_FRAME.height),
    };
};
