/**
 * How the texts of the house widgets end where they do not fit.
 *
 * @module widgets/families/house/shared/textLines
 */

/** One line that ends with an ellipsis. */
export const ONE_LINE = { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const;

/**
 * Some lines, the last of them with an ellipsis where there is more.
 *
 * @param lines - How many.
 * @returns The styles.
 */
export const atMostLines = (lines: number) =>
    ({ display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: lines, overflow: 'hidden' }) as const;

/** The widths of characters (em), the first group a character is in. */
const GLYPHS: readonly (readonly [RegExp, number])[] = [
    [/[\p{M}]/u, 0],
    [/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u, 1],
    [/[.,:;'’|!·ijlI\s]/u, 0.31],
    [/[frt()\-/]/u, 0.39],
    [/[mwMW%@…×жшщюмфыЖШЩЮМФЫ]/u, 0.92],
    [/[\p{Lu}&]/u, 0.71],
];

/** The width of every other character: a small letter or a digit, with a little to spare. */
const GLYPH = 0.59;

/**
 * About how wide a text is, with a little to spare: a text that is given this much room is hardly ever cut off.
 *
 * @param text - The text, in any script.
 * @returns The width in em of its font.
 */
export const textEms = (text: string): number =>
    [...text].reduce((sum, char) => sum + (GLYPHS.find(([its]) => its.test(char))?.[1] ?? GLYPH), 0);
