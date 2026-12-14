/**
 * The plan rule of the lists (ADR-0122 Nachtrag „the lists at little room“): how the Zeitpunkte and the Weltzeit lay
 * out their rows in a box. One rule for both; it draws nothing and knows no row.
 *
 * @module widgets/families/datetime/shared/listPlan
 * @remarks
 * A list has two forms — the **Liste** of lying rows and the **Raster** of standing rows — in 1 up to as many columns
 * as it shows places, filled row by row. All fields share the box evenly, all values have one size, and the value
 * fills what its row leaves it, with no upper end (Nachtrag 2026-12-04, Nr. 1 and 2).
 *
 * The choice goes by content first, then by the largest value; on a tie the Liste goes before the Raster, then fewer
 * columns before more (Nr. 4). The content comes from the type's ladder of row parts, the fullest first; its last rung
 * are the Kernzeilen, and only there places go, from the end, down to one. A rung that leaves out something counted,
 * and fewer places than set up, make Einfach; what fits nowhere is Mini. Whether that shows less than is set up (the
 * Mini-Dialog) is the family's (`widgets/families/datetime/shared/leftOutReasons`); the plan asks it itself only for the open symbol of the
 * tile, before its name is placed.
 *
 * The type hands in its ladder, the number of rows set up and the need of a row per form at a Maßstab and a value's
 * size; how a row looks and what it says stay with the type. Built on the shared stage choice
 * (`widgets/families/shared/stageChoice`), which knows no family. Pure.
 */
import { fittingScale } from '@/widgets/families/shared/scaleRule';
import { boxHolds, type DrawnStage, type MeasuredBox, type SizeStage } from '@/widgets/families/shared/stageRule';
import {
    arrangementHolds,
    arrangementLeastBox,
    boxStage,
    chooseArrangement,
    type Arrangement,
} from '@/widgets/families/shared/stageChoice';

/** The two forms of a list: lying rows (name beside value) and standing rows (name above value). */
export const LIST_FORMS = ['liste', 'raster'] as const;

/** A form of a list. */
export type ListForm = (typeof LIST_FORMS)[number];

/** A rung of a type's ladder: the parts its rows show there. */
export interface ListRung<Parts> {
    /** What a row shows on this rung, as the type names it. */
    readonly parts: Parts;
    /** The least Maßstab of these parts (`leastScale`): no text below 11 px. */
    readonly least: number;
    /** Whether a part that counts is left out here (the Mini-Dialog's count list); an icon does not count. */
    readonly leavesOut: boolean;
}

/** What a type hands the rule. */
export interface PlannedList<Parts> {
    /**
     * Its rungs, the fullest first (it leaves out nothing that counts): each leaves out one more part of the rows. The
     * last are the Kernzeilen.
     */
    readonly ladder: readonly [ListRung<Parts>, ...ListRung<Parts>[]];
    /** The rows set up, hidden and empty ones too: the size never follows the day. */
    readonly count: number;
    /** The size of a row's name at Maßstab 1, in px; the value is at least `VALUE_OVER_NAME.least` times as large. */
    readonly nameFont: number;
    /**
     * What one row needs in a form, in px: the parts of a rung at a Maßstab with the value at a size in px. It must
     * grow with both. `nameAside`: the room in px something takes beside the name (the open symbol on the tile), 0 by
     * default; `null`: the row has no name (a tile too small for 11 px of it).
     */
    readonly rowNeed: (
        form: ListForm,
        parts: Parts,
        scale: number,
        valueFont: number,
        nameAside?: number | null,
    ) => MeasuredBox;
    /** The same need with the value on two lines, where the type can draw it so: only the tile breaks a value. */
    readonly wrapped?: PlannedList<Parts>['rowNeed'];
    /** Kernzeilen alone (`ansicht: einfach`): Einfach shows them for every place set up, however large the box. */
    readonly coreOnly?: boolean;
}

/**
 * How much larger than the name the value is: at least (a start value), and what an arrangement keeps for it once it
 * draws above its least Maßstab — so the names grow slower than the room, and the value takes the rest.
 */
export const VALUE_OVER_NAME = { least: 1.5, grown: 2 } as const;

/** How much larger a value on two lines must be on the tile to stand so (Startwert): a small gain keeps one line. */
export const WRAP_GAIN = 1.4;

