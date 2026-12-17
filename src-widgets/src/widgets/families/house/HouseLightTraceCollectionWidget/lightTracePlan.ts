/**
 * The plan of the widget „Lichtspur“: from its box to its size stage, the arrangement, the Maßstab and the sizes of
 * every part — the Kartenkopf, the time, the play button, the lanes with their names and the hours (ADR-0122 Nachtrag
 * „Maßstab und Anordnungswahl“).
 *
 * @module widgets/families/house/HouseLightTraceCollectionWidget/lightTracePlan
 * @remarks
 * Voll gives up the names beside the lanes first, then the symbol of the Kartenkopf. Einfach is the name with the time
 * over the lanes. The lanes take the height the others leave; the plan counts {@link COUNTED_LANES} of them, more get
 * narrower, and once each has its least height they scroll in Voll; Einfach shows whole ones only and names the others
 * ({@link wholeLanes}). Measures named `…Units` are in the theme's spacing units,
 * the others in px. Pure; no component.
 */
import { designSizes, layoutPlan, startOf } from '@/widgets/families/house/shared/sizePlan';
import { kartenkopfNeed, type KartenkopfLines } from '@/widgets/families/shared/Kartenkopf';
import { textWidth } from '@/widgets/families/shared/kartenkopfSizes';
import type { StartArrangement } from '@/widgets/families/shared/startArrangement';

/** The design measures of the parts around and below the Kartenkopf. */
export const LIGHT_TRACE_DESIGN = {
    /** Between Kartenkopf and lanes, between the names and the lanes, and between time and button. */
    gapUnits: 1.75,
    /** The time, in Voll and in Einfach. */
    time: 30,
    simpleTime: 22,
    /** The play button: its edge, its corners and its symbol. */
    button: 44,
    buttonRadius: 14,
    buttonIcon: 24,
    /** The names beside the lanes, and what stands in a lane. */
    name: 12.5,
    laneText: 12,
    laneRadius: 14,
    /** The hours below the lanes: their row and their font. */
    hours: 20,
    hour: 12,
    /** A message over the lanes and a note below them. */
    title: 20,
    text: 14.5,
    note: 12.5,
} as const;

/** The sizes of the parts around and below the Kartenkopf. */
export type LightTracePartSizes = { readonly [Key in keyof typeof LIGHT_TRACE_DESIGN]: number };

/** The lanes the plan counts: those of a house with nine rooms and its front door. */
const COUNTED_LANES = 10;

/** The least height of a lane: one with its name beside it or a text in it, and one that only shows. */
export const LEAST_LANE = { text: 15, plain: 10 } as const;

/** The height of a lane at the design, with its name beside it and without. */
const DESIGN_LANE = { text: 22, plain: 16 } as const;

/** The width the day keeps, in px: an hour is then at least as wide as the line that shows the moment, thrice. */
const LEAST_DAY = { voll: 300, einfach: 230 } as const;

/** The characters of a name beside the lanes the plan counts; a longer one ends with an ellipsis. */
const NAME_CHARS = 14;

/** The part of the box the names take at most. */
const NAMES_SHARE = 0.28;

/** The characters of the time: the longest way to write it, with the half of the day. */
const TIME_CHARS = 8;

/** How the parts of Voll stand. */
export interface LightTraceLayout {
    /** Whether the names stand beside the lanes. */
    readonly names: boolean;
    /** Whether the Kartenkopf has its symbol. */
    readonly symbol: boolean;
}

const SIZES = designSizes(LIGHT_TRACE_DESIGN, {
    texts: ['name', 'laneText', 'hour', 'text', 'note'],
    controls: ['button'],
});

/** The height the counted lanes keep at a Maßstab: from their least to their design, then growing with it. */
function lanesAt(kind: keyof typeof LEAST_LANE, scale: number): number {
    const least = LEAST_LANE[kind];
    const design = DESIGN_LANE[kind];
    const lane = scale < 1 ? least + ((design - least) * (scale - SIZES.least)) / (1 - SIZES.least) : design * scale;
    return COUNTED_LANES * lane;
}

/** The layout a placed widget starts with. */
const START_LAYOUT: LightTraceLayout = { names: true, symbol: true };

/** The layout of the narrowest box. */
const NARROWEST_LAYOUT: LightTraceLayout = { names: false, symbol: false };

