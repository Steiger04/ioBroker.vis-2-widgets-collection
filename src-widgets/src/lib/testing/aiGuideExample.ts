/**
 * The example data a KI-Leitfaden shows, as the widget data the assistant would write from it.
 *
 * @module lib/testing/aiGuideExample
 * @remarks
 * A guide may carry one example as inline JSON (`{"eintragAnzahl": 2, …}`). Its state IDs are
 * placeholders in angle brackets; a test supplies the ids of its test devices per key, so the
 * example renders against the fake socket exactly as written otherwise — no objects, no mappings.
 */
import en from '../../i18n/en.json';

/**
 * Reads the example of a KI-Leitfaden in `en.json` and puts real ids in place of its placeholders.
 *
 * @param guideKey - The translation key of the guide (`<visWidgetLabel>_ai_guide`).
 * @param idFor - The state ID a test puts under a key whose example value is a placeholder.
 * @returns The example as widget data.
 * @throws {Error} When the guide has no example, or a placeholder key gets no id.
 */
export function aiGuideExampleOf(
    guideKey: string,
    idFor: (key: string) => string | undefined,
): Record<string, unknown> {
    const guide = (en as Record<string, string>)[guideKey] ?? '';
    const example = /\{"[^{}]*\}/.exec(guide)?.[0];
    if (example === undefined) {
        throw new Error(`no example in "${guideKey}"`);
    }
    return Object.fromEntries(
        Object.entries(JSON.parse(example) as Record<string, unknown>).map(([key, value]) => {
            if (typeof value !== 'string' || !/^<.+>$/.test(value)) {
                return [key, value];
            }
            const id = idFor(key);
            if (id === undefined) {
                throw new Error(`no state ID for the placeholder of "${key}"`);
            }
            return [key, id];
        }),
    );
}