/** The gap between two fields, across and down, at Maßstab 1 in px; a hairline stands in its middle. */
export const LIST_GAP = 16;

/** The open symbol beside the name on the tile, in em of the name: its size and its gap to the name (Startwerte). */
export const TILE_OPEN = { size: 1, gap: 0.3 } as const;

/** How a list is drawn in a box. */
export interface ListPlan<Parts> {
    readonly form: ListForm;
    /** The columns; the places fill them row by row. */
    readonly columns: number;
    /** The rows of fields. */
    readonly rows: number;
    /** The places shown: the first of the effective order. An empty list keeps one, for its Ruhetext. */
    readonly places: number;
    /** What every row shows. */
    readonly parts: Parts;
    /** The Maßstab of everything but the value. */
    readonly scale: number;
    /** The size of every value in px. */
    readonly valueFont: number;
    /** The size of one field in px. */
    readonly field: MeasuredBox;
    /** The gap between two fields in px, across and down. */
    readonly gap: number;
    /** Whether the rows show their names: everywhere but on a tile too small for 11 px of a name. */
    readonly named: boolean;
    /** Whether the open symbol stands beside the name: only on the tile, while it opens the rest. */
    readonly open: boolean;
    /** Whether the value stands on two lines: only on the tile, where it is clearly larger so. */
    readonly wrapped: boolean;
}

/** An arrangement of a content as the shared choice takes it. */
interface Candidate<Parts> extends Arrangement {
    readonly form: ListForm;
    readonly columns: number;
    readonly places: number;
    readonly rung: ListRung<Parts>;
}

/** A content: a rung with a number of places. */
interface Content<Parts> {
    readonly rung: ListRung<Parts>;
    readonly places: number;
}

const gapAt = (scale: number): number => LIST_GAP * scale;

/** The rows of fields that some places fill in some columns. */
const rowsOf = ({ places, columns }: Pick<Candidate<unknown>, 'places' | 'columns'>): number =>
    Math.ceil(places / columns);

/** The field each place gets in a box. */
function fieldOf(candidate: Candidate<unknown>, scale: number, box: MeasuredBox): MeasuredBox {
    const rows = rowsOf(candidate);
    const gap = gapAt(scale);
    return {
        width: (box.width - (candidate.columns - 1) * gap) / candidate.columns,
        height: (box.height - (rows - 1) * gap) / rows,
    };
}

/** The value an arrangement keeps at a Maßstab, in px. */
const keptValue = <Parts>(list: PlannedList<Parts>, least: number, scale: number): number =>
    (scale > least ? VALUE_OVER_NAME.grown : VALUE_OVER_NAME.least) * list.nameFont * scale;

/** A content in a form and a number of columns: its fields need the row's need each, with the gaps between them. */
function candidate<Parts>(
    list: PlannedList<Parts>,
    content: Content<Parts>,
    form: ListForm,
    columns: number,
): Candidate<Parts> {
    const { rung, places } = content;
    const rows = rowsOf({ places, columns });
    return {
        form,
        columns,
        places,
        rung,
        least: rung.least,
        need: scale => {
            const row = list.rowNeed(form, rung.parts, scale, keptValue(list, rung.least, scale));
            const gap = gapAt(scale);
            return { width: columns * row.width + (columns - 1) * gap, height: rows * row.height + (rows - 1) * gap };
        },
    };
}

/** The arrangements of a content, in the order a tie goes: the Liste first, fewer columns first. */
const arrangementsOf = <Parts>(list: PlannedList<Parts>, content: Content<Parts>): Candidate<Parts>[] =>
    LIST_FORMS.flatMap(form =>
        Array.from({ length: content.places }, (_column, index) => candidate(list, content, form, index + 1)),
    );

/** Whether a content leaves out something counted. */
const isLess = <Parts>(list: PlannedList<Parts>, { rung, places }: Content<Parts>): boolean =>
    rung.leavesOut || places < list.count;

/** The places a list keeps: one for each row set up; an empty list keeps one for its Ruhetext. */
const placesOf = <Parts>({ count }: PlannedList<Parts>): number => Math.max(1, count);

/** The last rung of a ladder: the Kernzeilen. */
const coreOf = <Parts>({ ladder }: PlannedList<Parts>): ListRung<Parts> => ladder[ladder.length - 1];

/**
 * The contents, the fullest first: every rung with all places, then the Kernzeilen with fewer, down to one. Kernzeilen
 * alone leave out the rungs before.
 */
