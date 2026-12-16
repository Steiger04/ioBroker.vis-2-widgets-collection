/**
 * The plan of the widget „Haus“: from its box to the Maßstab and the sizes of every part — the Kartenkopf, the
 * picture, the three counters (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“).
 *
 * @module widgets/families/house/HouseOverviewCollectionWidget/houseOverviewPlan
 * @remarks
 * One arrangement, Voll. The picture takes the height the others leave; the plan counts the least one it keeps.
 * Measures named `…Units` are in the theme's spacing units, the others in px. Pure; no component.
 */
import { kartenkopfNeed, type KartenkopfLines } from '@/widgets/families/shared/Kartenkopf';
import {
    KARTENKOPF_DAMPED_TEXTS,
    kartenkopfSizes,
    textWidth,
    type KartenkopfSizes,
} from '@/widgets/families/shared/kartenkopfSizes';
import { headScale, leastScale, scaled } from '@/widgets/families/shared/scaleRule';
import { STANDARD_THEME_MEASURES, type ThemeMeasures } from '@/widgets/families/shared/SizeStages';
import {
    arrangementHolds,
    arrangementLeastBox,
    chooseArrangement,
    type Arrangement,
} from '@/widgets/families/shared/stageChoice';
import { showsVoll, startArrangementOf, type StartArrangement } from '@/widgets/families/shared/startArrangement';
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';

/** The design measures of the parts below the Kartenkopf. */
export const HOUSE_OVERVIEW_DESIGN = {
    /** Between Kartenkopf, picture and counters, and between two counters. */
    gapUnits: 1.5,
    /** The picture's corners, the symbol that stands in for it, its message and the notes below. */
    pictureRadius: 22,
    pictureSymbol: 72,
    title: 20,
    text: 14.5,
    note: 12.5,
    /** A counter: height, corners, padding across, symbol, the gap behind it, its label and its value. */
    counter: 64,
    counterRadius: 18,
    counterPadUnits: 1.75,
    counterIcon: 22,
    counterGapUnits: 1.25,
    counterLabel: 12,
    counterValue: 14.5,
} as const;

/** The sizes of the parts below the Kartenkopf. */
export type HouseOverviewPartSizes = { readonly [Key in keyof typeof HOUSE_OVERVIEW_DESIGN]: number };

/** The sizes the widget draws at: the Maßstab and every measure at it. */
export interface HouseOverviewSizes {
    readonly scale: number;
    readonly head: KartenkopfSizes;
    readonly parts: HouseOverviewPartSizes;
}

/**
 * The height the picture keeps at the least, and the one the Maßstab is chosen by. At the least the names of the rooms
 * stand in 11 px with seven characters in the narrowest slot and ten in most (`shared/drawing/places`).
 */
const PICTURE_HEIGHT = { least: 300, design: 376 } as const;

/** The characters of a counter's value the plan counts: the longest of one counter, „aufgeschlossen“ and the like. */
const COUNTER_CHARS = 16;

/** What the plan reads beyond the box. */
export interface HouseOverviewContent {
    /** The Kartenkopf's lines that stand unshortened (the Start-Anordnung). */
    readonly headLines?: KartenkopfLines;
    /** The theme's measures; the standard where left out. */
    readonly measures?: ThemeMeasures;
}

/** The least Maßstab: every text keeps 11 px, the Kartenkopf damped. */
const LEAST = leastScale({
    controls: [],
    texts: [
        HOUSE_OVERVIEW_DESIGN.note,
        HOUSE_OVERVIEW_DESIGN.text,
        HOUSE_OVERVIEW_DESIGN.counterLabel,
        HOUSE_OVERVIEW_DESIGN.counterValue,
    ],
    damped: KARTENKOPF_DAMPED_TEXTS,
});

/** The sizes at a Maßstab. */
const sizesAt = (scale: number): HouseOverviewSizes => ({
    scale,
    head: kartenkopfSizes(headScale(scale)),
    parts: scaled(HOUSE_OVERVIEW_DESIGN, scale),
});

/** Voll with a picture of a height. */
const arrangementOf = (
    { headLines, measures = STANDARD_THEME_MEASURES }: HouseOverviewContent,
    picture: number,
): Arrangement => ({
    least: LEAST,
    need: scale => {
        const { head, parts } = sizesAt(scale);
        const { spacing } = measures;
        const gap = parts.gapUnits * spacing;
        const kartenkopf = kartenkopfNeed(
            head,
            { form: 'zeile', symbol: true, secondLine: true, chips: [null], lines: headLines },
            measures,
        );
        const counter =
            2 * parts.counterPadUnits * spacing +
            parts.counterIcon +
            parts.counterGapUnits * spacing +
            textWidth(COUNTER_CHARS, parts.counterValue);
        return {
            width: Math.max(kartenkopf.width, 3 * counter + 2 * gap),
            height: kartenkopf.height + gap + picture * scale + gap + parts.counter,
        };
    },
});

/** The plan of the widget. */
export interface HouseOverviewPlan {
    readonly sizes: HouseOverviewSizes;
}

/**
 * The widget's plan: the largest Maßstab at which its design fits the box, never below the least.
 *
 * @param box - The measured box inside the Inhaltsabstand.
 * @param content - What the plan reads beyond the box.
 * @returns The plan.
 */
export function houseOverviewPlan(box: MeasuredBox, content: HouseOverviewContent = {}): HouseOverviewPlan {
    const arrangement = arrangementOf(content, PICTURE_HEIGHT.design);
    return { sizes: sizesAt(chooseArrangement([[arrangement]], box, arrangement).scale) };
}

/**
 * The Start-Anordnung's Kartenkopf, unshortened: the type name and the line of two windows, the front door and three
 * lights, each in the longest interface language.
 */
export const HOUSE_OVERVIEW_START_HEAD: KartenkopfLines = { name: 10, second: 40 };

/** Voll with its least picture and the Kartenkopf unshortened. */
const START = arrangementOf({ headLines: HOUSE_OVERVIEW_START_HEAD }, PICTURE_HEIGHT.least);

/** The Start-Anordnung of the widget „Haus“ (ADR-0122 Nachtrag 2026-11-30, K2). */
export const HOUSE_OVERVIEW_START: StartArrangement = startArrangementOf({
    least: arrangementLeastBox(START),
    stage: () => 'voll',
    shows: box =>
        arrangementHolds(START, box) &&
        showsVoll(
            box,
            { stage: () => 'voll', plan: houseOverviewPlan },
            { counted: { headLines: HOUSE_OVERVIEW_START_HEAD }, drawn: {} },
        ),
});
