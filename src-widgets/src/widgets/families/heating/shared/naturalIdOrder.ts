/**
 * The natural order of ioBroker ids: a run of digits counts as its number, so channel 2 comes
 * before channel 10 (ADR-0121 Nachtrag 2026-11-28: a multi-pick appends in natural id order).
 *
 * @module widgets/families/heating/shared/naturalIdOrder
 * @remarks
 * Deliberately not `Intl.Collator`: an id is no word of a language, so the text between the numbers
 * compares by its characters (case first by code point), the same in every editor language.
 */

/** Whether the character at `i` is a digit. */
const isDigit = (text: string, i: number): boolean => i < text.length && text[i] >= '0' && text[i] <= '9';

/** The end of the digit run starting at `i`. */
const digitRunEnd = (text: string, i: number): number => {
    let end = i;
    while (isDigit(text, end)) {
        end++;
    }
    return end;
};

/** Two digit runs by value; at equal value the shorter run (fewer leading zeros) first. */
const compareDigits = (a: string, b: string): number => {
    const left = a.replace(/^0+(?=\d)/, '');
    const right = b.replace(/^0+(?=\d)/, '');
    if (left.length !== right.length) {
        return left.length - right.length;
    }
    if (left !== right) {
        return left < right ? -1 : 1;
    }
    return a.length - b.length;
};

/** Two ids in natural order: character by character, where both hold digits run by run. */
const compareIds = (a: string, b: string): number => {
    let i = 0;
    let j = 0;
    while (i < a.length && j < b.length) {
        if (isDigit(a, i) && isDigit(b, j)) {
            const endA = digitRunEnd(a, i);
            const endB = digitRunEnd(b, j);
            const order = compareDigits(a.slice(i, endA), b.slice(j, endB));
            if (order !== 0) {
                return order;
            }
            i = endA;
            j = endB;
        } else if (a[i] !== b[j]) {
            return a[i] < b[j] ? -1 : 1;
        } else {
            i++;
            j++;
        }
    }
    return a.length - i - (b.length - j);
};

/**
 * The ids in natural order, each once.
 *
 * @param ids - The picked ids, in any order; left unchanged.
 * @returns A new list without empty and repeated ids, digit runs compared by their number.
 */
export const naturalIdOrder = (ids: readonly string[]): string[] =>
    [...new Set(ids.filter(id => typeof id === 'string' && id !== ''))].sort(compareIds);
