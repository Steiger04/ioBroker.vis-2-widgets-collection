/**
 * The Ausfallhinweis of a list of the family — the entries of the Zeitpunkte, the Orte of the Weltzeit: a line per
 * entry the widget cannot use, under the list in the attribute panel.
 *
 * @module widgets/families/datetime/shared/listOutage
 * @remarks
 * Each line starts with the entry's number and effective name, in the order of the list; five at most, then how many
 * more. A line waits for the family's patience (5 s, `widgets/families/shared/missing`) before it is told, so a note does not flicker while
 * one types a pattern or a zone: what a line waits on is its {@link OutageLine.key}, and a new key waits anew. What
 * the widget shows („–“) does not wait. A line whose entry already waited for its value to count as missing is told
 * at once.
 */
import { translate } from '@/core/util/translate';
import { useReportedEach } from '@/widgets/families/shared/missing';

/** One entry the widget cannot use. */
export interface OutageLine {
    /** What the line waits on: the entry and the cause, not what changes while it stays (a reported value). */
    readonly key: string;
    /** The line, translated ({@link outageLine}). */
    readonly line: string;
    /** Told at once: the entry has waited already (its state counts as missing). */
    readonly atOnce?: boolean;
}

/** The lines a note names at most. */
const MOST = 5;

/** The characters a value in a line keeps at most. */
const VALUE_LENGTH = 40;

/**
 * A line of the note: the entry, then why.
 *
 * @param entry - The entry's number and effective name, translated.
 * @param why - Why the widget cannot use it, translated.
 * @returns The line.
 */
export const outageLine = (entry: string, why: string): string => translate('datetime_ausfall_zeile', entry, why);

/**
 * A reported value as a line names it: 40 characters at most, then „…“.
 *
 * @param value - The value.
 * @returns Its text.
 */
export function valueInLine(value: unknown): string {
    const characters = Array.from(String(value));
    return characters.length > VALUE_LENGTH ? `${characters.slice(0, VALUE_LENGTH).join('')}…` : characters.join('');
}

/**
 * The note of a list, for the panel.
 *
 * @param lines - Every entry the widget cannot use right now, in the order of the list.
 * @returns The note: the lines that have waited, five at most and how many more; `false` while there are none.
 */
export function useListOutageNote(lines: readonly OutageLine[]): string | false {
    // Waiting is the family's: a line `undefined` waits, `null` has waited its patience.
    const waited = useReportedEach(lines.map(({ key, atOnce }) => [key, atOnce ? true : undefined] as const));
    const told = lines.filter((_line, index) => waited[index] !== undefined).map(({ line }) => line);
    if (told.length === 0) {
        return false;
    }
    const more = told.length - MOST;
    return [...told.slice(0, MOST), ...(more > 0 ? [translate('datetime_und_weitere', String(more))] : [])].join('\n');
}
