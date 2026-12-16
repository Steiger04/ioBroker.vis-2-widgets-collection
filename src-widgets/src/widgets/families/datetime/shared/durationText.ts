/**
 * A duration in words: at most two units, each written by `Intl.NumberFormat` (`unit`, `short`; `long` for what is read
 * aloud), or after a framing word from the catalog's forms (`framed`, {@link framedUnitText}).
 *
 * @module widgets/families/datetime/shared/durationText
 * @remarks
 * The Abstand of the Zeitpunkte and the Zeitunterschied of the Weltzeit write their amounts here; their framing
 * words, the word of a day and „999+“ stay with the type. Pure, but for the catalog's forms of `framed`.
 */
import { HOUR, MINUTE, SECOND } from '@/widgets/families/shared/durations';
import { framedUnitText } from './framedUnits';

/** How a duration is written. */
export interface DurationFormat {
    readonly lang: string;
    /** The smallest unit it may show. */
    readonly smallest: 'minute' | 'second';
    /** Which way what lies below the last unit shown goes; a negative duration is rounded by its amount. */
    readonly rounding: 'up' | 'down';
    /** Whether a sign stands before it: `+`, or `−` (U+2212, as typesetting writes it); without one the amount alone. */
    readonly signed?: boolean;
    /** Whether the units are written out (`long`), as a screen reader reads them; abbreviated (`short`) by default. */
    readonly long?: boolean;
    /**
     * Whether it stands after a framing word („vor“, „seit“, „später“) and is read aloud in the case that word asks
     * for: hours and minutes from the catalog's forms ({@link framedUnitText}), each as one part; seconds, which a
     * screen reader never gets, written out by `Intl`. Implies `long`.
     */
    readonly framed?: boolean;
}

/** The units, the largest first. */
const UNITS = [
    { unit: 'hour', ms: HOUR },
    { unit: 'minute', ms: MINUTE },
    { unit: 'second', ms: SECOND },
] as const;

/**
 * The amounts of a duration in its units.
 *
 * @param ms - The amount of the duration, ≥ 0, in ms.
 * @param format - How it is written.
 * @returns One or two units with their amounts, the larger first; none if it rounds to nothing.
 */
function amountsOf(ms: number, format: DurationFormat): [(typeof UNITS)[number], number][] {
    const least = UNITS.findIndex(({ unit }) => unit === format.smallest);
    /** The largest unit an amount reaches; the smallest if it reaches none. */
    const largestIn = (amount: number): number => {
        const reached = UNITS.findIndex(unit => amount >= unit.ms);
        return reached < 0 ? least : Math.min(reached, least);
    };
    // Rounded at the second unit shown: rounding up may carry into a larger one, which then has nothing below it.
    const step = UNITS[Math.min(largestIn(ms) + 1, least)].ms;
    const rounded = (format.rounding === 'up' ? Math.ceil : Math.floor)(ms / step) * step;
    if (rounded === 0) {
        return [];
    }
    const largest = largestIn(rounded);
    const first = UNITS[largest];
    const second = largest < least ? UNITS[largest + 1] : undefined;
    const rest = (rounded % first.ms) / (second?.ms ?? 1);
    return second && rest > 0
        ? [
              [first, Math.floor(rounded / first.ms)],
              [second, rest],
          ]
        : [[first, Math.floor(rounded / first.ms)]];
}

/** The formatters of the units, each made once: a list may write a duration every second in every row. */
const formatters = new Map<string, Intl.NumberFormat>();

/** The formatter of a unit in a language, abbreviated or written out. */
function unitFormatterOf(lang: string, unit: string, long = false): Intl.NumberFormat {
    const unitDisplay = long ? 'long' : 'short';
    const key = `${lang} ${unit} ${unitDisplay}`;
    let formatter = formatters.get(key);
    if (!formatter) {
        formatter = new Intl.NumberFormat(lang, { style: 'unit', unit, unitDisplay });
        formatters.set(key, formatter);
    }
    return formatter;
}

/**
 * A duration in parts, as `Intl.NumberFormat` gives them: each `integer` can stand in digit places.
 *
 * @param ms - The duration in ms; negative is before.
 * @param format - How it is written.
 * @returns The parts: the sign (`plusSign`, `minusSign`), then each unit; between two units a `literal` space.
 *   None if it rounds to nothing.
 */
export function durationParts(ms: number, format: DurationFormat): Intl.NumberFormatPart[] {
    const amounts = amountsOf(Math.abs(ms), format);
    const units = amounts.map(([{ unit }, amount]): Intl.NumberFormatPart[] =>
        format.framed && unit !== 'second'
            ? [{ type: 'literal', value: framedUnitText(unit, amount, format.lang) }]
            : unitFormatterOf(format.lang, unit, format.long || format.framed).formatToParts(amount),
    );
    const sign: Intl.NumberFormatPart[] =
        !format.signed || amounts.length === 0
            ? []
            : [ms < 0 ? { type: 'minusSign', value: '\u2212' } : { type: 'plusSign', value: '+' }];
    const between: Intl.NumberFormatPart = { type: 'literal', value: ' ' };
    return [...sign, ...units.flatMap((parts, index) => (index ? [between, ...parts] : parts))];
}

/**
 * A duration in words, e.g. „3 Std. 12 Min.“, „+8 Std.“, „42 Min.“: the {@link durationParts} put together.
 *
 * @param ms - The duration in ms; negative is before.
 * @param format - How it is written.
 * @returns The text; empty if it rounds to nothing.
 */
export const durationText = (ms: number, format: DurationFormat): string =>
    durationParts(ms, format)
        .map(({ value }) => value)
        .join('');
