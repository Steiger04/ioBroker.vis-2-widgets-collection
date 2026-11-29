/**
 * The name of an ioBroker object as text, the way the host shows it.
 *
 * @module lib/heating/objectName
 * @remarks
 * One rule for every heating place that names a device or a room from its object — the prefill of
 * the panel and the device of a Servicemeldung. Pure; no component.
 */

/** The language of the host, for an object name with one text per language. */
const hostLanguage = (): ioBroker.Languages => {
    const host = typeof window === 'undefined' ? undefined : window.visRxWidget;
    return (host as { getLanguage?: () => ioBroker.Languages } | undefined)?.getLanguage?.() ?? 'en';
};

/**
 * An object name as text, in the host language or else English (as the host's `getText`).
 *
 * @param name - The object's `common.name`.
 * @returns The text, or `''` without a name.
 */
export const textOf = (name: ioBroker.StringOrTranslated | undefined): string => {
    if (typeof name === 'string') {
        return name;
    }
    if (!name || typeof name !== 'object') {
        return '';
    }
    const texts = name as Partial<Record<ioBroker.Languages, string>>;
    return texts[hostLanguage()] || texts.en || '';
};