function contentsOf<Parts>(list: PlannedList<Parts>): Content<Parts>[] {
    const { ladder, coreOnly } = list;
    const core = coreOf(list);
    const places = placesOf(list);
    return [
        ...(coreOnly ? [core] : ladder).map(rung => ({ rung, places })),
        ...Array.from({ length: places - 1 }, (_place, gone) => ({ rung: core, places: places - 1 - gone })),
    ];
}

/** The size of the value in a field: as large as the row leaves it, at least {@link VALUE_OVER_NAME.least}. */
function fillingValue<Parts>(
    list: PlannedList<Parts>,
    chosen: Candidate<Parts>,
    scale: number,
    box: MeasuredBox,
    nameAside = 0,
): number {
    const field = fieldOf(chosen, scale, box);
    const least = VALUE_OVER_NAME.least * list.nameFont * scale;
    const fits = boxHolds(field);
    const factor = fittingScale(
        k => fits(list.rowNeed(chosen.form, chosen.rung.parts, scale, k * least, nameAside)),
        Infinity,
    );
    return Math.max(1, factor) * least;
}

/**
 * The arrangements of the contents a stage may show, in ranks: the fullest content first. Voll leaves out nothing that
 * counts; Einfach is the rest, or all of the Kernzeilen where they are shown alone.
 */
const ranksOf = <Parts>(list: PlannedList<Parts>, stage: DrawnStage): Candidate<Parts>[][] =>
    contentsOf(list)
        .filter(content => (stage === 'einfach' && list.coreOnly) || isLess(list, content) === (stage === 'einfach'))
        .map(content => arrangementsOf(list, content));

/**
 * The size stage of a box: Voll while it holds everything that counts, all places; Einfach while it holds one
 * Kernzeile; else Mini.
 *
 * @param box - The measured box.
 * @param list - What the type hands in.
 * @returns The stage.
 */
export const listStage = <Parts>(box: MeasuredBox, list: PlannedList<Parts>): SizeStage =>
    boxStage({ voll: ranksOf(list, 'voll').flat(), einfach: ranksOf(list, 'einfach').flat() }, box);

/** Every place with everything that counts, in one column of either form: what the Mini-Dialog may show. */
const dialogRanksOf = <Parts>(list: PlannedList<Parts>): Candidate<Parts>[][] =>
    list.ladder
        .filter(rung => !rung.leavesOut)
        .map(rung => LIST_FORMS.map(form => candidate(list, { rung, places: placesOf(list) }, form, 1)));

/** Everything in a Liste of one column: the Start-Anordnung, and the Mini-Dialog where nothing else fits. */
const wholeOf = <Parts>(list: PlannedList<Parts>): Candidate<Parts> =>
    candidate(list, { rung: list.ladder[0], places: placesOf(list) }, 'liste', 1);

/**
 * The height everything needs in the Mini-Dialog: in one column, a Liste where the width holds it, else a Raster.
 *
 * @param area - The area of the dialog.
 * @param area.width - Its width.
 * @param list - What the type hands in.
 * @returns The height in px.
 */
export function listDialogHeight<Parts>({ width }: MeasuredBox, list: PlannedList<Parts>): number {
    const area = { width, height: Infinity };
    const held = dialogRanksOf(list)
        .flat()
        .find(arranged => arrangementHolds(arranged, area));
    const shown = held ?? wholeOf(list);
    return shown.need(shown.least, area).height;
}

/**
 * The least box everything holds in, in a Liste of one column: the Start-Anordnung of both lists.
 *
 * @param list - What the type hands in, with its standard content.
 * @returns The box in px, not rounded.
 */
export const listLeastBox = <Parts>(list: PlannedList<Parts>): MeasuredBox => arrangementLeastBox(wholeOf(list));

/**
 * The tile with the value as the list draws it, on one line or on two: the first place as a standing Kernzeile, its
 * name above its value. The name gives way down to 11 px, then it goes; the value never does, however small. The open symbol stands
 * beside the name while the tile opens the rest, where it takes nothing from the name; it goes with the name.
 *
 * @param box - The tile's box.
 * @param list - What the type hands in.
 * @returns The plan of the tile.
 */
