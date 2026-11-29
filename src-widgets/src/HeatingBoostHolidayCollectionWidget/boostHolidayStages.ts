/**
 * The sizes of the Boost und Urlaub: its Voll design size, its start size, its size rule and the
 * sizes of its parts (ADR-0122).
 *
 * @module HeatingBoostHolidayCollectionWidget/boostHolidayStages
 * @remarks
 * The one place the type's sizes come from. For now the rule holds Voll for every box, the start
 * size is the design's (800 × 400) plus the standard Inhaltsabstand, and the parts draw at the
 * design (factor 1); the type's plan function replaces all three (its size-stage ticket: Maßstab,
 * Einfach, tile, side by side or stacked). Pure; no component.
 */
import { CONTENT_INSET } from '../lib/heating/contentInset';
import { HINT_LINE_DESIGN, type HintLineSizes } from '../lib/heating/HintLine';
import {
    kartenkopfSizes,
    pillSizes,
    STEPPER_KEY_MIN,
    type KartenkopfSizes,
    type PillSizes,
} from '../lib/heating/partSizes';
import type { MeasuredBox, SizeRule } from '../lib/heating/stageRule';

/** The Voll design size of the content; the dialog's size. */
export const BOOST_HOLIDAY_FULL_SIZE: MeasuredBox = { width: 800, height: 400 };

/**
 * The start size of a placed Boost und Urlaub: the Voll design size with the standard Inhaltsabstand on
 * both sides, at the standard spacing of 8 px. Its style and its KI-Leitfaden name it.
 */
export const BOOST_HOLIDAY_START_SIZE: MeasuredBox = {
    width: BOOST_HOLIDAY_FULL_SIZE.width + 2 * CONTENT_INSET.standard * 8,
    height: BOOST_HOLIDAY_FULL_SIZE.height + 2 * CONTENT_INSET.standard * 8,
};

/**
 * The type's size rule: Voll for every box until its plan chooses the stage.
 *
 * @returns Voll.
 */
export const boostHolidayStage: SizeRule<null> = () => 'voll';

/**
 * The Boost surface's design measures (the design canvas, artboard Modi: Boost card 300 px wide, ring
 * 136 px); `…Units` in the theme's spacing units, else px.
 */
const BOOST_DESIGN = {
    /** The surface: its width beside the Urlaub surface, its padding, its corner radius. */
    width: 300,
    padUnits: 2,
    radius: 16,
    /** Between the surface's rows (title, ring, pills, button). */
    gapUnits: 1.5,
    /** The title „Boost“ and the note „Dauer wie am Gerät eingestellt“. */
    title: 13.5,
    note: 12.5,
    /** The ring: its box, its stroke, the remaining time inside it. */
    ring: 136,
    ringStroke: 10,
    countdown: 28,
    /** The button „Boost starten“ / „Boost beenden“: height, font, radius. */
    button: 44,
    buttonFont: 14,
    buttonRadius: 14,
} as const;

/** The Boost surface's sizes. */
export type BoostSizes = { readonly [Key in keyof typeof BOOST_DESIGN]: number };

/**
 * The Urlaub surface's design measures (the design canvas, artboard Modi: the surface beside the Boost
 * card); `…Units` in the theme's spacing units, else px.
 */
const HOLIDAY_DESIGN = {
    /** The surface: its padding, its corner radius. */
    padUnits: 2,
    radius: 16,
    /** Between the surface's rows (title, status, fields, pills, temperature). */
    gapUnits: 1.5,
    /** The title „Urlaub“, the status line and the labels beside the values. */
    title: 13.5,
    status: 12.5,
    /**
     * The Stepper-Leiste: its height (a key's edge, floored at the 44 px hit area `STEPPER_KEY_MIN`),
     * its radius, the sign, the temperature.
     */
    stepper: 40,
    stepperRadius: 12,
    stepIcon: 20,
    value: 18,
} as const;

/** The Urlaub surface's sizes. */
export type HolidaySizes = { readonly [Key in keyof typeof HOLIDAY_DESIGN]: number };

/** The sizes of every part of Voll. */
export interface BoostHolidaySizes {
    readonly head: KartenkopfSizes;
    readonly hint: HintLineSizes;
    readonly pills: PillSizes;
    readonly boost: BoostSizes;
    readonly holiday: HolidaySizes;
    /** Between the regions (head, hint line, surfaces) and between the two surfaces, in spacing units. */
    readonly gapUnits: number;
}

/**
 * The sizes of Voll's parts: at the design until the type's plan sets its Maßstab.
 *
 * @returns The sizes.
 */
export function boostHolidaySizes(): BoostHolidaySizes {
    return {
        head: kartenkopfSizes(1),
        hint: HINT_LINE_DESIGN.line,
        pills: pillSizes(1),
        boost: BOOST_DESIGN,
        holiday: { ...HOLIDAY_DESIGN, stepper: Math.max(STEPPER_KEY_MIN, HOLIDAY_DESIGN.stepper) },
        gapUnits: 1.5,
    };
}
