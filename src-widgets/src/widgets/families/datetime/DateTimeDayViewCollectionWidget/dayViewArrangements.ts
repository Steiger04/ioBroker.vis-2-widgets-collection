/**
 * The arrangements of the Tagesblick: which part stands where, and the room they take (ADR-0122).
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/dayViewArrangements
 * @remarks
 * An arrangement is an entry of {@link ARRANGEMENTS}: columns from left to right, each with its parts from top to
 * bottom. Everything else follows from it: its least box, its Maßstab, the size of the time, where it writes
 * (`dayViewPlan`) and how it is drawn (`DayViewContent`). Pure.
 */
import { SCALE_BOUNDS, leastScale } from '@/widgets/families/shared/scaleRule';
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';
import { LIST, appointmentsNeed } from './appointmentsNeed';
import { asideFont, clockNeed, hasAside } from './clockNeed';
import { DATE_LINE, dateNeed } from './dateNeed';
import type { Content, DayViewInput, PartNeed, PartProps, PartRoom } from './dayViewPart';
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

/** An arrangement as it is written down here. */
interface ArrangementDesign {
    /**
     * The time of day at Maßstab 1, in px: its least size and the one it would have. It gives way before
     * anything else does, and it grows first.
     */
    readonly time: { readonly least: number; readonly design: number };
    /** How many times as large as in the others the time must be for the arrangement to win; 1 without it. */
    readonly handicap?: number;
    readonly columns: readonly (readonly PartName[])[];
    /** Whether each column is as wide as what stands in it; else they share the width evenly. */
    readonly fitted?: boolean;
    /** The parts that are broken into short lines. */
    readonly stacked?: readonly PartName[];
}

/** The arrangements; of two that show the same with a time as large the first wins. */
export const ARRANGEMENTS = {
    hoch: { time: { least: 64, design: 92 }, columns: [['clock', 'date', 'sun', 'list']] },
    breit: { time: { least: 64, design: 92 }, columns: [['clock', 'date', 'sun'], ['list']] },
    quer: {
        time: { least: 40, design: 48 },
        columns: [['clock'], ['date'], ['sun'], ['list']],
        fitted: true,
        stacked: ['date', 'sun'],
    },
    schmal: {
        time: { least: 128, design: 184 },
        handicap: 2,
        columns: [['clock', 'date', 'sun', 'list']],
        stacked: ['clock'],
    },
} as const satisfies Record<string, ArrangementDesign>;

/** The name of an arrangement. */
export type ArrangementName = keyof typeof ARRANGEMENTS;

const designOf = (name: ArrangementName): ArrangementDesign => ARRANGEMENTS[name];

/**
 * The gap above a part that stands below another, at Maßstab 1 in px. The line of the time is higher than its digits:
 * so the date stands close to it.
 */
const GAPS: Readonly<Record<PartName, number>> = { clock: 0, date: 2, sun: 10, list: 10 };

/** The gap between two columns at a Maßstab, in px; a line stands in its middle. */
export const columnGap = (scale: number): number => 36 * scale;

/** The width a fitted column that has use for it takes before anything gets larger, at Maßstab 1 in px. */
const GROWTH = 36;

/** How much larger than the date the time of day is at least. */
const TIME_OVER_DATE = 2.5;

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

/** A part in its column, with what it is drawn with. */
export interface PlacedPart extends PartProps {
    readonly name: PartName;
    readonly room: PartRoom;
    /** The gap above it in px. */
    readonly gap: number;
}

/** A column with what stands in it, from top to bottom. */
export type PlacedColumn = readonly PlacedPart[];

/**
 * The columns of an arrangement that have something in them, with the room each part takes. The moon has none of its
 * own: it changes no size.
 *
 * @param arranged - The arrangement with its content.
 * @param arranged.name - Its name.
 * @param arranged.shown - What it shows.
 * @param arranged.input - The settings and the widths of the texts.
 * @param scale - The Maßstab.
 * @param timeFont - The size of the time in px.
 * @param moon - Whether the date keeps room for the moon.
 * @returns The columns from left to right.
 */
export function columnsOf(
    { name, shown: content, input }: ArrangedContent,
    scale: number,
    timeFont: number,
    moon = false,
): PlacedColumn[] {
    const { columns, stacked = [] } = designOf(name);
    const shown = { ...content, moon };
    return columns
        .map(parts =>
            parts.flatMap((part, index): PlacedPart | [] => {
                const props = { scale, timeFont, shown, input, below: index > 0, stacked: stacked.includes(part) };
                const room = NEEDS[part](props);
                return room ? { ...props, name: part, room, gap: index > 0 ? GAPS[part] * scale : 0 } : [];
            }),
        )
        .filter(parts => parts.length);
}

