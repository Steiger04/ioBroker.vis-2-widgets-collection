/**
 * The frame of the plans of the house widgets: from what a type says of its design to its stage, its plan, the height
 * of its Mini-Dialog and its Start-Anordnung (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“).
 *
 * @module widgets/families/house/shared/sizePlan
 * @remarks
 * A type names its design measures, the layouts of its Voll in ranks and what each stage needs at a Maßstab; the rules
 * that follow from them are the same for every type and stand here. {@link layoutPlan} is for a type whose Voll gives up
 * parts layout by layout. One that chooses otherwise, as a list by its rows, takes {@link designSizes} and
 * {@link startOf} and keeps its own choice. Pure; no component.
 */
import type { KartenkopfLines } from '@/widgets/families/shared/Kartenkopf';
import {
    KARTENKOPF_DAMPED_TEXTS,
    kartenkopfSizes,
    type KartenkopfSizes,
} from '@/widgets/families/shared/kartenkopfSizes';
import { headScale, leastScale, scaled } from '@/widgets/families/shared/scaleRule';
import { STANDARD_THEME_MEASURES, type ThemeMeasures } from '@/widgets/families/shared/SizeStages';
import {
    arrangementHolds,
    arrangementLeastBox,
    boxStage,
    chooseArrangement,
    type Arrangement,
} from '@/widgets/families/shared/stageChoice';
import { showsVoll, startArrangementOf, type StartArrangement } from '@/widgets/families/shared/startArrangement';
import type { DrawnStage, MeasuredBox, SizeStage } from '@/widgets/families/shared/stageRule';

/** What a plan reads beyond the box. */
export interface PlanInput {
    /** The Kartenkopf's lines that stand unshortened (the Start-Anordnung). */
    readonly headLines?: KartenkopfLines;
    /** The theme's measures; the standard where left out. */
    readonly measures?: ThemeMeasures;
}

/** The design measures of a type, in px or, where named `…Units`, in the theme's spacing units. */
type Design = Readonly<Record<string, number>>;

/** The sizes a widget draws at: the Maßstab and every measure at it. */
export interface DrawnSizes<Measures extends Design> {
    readonly scale: number;
    readonly head: KartenkopfSizes;
    readonly parts: { readonly [Key in keyof Measures]: number };
}

/** A design as a plan reads it. */
export interface DesignSizes<Measures extends Design> {
    /** The least Maßstab: every text keeps 11 px, every control its least edge, the Kartenkopf damped. */
    readonly least: number;
    /** The sizes at a Maßstab. */
    readonly at: (scale: number) => DrawnSizes<Measures>;
}

/**
 * A design with its least Maßstab and its sizes at any.
 *
 * @param design - The design measures of the parts below the Kartenkopf.
 * @param bounds - Which of them bound the Maßstab from below.
 * @param bounds.texts - The fonts.
 * @param bounds.controls - The edges of what is pressed, where it shrinks with the Maßstab.
 * @returns The design as a plan reads it.
 */
export function designSizes<Measures extends Design>(
    design: Measures,
    {
        texts,
        controls = [],
    }: { readonly texts: readonly (keyof Measures)[]; readonly controls?: readonly (keyof Measures)[] },
): DesignSizes<Measures> {
    const measuresOf = (keys: readonly (keyof Measures)[]): number[] => keys.map(key => design[key]);
    return {
        least: leastScale({
            controls: measuresOf(controls),
            texts: measuresOf(texts),
            damped: KARTENKOPF_DAMPED_TEXTS,
        }),
        at: scale => ({ scale, head: kartenkopfSizes(headScale(scale)), parts: scaled(design, scale) }),
    };
}

/** What a stage counts its need from: the sizes at a Maßstab and what the plan reads beyond the box. */
export interface NeedInput<Measures extends Design> extends DrawnSizes<Measures> {
    readonly headLines?: KartenkopfLines;
    readonly measures: ThemeMeasures;
}

/** What a type with layouts says of its design. */
export interface LayoutRule<Layout, Measures extends Design> {
    readonly sizes: DesignSizes<Measures>;
    /** The layouts of Voll in ranks: an earlier one gives up less, the last one is that of the narrowest box. */
    readonly ranks: readonly (readonly Layout[])[];
    /** What Voll needs in a layout. */
    readonly voll: (layout: Layout, input: NeedInput<Measures>) => MeasuredBox;
    /** What Einfach needs. */
    readonly einfach: (input: NeedInput<Measures>) => MeasuredBox;
}

/** An arrangement of Voll with the layout it stands in. */
export interface VollArrangement<Layout> extends Arrangement {
    readonly layout: Layout;
}

/** The plan of a drawn stage. */
export interface DrawnPlan<Layout, Measures extends Design> {
    readonly sizes: DrawnSizes<Measures>;
    /** How the parts of Voll stand; none in Einfach. */
    readonly layout?: Layout;
}

