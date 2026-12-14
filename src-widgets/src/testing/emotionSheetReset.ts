/**
 * Empties Emotion's style sheet after every test of the dom project, a `setupFiles` entry of
 * `vitest.config.ts`.
 *
 * @module testing/emotionSheetReset
 * @remarks
 * Emotion keeps every rule it inserted for the life of its cache, one `<style>` element per rule
 * in development. The dom project isolates per file, so the sheet grows over a whole test file:
 * a file that renders a widget once per Theme-Vorlage ends with thousands of `<style>` elements.
 * happy-dom resolves `getComputedStyle` against every one of them, so each test of such a file
 * took longer than the one before (a contrast file: 1.4 s for its first Vorlage, 6 s for its
 * last). After each test, the sheet is flushed and the record of inserted rules cleared, so a
 * component rendered in the next test inserts its rules again.
 *
 * Every tree is unmounted by the end of its test ({@link module:testing/testRoots} and the
 * tests' own `afterEach`), so no mounted component loses its rules.
 */
import { afterEach } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { __unsafe_useEmotionCache as useEmotionCache, type EmotionCache } from '@emotion/react';

let cache: EmotionCache | null = null;

/** Hands on the cache a component gets without a `CacheProvider`: the one MUI inserts into. */
function ReadCache({ onCache }: { onCache: (read: EmotionCache | null) => void }): null {
    onCache(useEmotionCache());
    return null;
}

renderToStaticMarkup(
    createElement(ReadCache, {
        onCache: read => {
            cache = read;
        },
    }),
);

afterEach(() => {
    if (!cache) {
        return;
    }
    cache.sheet.flush();
    for (const name of Object.keys(cache.inserted)) {
        delete cache.inserted[name];
    }
});
