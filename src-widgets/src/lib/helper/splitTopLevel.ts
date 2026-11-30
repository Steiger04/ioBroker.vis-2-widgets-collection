/**
 * Splitting CSS values at their top level.
 *
 * @module lib/helper/splitTopLevel
 */

/**
 * Splits a text at the separators outside any parentheses, each part trimmed.
 *
 * @param text - The text, e.g. the arguments of a CSS function.
 * @param separator - The separating character.
 * @returns The parts, in order.
 * @example
 * splitTopLevel('rgb(0, 0, 0) 10%, #fff') // → ['rgb(0, 0, 0) 10%', '#fff']
 */
export function splitTopLevel(text: string, separator = ','): string[] {
    const parts: string[] = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        if (char === '(') {
            depth++;
        } else if (char === ')') {
            depth--;
        } else if (char === separator && depth === 0) {
            parts.push(text.slice(start, i).trim());
            start = i + 1;
        }
    }
    parts.push(text.slice(start).trim());
    return parts;
}