function tileOf<Parts>(box: MeasuredBox, list: PlannedList<Parts>): ListPlan<Parts> {
    const fits = boxHolds(box);
    const rung = coreOf(list);
    const content = { rung, places: 1 };
    // Places or parts it leaves out whatever its name does: then it opens the rest, and the symbol says so. Never
    // without a row set up: there is nothing to open.
    const opensAnyway = list.count > 0 && isLess(list, content);
    /** The standing row with its name and something beside it, at the tile's least Maßstab and above. */
    const named = (aside: number): Candidate<Parts> => ({
        form: 'raster',
        columns: 1,
        places: 1,
        rung,
        least: rung.least,
        need: scale =>
            list.rowNeed(
                'raster',
                rung.parts,
                scale,
                keptValue(list, rung.least, scale),
                aside * list.nameFont * scale,
            ),
    });
    const openAside = TILE_OPEN.size + TILE_OPEN.gap;
    const tried = (opensAnyway ? [openAside, 0] : [0]).map(aside => ({ aside, tile: named(aside) }));
    const held = tried.find(({ tile }) => arrangementHolds(tile, box));
    const of = (
        tile: Candidate<Parts>,
        scale: number,
        valueFont: number,
        withName: boolean,
        open: boolean,
    ): ListPlan<Parts> => ({
        form: tile.form,
        columns: 1,
        rows: 1,
        places: 1,
        parts: rung.parts,
        scale,
        valueFont,
        field: fieldOf(tile, scale, box),
        gap: gapAt(scale),
        named: withName,
        open,
        wrapped: false,
    });
    if (held) {
        const { aside, tile } = held;
        const scale = Math.max(
            tile.least,
            fittingScale(at => fits(tile.need(at, box)), Infinity),
        );
        return of(tile, scale, fillingValue(list, tile, scale, box, aside * list.nameFont * scale), true, aside > 0);
    }
    // Without its name the value fills the tile, below 11 px too.
    const bare = named(0);
    const value = fittingScale(font => fits(list.rowNeed('raster', rung.parts, rung.least, font, null)), Infinity);
    return of(bare, rung.least, Math.max(1, value), false, false);
}

/**
 * The tile (ADR-0122 Nachtrag „the lists at little room“, and 2026-12-13): the value on one line, or on two where the
 * name holds only then or the value is clearly larger ({@link WRAP_GAIN}) — a long value on one line of a small tile
 * could not be read.
 *
 * @param box - The tile's box.
 * @param list - What the type hands in.
 * @returns The plan of the tile.
 */
function tilePlan<Parts>(box: MeasuredBox, list: PlannedList<Parts>): ListPlan<Parts> {
    const one = tileOf(box, list);
    if (!list.wrapped) {
        return one;
    }
    const two = tileOf(box, { ...list, rowNeed: list.wrapped });
    const breaks = one.named === two.named ? two.valueFont >= WRAP_GAIN * one.valueFont : two.named;
    return breaks ? { ...two, wrapped: true } : one;
}

/**
 * How a list is drawn in a box.
 *
 * @param stage - The stage it is drawn in; `mini`: the tile; `dialog`: everything, in one column, in the Mini-Dialog.
 * @param box - The measured box.
 * @param list - What the type hands in.
 * @returns The plan; in a box too small for the stage one Kernzeile in a Liste, in the dialog everything.
 */
export function listPlan<Parts>(
    stage: SizeStage | 'dialog',
    box: MeasuredBox,
    list: PlannedList<Parts>,
): ListPlan<Parts> {
    if (stage === 'mini') {
        return tilePlan(box, list);
    }
    const inDialog = stage === 'dialog';
    const { arrangement, scale } = chooseArrangement(
        inDialog ? dialogRanksOf(list) : ranksOf(list, stage),
        box,
        inDialog ? wholeOf(list) : candidate(list, { rung: coreOf(list), places: 1 }, 'liste', 1),
        {
            maxScale: Infinity,
            compareBy: choice => fillingValue(list, choice.arrangement, choice.scale, box),
        },
    );
    return {
        form: arrangement.form,
        columns: arrangement.columns,
        rows: rowsOf(arrangement),
        places: arrangement.places,
        parts: arrangement.rung.parts,
        scale,
        valueFont: fillingValue(list, arrangement, scale, box),
        field: fieldOf(arrangement, scale, box),
        gap: gapAt(scale),
        named: true,
        open: false,
        wrapped: false,
    };
}