/** The rules of a type with layouts. */
export interface LayoutPlan<Layout, Measures extends Design> {
    /** The stage of a box: Voll while one of its layouts holds, else Einfach while it does, else the tile. */
    readonly stage: (box: MeasuredBox, input?: PlanInput) => SizeStage;
    /**
     * The plan of a stage: the layout and the largest Maßstab at which its design fits the box, never below the least.
     */
    readonly plan: (stage: DrawnStage, box: MeasuredBox, input?: PlanInput) => DrawnPlan<Layout, Measures>;
    /** The height Voll needs in the Mini-Dialog: that of the lowest layout the width of its area holds. */
    readonly dialogHeight: (area: MeasuredBox, input?: PlanInput) => number;
    /** Voll in a layout. */
    readonly voll: (layout: Layout, input?: PlanInput) => VollArrangement<Layout>;
}

/**
 * The rules of a type whose Voll gives up parts layout by layout.
 *
 * @param rule - What the type says of its design.
 * @param rule.sizes - Its sizes.
 * @param rule.ranks - The layouts of Voll.
 * @param rule.voll - What Voll needs.
 * @param rule.einfach - What Einfach needs.
 * @returns Stage, plan, height of the dialog and Voll in a layout.
 */
export function layoutPlan<Layout, Measures extends Design>({
    sizes,
    ranks,
    voll,
    einfach,
}: LayoutRule<Layout, Measures>): LayoutPlan<Layout, Measures> {
    const { least, at } = sizes;
    const arrangement = (
        need: (input: NeedInput<Measures>) => MeasuredBox,
        { headLines, measures = STANDARD_THEME_MEASURES }: PlanInput,
    ): Arrangement => ({ least, need: scale => need({ ...at(scale), headLines, measures }) });
    const vollIn = (layout: Layout, input: PlanInput = {}): VollArrangement<Layout> => ({
        layout,
        ...arrangement(needs => voll(layout, needs), input),
    });
    const vollRanks = (input: PlanInput): VollArrangement<Layout>[][] =>
        ranks.map(rank => rank.map(layout => vollIn(layout, input)));
    return {
        voll: vollIn,
        stage: (box, input = {}) =>
            boxStage({ voll: vollRanks(input).flat(), einfach: [arrangement(einfach, input)] }, box),
        plan(stage, box, input = {}) {
            if (stage === 'einfach') {
                const only = arrangement(einfach, input);
                return { sizes: at(chooseArrangement([[only]], box, only).scale) };
            }
            const inRanks = vollRanks(input);
            const [narrowest] = inRanks.flat().slice(-1);
            const chosen = chooseArrangement(inRanks, box, narrowest);
            return { sizes: at(chosen.scale), layout: chosen.arrangement.layout };
        },
        dialogHeight(area, input = {}) {
            const needs = vollRanks(input)
                .flat()
                .map(one => arrangementLeastBox(one));
            const held = needs.filter(({ width }) => width <= area.width);
            return Math.ceil(Math.min(...(held.length ? held : needs.slice(-1)).map(({ height }) => height)));
        },
    };
}

/** What a type says of its Start-Anordnung. */
export interface StartRule<Plan> {
    /** Voll as a placed widget shows it. */
    readonly arrangement: (input: PlanInput) => Arrangement;
    /** The lines of its Kartenkopf: the fullest standard content in the longest interface language. */
    readonly headLines: KartenkopfLines;
    /** How much higher than its least the picture of a placed widget is, in px. */
    readonly extraHeight?: number;
    readonly stage: (box: MeasuredBox, input?: PlanInput) => SizeStage;
    readonly plan: (stage: DrawnStage, box: MeasuredBox, input?: PlanInput) => Plan;
    /** Whether a plan of Voll draws that arrangement. */
    readonly draws: (plan: Plan) => boolean;
}

/**
 * The Start-Anordnung of a type (ADR-0122 Nachtrag 2026-11-30, K2).
 *
 * @param rule - What the type says of it.
 * @param rule.arrangement - Voll as a placed widget shows it.
 * @param rule.headLines - The lines of its Kartenkopf.
 * @param rule.extraHeight - How much higher the picture is than its least.
 * @param rule.stage - The stage of a box.
 * @param rule.plan - The plan of a stage.
 * @param rule.draws - Whether a plan draws it.
 * @returns The Start-Anordnung with its sizes.
 */
export function startOf<Plan extends { readonly sizes: { readonly scale: number } }>({
    arrangement,
    headLines,
    extraHeight = 0,
    stage,
    plan,
    draws,
}: StartRule<Plan>): StartArrangement {
    const counted = arrangement({ headLines });
    const start: Arrangement = {
        ...counted,
        need: (...at) => {
            const { width, height } = counted.need(...at);
            return { width, height: height + extraHeight };
        },
    };
    return startArrangementOf({
        least: arrangementLeastBox(start),
        stage,
        shows: box =>
            arrangementHolds(start, box) &&
            showsVoll(
                box,
                { stage, plan: (inBox, input: PlanInput) => plan('voll', inBox, input) },
                { counted: { headLines }, drawn: {} },
                draws,
            ),
    });
}
