/**
 * How the Zeitpunkte lay out their rows in a box: the plan rule of the lists (`widgets/families/datetime/shared/listPlan`) with the rows
 * of the Zeitpunkte, and the Start-Anordnung.
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/pointsPlan
 * @remarks
 * A row shows its name and its value, the value at least 1.5 times as large as the name (ADR-0122 Nachtrag „the
 * lists at little room“). Every entry set up counts, hidden and empty ones too, so the size never follows the day.
 * The widest value counts as the browser measures it in the language; a fixed width holds until then and for the
 * start size. Pure.
 */
import { listLeftOut } from '@/widgets/families/datetime/shared/listLeftOut';
import {
    listLeastBox,
    listPlan,
    listStage,
    type ListForm,
    type PlannedList,
} from '@/widgets/families/datetime/shared/listPlan';
import { leastScale } from '@/widgets/families/shared/scaleRule';
import { startArrangementOf } from '@/widgets/families/shared/startArrangement';
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';

/** The sizes at Maßstab 1 in px, and the lines in em; the Unterzeile never below `sublineLeast` (Startwerte). */
export const POINT_FONTS = {
    name: 16,
    nameLine: 1.3,
    valueLine: 1.15,
    subline: 13,
    sublineLine: 1.3,
    sublineLeast: 11,
} as const;

/** The least size of a Symbol in px: as high as name and Unterzeile, never smaller (Startwert). */
export const SYMBOL_LEAST = 16;

/**
 * The Warnkapsel in em of the value, each never below its least px (Startwerte, ADR-0124 Nachtrag 2026-12-05):
 * padding across and down, the triangle and its gap to the value.
 */
export const CAPSULE = {
    padX: 0.4,
    padXLeast: 4,
    padY: 0.15,
    padYLeast: 2,
    sign: 0.7,
    signLeast: 9,
    gap: 0.4,
} as const;

/** What the rows hold beside name and value, by the settings: every row holds the room of each, so none jumps. */
export interface RowParts {
    /** An entry has a place for a Fortschritt: every row holds it under the value. */
    readonly progress?: boolean;
    /** The Unterzeile is on. */
    readonly subline?: boolean;
    /** An entry has a Symbol. */
    readonly symbol?: boolean;
    /** An entry has a Warnschwelle: every value holds the room of the Warnkapsel. */
    readonly capsule?: boolean;
}

/**
 * The size of the Unterzeile at a Maßstab.
 *
 * @param scale - The Maßstab.
 * @returns Its size in px.
 */
export const sublineFont = (scale: number): number => Math.max(POINT_FONTS.sublineLeast, POINT_FONTS.subline * scale);

/**
 * The size of a Symbol: as high as name and Unterzeile beside it, never below {@link SYMBOL_LEAST}.
 *
 * @param scale - The Maßstab.
 * @param subline - Whether the Unterzeile stands beside it (a lying row with the Unterzeile on).
 * @returns Its width and height in px.
 */
export const symbolSize = (scale: number, subline: boolean): number =>
    Math.max(
        SYMBOL_LEAST,
        POINT_FONTS.name * POINT_FONTS.nameLine * scale + (subline ? sublineFont(scale) * POINT_FONTS.sublineLine : 0),
    );

/** The measures of the Warnkapsel around a value of a size, in px. */
export interface CapsuleSizes {
    readonly padX: number;
    readonly padY: number;
    readonly sign: number;
    readonly gap: number;
}

/**
 * The measures of the Warnkapsel around a value: it grows with the value.
 *
 * @param font - The size of the value in px.
 * @returns Its measures.
 */
export const capsuleSizes = (font: number): CapsuleSizes => ({
    padX: Math.max(CAPSULE.padXLeast, CAPSULE.padX * font),
    padY: Math.max(CAPSULE.padYLeast, CAPSULE.padY * font),
    sign: Math.max(CAPSULE.signLeast, CAPSULE.sign * font),
    gap: CAPSULE.gap * font,
});

/**
 * What the Warnkapsel adds to a value of a size.
 *
 * @param font - The size of the value in px.
 * @returns Its width and height in px.
 */
