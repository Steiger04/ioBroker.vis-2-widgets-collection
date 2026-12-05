/**
 * The arrangements of the Tagesblick: which part stands where, and the room they take (ADR-0122).
 *
 * @module DateTimeDayViewCollectionWidget/dayViewArrangements
 * @remarks
 * An arrangement is an entry of {@link ARRANGEMENTS}: columns from left to right, each with its parts from top to
 * bottom. Everything else follows from it: its least box, its Maßstab, the size of the time, where it writes
 * (`dayViewPlan`) and how it is drawn (`DayViewContent`). Pure.
 */
import { leastScale } from '../lib/widgetFamily/scaleRule';
import type { MeasuredBox } from '../lib/widgetFamily/stageRule';
import { LIST, appointmentsNeed } from './appointmentsNeed';
import { clockNeed } from './clockNeed';
import { DATE_LINE, dateNeed } from './dateNeed';
import type { Content, DayViewInput, PartNeed, PartRoom } from './dayViewPart';
import { SUN_FONT, sunNeed } from './sunNeed';

/** The parts by name, with what each needs. */
const NEEDS = {
    clock: clockNeed,
    date: dateNeed,
    sun: sunNeed,
    list: appointmentsNeed,
} as const satisfies Record<string, PartNeed>;

/** The name of a part. */
export type PartName = keyof typeof NEEDS;

/** A column of an arrangement. */
interface ArrangementColumn {
    /** Its part of the width; the columns that stand share all of it. */
    readonly share: number;
    readonly parts: readonly PartName[];
}

/** An arrangement as it is written down here. */
interface ArrangementDesign {
    /** The least size of the time of day at Maßstab 1, in px. */
    readonly leastTime: number;
    readonly columns: readonly ArrangementColumn[];
}

/** The arrangements; of two that show the same with a time as large the first wins. */
export const ARRANGEMENTS = {
    hoch: { leastTime: 64, columns: [{ share: 1, parts: ['clock', 'date', 'sun', 'list'] }] },
    breit: {
        leastTime: 64,
        columns: [
            { share: 1, parts: ['clock', 'date', 'sun'] },
            { share: 1, parts: ['list'] },
        ],
    },
} as const satisfies Record<string, ArrangementDesign>;

/** The name of an arrangement. */
export type ArrangementName = keyof typeof ARRANGEMENTS;

/**
 * The gap above a part that stands below another, at Maßstab 1 in px. The line of the time is higher than its digits:
 * so the date stands close to it.
 */
const GAPS: Readonly<Record<PartName, number>> = { clock: 0, date: 2, sun: 10, list: 10 };

/** The gap between two columns at a Maßstab, in px; a line stands in its middle. */
export const columnGap = (scale: number): number => 36 * scale;

/**
 * The size the time of day would have at Maßstab 1, in px, and how much larger than the date it is at least.
 * The time gives way before anything else does, down to the least size of its arrangement, and it grows first.
 */
const TIME = { design: 92, overDate: 2.5 } as const;

/**
 * The least Maßstab of a content: no text of it is smaller than 11 px.
 *
 * @param shown - The content.
 * @returns The Maßstab.
 */
export const leastScaleOf = (shown: Content): number =>
    leastScale({
        controls: [],
        texts: [
            DATE_LINE.date,
            ...(shown.week ? [DATE_LINE.week] : []),
            ...(shown.sun ? [SUN_FONT] : []),
            ...(shown.lines ? [LIST.when] : []),
        ],
    });

/** What an arrangement is laid out from. */
export interface ArrangedContent {
    readonly name: ArrangementName;
    readonly shown: Content;
    readonly input: DayViewInput;
}

/** A part in its column. */
export interface PlacedPart {
    readonly name: PartName;
    readonly room: PartRoom;
    /** The gap above it in px. */
    readonly gap: number;
}

/** A column with what stands in it. */
export interface PlacedColumn {
    /** The sum of the shares of all columns over its own: so many times its width is the width of all of them. */
    readonly times: number;
    readonly parts: readonly PlacedPart[];
}

