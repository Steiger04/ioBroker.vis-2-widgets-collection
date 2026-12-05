/**
 * The fixed widths of the texts of the Tagesblick: its start size counts with them, in every language.
 *
 * @module DateTimeDayViewCollectionWidget/dayViewTexts.test
 * @remarks
 * Counted in JetBrains Mono, the widest of the bundled fonts for nearly every text: 0.6 em a letter, 1 em a
 * Chinese one.
 */
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { dayViewTexts } from './dayViewTexts';

const LANGUAGES = ['en', 'de', 'ru', 'pt', 'nl', 'fr', 'it', 'es', 'pl', 'uk', 'zh-cn'];

/** The texts of a language; one that waits for its translation is the English one until then. */
function speak(lang: string): void {
    const file = new URL(`../i18n/${lang}.json`, import.meta.url);
    const texts = JSON.parse(readFileSync(file, 'utf8')) as Record<string, string>;
    const t = (key: string, ...args: string[]): string =>
        args.reduce((text, arg) => text.replace('%s', arg), texts[key].replace('[TODO] ', ''));
    vi.stubGlobal('window', { visRxWidget: { t } });
}

const widthOf = (text: string): number =>
    [...text].reduce((sum, letter) => sum + (/\p{Script=Han}/u.test(letter) ? 1 : 0.6), 0);

/** The width of a text, whole or in parts. */
const widest = (texts: readonly string[] | readonly (readonly string[])[]): number =>
    typeof texts[0] === 'string'
        ? Math.max(...(texts as readonly string[]).map(widthOf))
        : (texts as readonly (readonly string[])[]).reduce((sum, part) => sum + widest(part), 0);

afterEach(() => vi.unstubAllGlobals());

describe('the fixed widths', () => {
    it.each(LANGUAGES)('are enough for the longest texts in %s', lang => {
        speak(lang);
        const texts = dayViewTexts({ data: {}, lang, hasPlace: true });

        for (const name of ['date', 'dateShort', 'week', 'sunTime', 'polarDay', 'whenDay', 'whenTime'] as const) {
            expect([name, widest(texts[name].texts)]).toEqual([
                name,
                expect.toSatisfy((em: number) => em <= texts[name].fixed + 0.001),
            ]);
        }
    });
});