export function capsuleRoom(font: number): MeasuredBox {
    const { padX, padY, sign, gap } = capsuleSizes(font);
    return { width: 2 * padX + sign + gap, height: 2 * padY };
}

/** The least width of a name in px: it ends with an ellipsis, never narrower. */
export const NAME_LEAST = 64;

/** The gap between name and value in a lying row, at Maßstab 1 in px. */
export const NAME_GAP = 12;

/**
 * The Fortschritt under the value at Maßstab 1 in px: its height, never below `least`, and its gap to the value
 * (Startwerte). Lying, it is as wide as the value's column; standing, as wide as the row.
 */
export const POINT_PROGRESS = { height: 4, least: 3, gap: 4 } as const;

/** The widths the plan counts with, in em of their size: the widest value and the widest Unterzeile. */
export interface PointWidths {
    /** The widest value by the settings of the entries. */
    readonly value: number;
    /** The widest Unterzeile: the longest date. */
    readonly subline: number;
    /** The wider line of the widest value on two lines; without one the tile keeps every value on one. */
    readonly broken?: number;
}

/**
 * The widths while nothing is measured, and for the start size: the widest texts of all eleven languages as Chrome
 * draws them in Inter, the widest of the fonts measured, rounded up to a quarter em (Startwerte): a value of `auto`
 * behind now (Polish 14.15 em) and the Unterzeile in another year with AM and PM (Portuguese 14.65 em); a value on two
 * lines a little over half.
 */
export const FIXED_POINT_WIDTHS = { value: 14.25, subline: 14.75, broken: 9 } as const satisfies PointWidths;

/** What a row shows of the parts that may give way: each only where it is switched on. */
export interface PointParts {
    readonly symbol: boolean;
    readonly subline: boolean;
    readonly progress: boolean;
}

/** What the plan reads of a Zeitpunkte widget. */
export interface PointsInput {
    /** The entries set up, hidden and empty ones too. */
    readonly count: number;
    /** Whether it keeps to its Kernzeilen (`ansicht: einfach`). */
    readonly coreOnly?: boolean;
    /** The widths of its texts; the fixed ones by default. */
    readonly widths?: PointWidths;
    /** What every row holds beside name and value, by the settings. */
    readonly parts?: RowParts;
}

/** The least Maßstab of a row: the name keeps 11 px; the Unterzeile never falls below it anyway. */
const LEAST = leastScale({ controls: [], texts: [POINT_FONTS.name] });

/**
 * The rungs of a row, the fullest first: every part switched on, then without the Symbol (it does not count, so still
 * Voll), without the Unterzeile (the end of Voll), without the Fortschritt — the Kernzeile of name and value, with the
 * Warnkapsel, which never goes.
 *
 * @param parts - What is switched on.
 * @returns The rungs.
 */
function ladderOf(parts: RowParts): PlannedList<PointParts>['ladder'] {
    const full: PointParts = { symbol: !!parts.symbol, subline: !!parts.subline, progress: !!parts.progress };
    const rungs: PointParts[] = [
        full,
        ...(full.symbol ? [{ ...full, symbol: false }] : []),
        ...(full.subline ? [{ symbol: false, subline: false, progress: full.progress }] : []),
        ...(full.progress ? [{ symbol: false, subline: false, progress: false }] : []),
    ];
    const [first, ...rest] = rungs.map(rung => ({
        parts: rung,
        least: LEAST,
        // The Symbol does not count: only the Unterzeile and the Fortschritt make „less than set up“.
        leavesOut: rung.subline !== full.subline || rung.progress !== full.progress,
    }));
    return [first, ...rest];
}

/**
 * What one row needs in a form.
 *
 * @param widths - The widths of the texts in em of their size.
 * @param capsule - Whether every value holds the room of the Warnkapsel.
 * @param lines - The lines of the value: two only on the tile.
 * @returns What a row with the parts of a rung needs at a Maßstab with the value at a size in px.
 */
