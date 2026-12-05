/**
 * The texts of the widget set in every language, as the host translates them: for tests of what is said in words.
 *
 * @module lib/testing/hostLanguage
 * @remarks
 * Import `lib/testing/hostWidgetClass`, or what imports it, first.
 */

/** The languages of vis-2. */
export const LANGUAGES = ['en', 'de', 'ru', 'pt', 'nl', 'fr', 'it', 'es', 'pl', 'uk', 'zh-cn'] as const;

const TEXTS = new Map<string, Record<string, string>>(
    await Promise.all(
        LANGUAGES.map(async (lang): Promise<[string, Record<string, string>]> => [
            lang,
            ((await import(`../../i18n/${lang}.json`)) as { default: Record<string, string> }).default,
        ]),
    ),
);

/** Everything translated is in the catalogs; a key that is not is a mistake. */
function textOf(lang: string, key: string): string {
    const text = TEXTS.get(lang)?.[key];
    if (text === undefined) {
        throw new Error(`No text for ${key} in ${lang}`);
    }
    return text;
}

/**
 * Lets the host translate into a language.
 *
 * @param lang - The language.
 */
export const speak = (lang: string): void =>
    void Object.assign(window.visRxWidget, {
        t: (key: string, ...args: string[]) =>
            args.reduce((text, value) => text.replace('%s', value), textOf(lang, key)),
    });
