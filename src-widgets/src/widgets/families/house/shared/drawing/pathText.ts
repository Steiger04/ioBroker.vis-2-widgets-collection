/**
 * The text of a drawn path.
 *
 * @module widgets/families/house/shared/drawing/pathText
 */

/** A number of the drawing, to a tenth of its unit. */
export const tenth = (value: number): number => Math.round(value * 10) / 10;

/**
 * Template tag for the `d` of a path: its numbers, to a tenth of the drawing's unit.
 *
 * @param texts - The commands.
 * @param values - The numbers between them.
 * @returns The path.
 */
export const path = (texts: TemplateStringsArray, ...values: readonly number[]): string =>
    texts.reduce((all, text, index) => `${all}${tenth(values[index - 1])}${text}`);