/** The layouts of Voll in ranks: an earlier one gives up less. */
const LAYOUTS: readonly (readonly LightTraceLayout[])[] = [
    [START_LAYOUT],
    [{ names: false, symbol: true }],
    [NARROWEST_LAYOUT],
];

const PLAN = layoutPlan<LightTraceLayout, typeof LIGHT_TRACE_DESIGN>({
    sizes: SIZES,
    ranks: LAYOUTS,
    voll(layout, { scale, head, parts, headLines, measures }) {
        const gap = parts.gapUnits * measures.spacing;
        const kartenkopf = kartenkopfNeed(
            head,
            { form: 'zeile', symbol: layout.symbol, secondLine: true, chips: [], lines: headLines },
            measures,
        );
        const names = layout.names ? textWidth(NAME_CHARS, parts.name) + gap : 0;
        return {
            width: Math.max(
                kartenkopf.width + gap + textWidth(TIME_CHARS, parts.time) + gap + parts.button,
                names + LEAST_DAY.voll * Math.max(1, scale),
            ),
            height:
                Math.max(kartenkopf.height, parts.button, parts.time) +
                gap +
                lanesAt(layout.names ? 'text' : 'plain', scale) +
                parts.hours,
        };
    },
    // The name with the time over the lanes.
    einfach({ scale, head, parts, measures }) {
        const gap = parts.gapUnits * measures.spacing;
        const kartenkopf = kartenkopfNeed(head, { form: 'zeile', chips: [] }, measures);
        return {
            width: Math.max(
                kartenkopf.width + gap + textWidth(TIME_CHARS, parts.simpleTime),
                LEAST_DAY.einfach * Math.max(1, scale),
            ),
            height: Math.max(kartenkopf.height, parts.simpleTime) + gap + lanesAt('plain', scale) + parts.hours,
        };
    },
});

/** The stage of a box. */
export const lightTraceStage = PLAN.stage;

/** The plan of a drawn stage. */
export const lightTracePlan = PLAN.plan;

/** The height Voll needs in the Mini-Dialog. */
export const lightTraceDialogHeight = PLAN.dialogHeight;

/**
 * The width of the names beside the lanes: of the longest one, at most a part of the box.
 *
 * @param names - The names.
 * @param font - Their font in px.
 * @param width - The width of the box.
 * @returns The width in px.
 */
export const namesWidth = (names: readonly string[], font: number, width: number): number =>
    Math.round(Math.min(NAMES_SHARE * width, textWidth(Math.max(0, ...names.map(({ length }) => length)), font)));

/**
 * The lanes a box without scrolling holds whole: the front door always, then the rooms in their order.
 *
 * @param lanes - The lanes, the front door last.
 * @param leastOf - The least height of a lane in px.
 * @param room - The height for them in px.
 * @param line - What the line with the names of the others takes of it, in px.
 * @returns The lanes that are drawn and those that are left out.
 */
export function wholeLanes<Lane extends { readonly kind: string }>(
    lanes: readonly Lane[],
    leastOf: (lane: Lane) => number,
    room: number,
    line: number,
): { readonly drawn: readonly Lane[]; readonly left: readonly Lane[] } {
    const heightOf = (some: readonly Lane[]): number => some.reduce((sum, lane) => sum + leastOf(lane), 0);
    if (heightOf(lanes) <= room) {
        return { drawn: lanes, left: [] };
    }
    const door = lanes.filter(({ kind }) => kind === 'door');
    const rooms = lanes.filter(({ kind }) => kind !== 'door');
    const free = room - line - heightOf(door);
    const fit = rooms.filter((_lane, index) => heightOf(rooms.slice(0, index + 1)) <= free).length;
    const count = Math.max(fit, door.length ? 0 : 1);
    return { drawn: [...rooms.slice(0, count), ...door], left: rooms.slice(count) };
}

/**
 * The Start-Anordnung's Kartenkopf, unshortened: the type name in the longest interface language, and the line of
 * light in three rooms.
 */
export const LIGHT_TRACE_START_HEAD: KartenkopfLines = { name: 16, second: 32 };

/** The Start-Anordnung of the widget „Lichtspur“: the names beside the lanes. */
export const LIGHT_TRACE_START: StartArrangement = startOf({
    arrangement: PLAN.voll(START_LAYOUT, { headLines: LIGHT_TRACE_START_HEAD }),
    headLines: LIGHT_TRACE_START_HEAD,
    stage: lightTraceStage,
    plan: lightTracePlan,
    draws: ({ layout }) => layout?.names === true,
});
