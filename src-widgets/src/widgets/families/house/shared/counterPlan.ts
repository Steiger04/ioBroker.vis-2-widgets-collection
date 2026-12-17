/**
 * The measures of a counter of a house widget (`Counter`), for the plans of the types that have some.
 *
 * @module widgets/families/house/shared/counterPlan
 * @remarks
 * Measures named `…Units` are in the theme's spacing units, the others in px. Pure.
 */
import { textWidth } from '@/widgets/families/shared/kartenkopfSizes';

/** The design measures. */
export const COUNTER_DESIGN = {
    /** A counter: height, corners, padding across, symbol, the gap behind it, its label and its value. */
    counter: 64,
    counterRadius: 18,
    counterPadUnits: 1.75,
    counterIcon: 22,
    counterGapUnits: 1.25,
    counterLabel: 12,
    counterValue: 14.5,
    /** A counter with its symbol above its texts: height, padding across and the gap below the symbol. */
    stackedCounter: 84,
    stackedPadUnits: 1.25,
    stackedGapUnits: 0.5,
} as const;

/** The measures as they are drawn. */
export type CounterSizes = { readonly [Key in keyof typeof COUNTER_DESIGN]: number };

/** How the counters of a widget stand. */
export interface CounterLayout {
    /** A counter: its symbol beside its texts, or above them. */
    readonly counters: 'row' | 'stacked';
    /** The words of the counters. */
    readonly words: 'long' | 'short';
}

/**
 * The width a counter keeps for its words.
 *
 * @param layout - How it stands.
 * @param layout.counters - Beside its symbol or below it.
 * @param layout.words - With which words.
 * @param parts - The sizes.
 * @param spacing - The theme's spacing unit.
 * @param chars - The characters of its value the plan counts, by its words.
 * @returns The width in px.
 */
export function counterWidth(
    { counters, words }: CounterLayout,
    parts: CounterSizes,
    spacing: number,
    chars: Readonly<Record<CounterLayout['words'], number>>,
): number {
    const value = textWidth(chars[words], parts.counterValue);
    return counters === 'stacked'
        ? 2 * parts.stackedPadUnits * spacing + value
        : 2 * parts.counterPadUnits * spacing + parts.counterIcon + parts.counterGapUnits * spacing + value;
}

/**
 * The width of some columns a gap apart.
 *
 * @param columns - How many there are.
 * @param column - The width of one.
 * @param gap - The gap.
 * @returns The width.
 */
export const columnsWidth = (columns: number, column: number, gap: number): number =>
    columns * column + (columns - 1) * gap;