/** The height of a column, in px. */
export const columnHeight = (column: PlacedColumn): number =>
    column.reduce((sum, { room, gap }) => sum + gap + room.height, 0);

/** Whether a column has use for more width. */
const isGrowing = (column: PlacedColumn): boolean => column.some(({ room }) => room.grows);

/** The width each column needs, in px. */
function neededWidths(name: ArrangementName, columns: readonly PlacedColumn[]): number[] {
    const widths = columns.map(column => Math.max(...column.map(({ room }) => room.width)));
    return designOf(name).fitted ? widths : widths.map(() => Math.max(...widths));
}

/** The width the columns and the gaps between them need, in px. */
const neededAcross = (name: ArrangementName, columns: readonly PlacedColumn[], scale: number): number =>
    neededWidths(name, columns).reduce((sum, width) => sum + width + columnGap(scale), -columnGap(scale));

/**
 * The widths of the columns in a box, in px: what is left goes to those that have use for it, else to the last.
 *
 * @param name - The arrangement.
 * @param columns - Its columns.
 * @param scale - The Maßstab.
 * @param width - The width of the box.
 * @returns The width of each column.
 */
export function columnWidths(
    name: ArrangementName,
    columns: readonly PlacedColumn[],
    scale: number,
    width: number,
): number[] {
    const growing = columns.filter(column => !designOf(name).fitted || isGrowing(column));
    const takers = growing.length ? growing : columns.slice(-1);
    const rest = width - neededAcross(name, columns, scale);
    return neededWidths(name, columns).map(
        (needed, index) => needed + (takers.includes(columns[index]) ? rest / takers.length : 0),
    );
}

/**
 * The largest size of the time of day beside everything else in a box, in px.
 *
 * @param arranged - The arrangement with its content.
 * @param scale - The Maßstab.
 * @param box - The box.
 * @returns The size; it fills the room the arrangement leaves it.
 */
export function fillingTime(arranged: ArrangedContent, scale: number, box: MeasuredBox): number {
    const { name } = arranged;
    const hasTime = ({ name: part }: PlacedPart): boolean => part === 'clock';
    const columns = columnsOf(arranged, scale, 0);
    const own = columns.findIndex(column => column.some(hasTime));
    const width = designOf(name).fitted
        ? box.width - neededAcross(name, columns, scale)
        : columnWidths(name, columns, scale, box.width)[own];
    // Its room grows evenly with its size.
    const { room } = columnsOf(arranged, scale, 1)[own].find(hasTime) as PlacedPart;
    return Math.max(0, Math.min(width / room.width, (box.height - columnHeight(columns[own])) / room.height));
}

/**
 * What arrangements that show the same are compared by: the size of the time.
 *
 * @param arranged - The arrangement with its content.
 * @param scale - The Maßstab.
 * @param box - The box.
 * @returns Its worth; the larger wins.
 */
export const worthOf = (arranged: ArrangedContent, scale: number, box: MeasuredBox): number =>
    fillingTime(arranged, scale, box) / (designOf(arranged.name).handicap ?? 1);

/**
 * The size the time of day needs at a Maßstab, in px: its least one at the least Maßstab, above it that of the design;
 * in a narrow box all the width there is. Seconds, AM and PM keep a size one can read.
 */
function neededTime(arranged: ArrangedContent, scale: number, box: MeasuredBox): number {
    const { shown, input } = arranged;
    const { time, fitted } = designOf(arranged.name);
    const least = shown.tile ? 0 : time.least;
    const size = scale > leastScaleOf(shown) ? time.design : least;
    // Beside the others it would leave them its own width.
    const across = fitted ? Infinity : fillingTime(arranged, scale, { width: box.width, height: Infinity });
    return Math.max(
        hasAside(shown, input) ? SCALE_BOUNDS.minText / asideFont(shown) : 0,
        shown.date ? TIME_OVER_DATE * DATE_LINE.date * scale : 0,
        Math.min(size * scale, across),
    );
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
    const isGrown = scale > leastScaleOf(arranged.shown);
    // The date keeps the room for the moon, even without one: so it goes before the date gets too small.
    const columns = columnsOf(arranged, scale, neededTime(arranged, scale, box), isGrown);
    const growing = designOf(arranged.name).fitted && isGrown ? columns.filter(isGrowing).length : 0;
    return {
        width: neededAcross(arranged.name, columns, scale) + growing * GROWTH * scale,
        height: Math.max(...columns.map(columnHeight)),
    };
}
