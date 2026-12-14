/**
 * The browser's date formatters, each made once: making one costs far more than using it, and a clock uses it every
 * second.
 *
 * @module widgets/families/datetime/shared/formatters
 */

const formatters = new Map<string, Intl.DateTimeFormat>();

/**
 * The formatter of a format.
 *
 * @param lang - The language.
 * @param options - What it writes.
 * @returns The formatter.
 */
export function formatterOf(lang: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
    const key = JSON.stringify([lang, options]);
    let formatter = formatters.get(key);
    if (!formatter) {
        formatter = new Intl.DateTimeFormat(lang, options);
        formatters.set(key, formatter);
    }
    return formatter;
}
