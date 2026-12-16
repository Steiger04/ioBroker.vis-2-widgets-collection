/**
 * The text of a drawn path, and what is scattered over a drawing.
 *
 * @module widgets/families/house/shared/drawing/pathText
 */

/**
 * Scattered numbers between 0 and 1 that are the same in every picture.
 *
 * @param start - Where the row begins: another one scatters otherwise.
 * @returns Gives the next number.
 */
export function scattered(start: number): () => number {
    let seed = start;
    return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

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

/**
 * A round spot as a closed piece of a path, so many of one colour make one path.
 *
 * @param x - Its middle.
 * @param y - Its middle.
 * @param rx - Half its width.
 * @param ry - Half its height.
 * @param turn - How far it is turned, in degrees.
 * @returns The piece of the path.
 */
export function spot(x: number, y: number, rx: number, ry = rx, turn = 0): string {
    const dx = rx * Math.cos((turn * Math.PI) / 180);
    const dy = rx * Math.sin((turn * Math.PI) / 180);
    return path`M${x - dx} ${y - dy}a${rx} ${ry} ${turn} 1 0 ${2 * dx} ${2 * dy}a${rx} ${ry} ${turn} 1 0 ${-2 * dx} ${-2 * dy}z`;
}