const rowNeedOf =
    (widths: PointWidths, capsule: boolean, lines: 1 | 2 = 1) =>
    (
        form: ListForm,
        parts: PointParts,
        scale: number,
        valueFont: number,
        nameAside: number | null = 0,
    ): MeasuredBox => {
        const lying = form === 'liste';
        // Without a name (a small tile) neither its line nor its least width; with something beside it, that too.
        const nameLine = nameAside === null ? 0 : POINT_FONTS.name * POINT_FONTS.nameLine * scale;
        const nameWidth = nameAside === null ? 0 : NAME_LEAST * scale + nameAside;
        // The Unterzeile is counted with its longest date: it stands whole.
        const subFont = sublineFont(scale);
        const sub = parts.subline ? subFont * POINT_FONTS.sublineLine : 0;
        const subWidth = parts.subline ? widths.subline * subFont : 0;
        const icon = parts.symbol ? symbolSize(scale, lying && parts.subline) : 0;
        const beside = parts.symbol ? icon + NAME_GAP * scale : 0;
        const under = parts.progress
            ? POINT_PROGRESS.gap * scale + Math.max(POINT_PROGRESS.least, POINT_PROGRESS.height * scale)
            : 0;
        const room = capsule ? capsuleRoom(valueFont) : { width: 0, height: 0 };
        const value = {
            width: (lines === 2 ? (widths.broken ?? widths.value) : widths.value) * valueFont + room.width,
            height: lines * valueFont * POINT_FONTS.valueLine + room.height + under,
        };
        if (lying) {
            const text = {
                width: beside + Math.max(nameWidth, subWidth),
                height: Math.max(nameLine + sub, icon),
            };
            return { width: text.width + NAME_GAP * scale + value.width, height: Math.max(text.height, value.height) };
        }
        const head = { width: beside + nameWidth, height: Math.max(nameLine, icon) };
        return { width: Math.max(head.width, value.width, subWidth), height: head.height + value.height + sub };
    };

/**
 * The list of a Zeitpunkte widget for the plan rule.
 *
 * @param input - What the plan reads.
 * @param input.count - The entries set up.
 * @param input.coreOnly - Whether it keeps to its Kernzeilen.
 * @param input.widths - The widths of its texts.
 * @param input.parts - What every row holds beside name and value.
 * @returns The list: the rungs ({@link ladderOf}), the entries set up, the need of a row.
 */
export const pointsList = ({
    count,
    coreOnly = false,
    widths = FIXED_POINT_WIDTHS,
    parts = {},
}: PointsInput): PlannedList<PointParts> => ({
    ladder: ladderOf(parts),
    count,
    nameFont: POINT_FONTS.name,
    rowNeed: rowNeedOf(widths, !!parts.capsule),
    wrapped: widths.broken === undefined ? undefined : rowNeedOf(widths, !!parts.capsule, 2),
    coreOnly,
});

/**
 * What the Zeitpunkte leave out, for the reasons and the Mini-Dialog of the family (`widgets/families/datetime/shared/leftOutReasons`):
 * the Unterzeile and the Fortschritt count; the Symbol does not.
 */
export const POINTS_LEFT_OUT = listLeftOut<PointParts>(['subline', 'progress']);

/**
 * The standard content of the Start-Anordnung: five entries, one a Restdauer with Gesamtdauer and Warnschwelle, all
 * with Symbol and Unterzeile.
 */
const STANDARD = pointsList({
    count: 5,
    parts: { symbol: true, subline: true, progress: true, capsule: true },
});

/**
 * Whether a box shows the Start-Anordnung: Voll with every part, a Liste of one column with all five entries.
 *
 * @param box - The measured box.
 * @returns Whether it does.
 */
function showsStart(box: MeasuredBox): boolean {
    if (listStage(box, STANDARD) !== 'voll') {
        return false;
    }
    const { form, columns, places, parts } = listPlan('voll', box, STANDARD);
    return form === 'liste' && columns === 1 && places === STANDARD.count && parts.symbol;
}

/** The Start-Anordnung — a Liste of one column with five entries in Voll, every part shown — with the start size. */
export const POINTS_START = startArrangementOf({
    least: listLeastBox(STANDARD),
    stage: box => listStage(box, STANDARD),
    shows: showsStart,
});