/**
 * The columns of an arrangement that have something in them, with the room each part takes.
 *
 * @param arranged - The arrangement with its content.
 * @param arranged.name - Its name.
 * @param arranged.shown - What it shows.
 * @param arranged.input - The settings and the widths of the texts.
 * @param scale - The Maßstab.
 * @param timeFont - The size of the time in px.
 * @returns The columns from left to right.
 */
export function columnsOf({ name, shown, input }: ArrangedContent, scale: number, timeFont: number): PlacedColumn[] {
    const design: readonly ArrangementColumn[] = ARRANGEMENTS[name].columns;
    const columns = design.flatMap(({ share, parts }) => {
        const placed = parts.flatMap((part, index): PlacedPart | [] => {
            const below = index > 0;
            const room = NEEDS[part]({ scale, timeFont, shown, input, below });
            return room ? { name: part, room, gap: below ? GAPS[part] * scale : 0 } : [];
        });
        return placed.length ? { share, parts: placed } : [];
    });
    const shares = columns.reduce((sum, { share }) => sum + share, 0);
    return columns.map(({ share, parts }) => ({ times: shares / share, parts }));
}

/** The width of a column in a box, in px. */
export const columnWidth = (
    { times }: PlacedColumn,
    columns: readonly PlacedColumn[],
    scale: number,
    width: number,
): number => (width - columnGap(scale) * (columns.length - 1)) / times;

/** The height of a column, in px. */
export const columnHeight = ({ parts }: PlacedColumn): number =>
    parts.reduce((sum, { room, gap }) => sum + gap + room.height, 0);

/**
 * The largest size of the time of day beside everything else in a box, in px.
 *
 * @param arranged - The arrangement with its content.
 * @param scale - The Maßstab.
 * @param box - The box.
 * @returns The size; it fills the room the arrangement leaves it.
 */
export function fillingTime(arranged: ArrangedContent, scale: number, box: MeasuredBox): number {
    const columns = columnsOf(arranged, scale, 0);
    const column = columns.find(({ parts }) => parts.some(({ name }) => name === 'clock')) as PlacedColumn;
    // Its room grows evenly with its size.
    const { width, height } = NEEDS.clock({ ...arranged, scale, timeFont: 1, below: false }) as PartRoom;
    return Math.max(
        0,
        Math.min(columnWidth(column, columns, scale, box.width) / width, (box.height - columnHeight(column)) / height),
    );
}

/**
 * The size the time of day needs at a Maßstab, in px: its least one at the least Maßstab, above it that of the design
 * or, in a narrow box, all the width there is.
 */
function neededTime(arranged: ArrangedContent, scale: number, box: MeasuredBox): number {
    const least = leastScaleOf(arranged.shown);
    if (scale <= least) {
        return ARRANGEMENTS[arranged.name].leastTime * scale;
    }
    const across = fillingTime(arranged, scale, { width: box.width, height: Infinity });
    return Math.max(TIME.overDate * DATE_LINE.date * scale, Math.min(TIME.design * scale, across));
}

/**
 * What an arrangement needs at a Maßstab.
 *
 * @param arranged - The arrangement with its content.
 * @param scale - The Maßstab.
 * @param box - The box.
 * @returns The room in px.
 */
export function arrangementNeed(arranged: ArrangedContent, scale: number, box: MeasuredBox): MeasuredBox {
    // Above its least size the date keeps the room for the moon, even without one: so the moon never changes a
    // size, and it goes before the date gets too small.
    const shown = { ...arranged.shown, moon: scale > leastScaleOf(arranged.shown) };
    const columns = columnsOf({ ...arranged, shown }, scale, neededTime(arranged, scale, box));
    return {
        width:
            Math.max(...columns.map(({ parts, times }) => times * Math.max(...parts.map(({ room }) => room.width)))) +
            columnGap(scale) * (columns.length - 1),
        height: Math.max(...columns.map(column => columnHeight(column))),
    };
}
