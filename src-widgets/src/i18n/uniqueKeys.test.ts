import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Every language file names each key once. JSON.parse keeps the last of two quietly, so a key added
 * twice passes every other check, and the two can drift apart unnoticed.
 */
const DIR = __dirname;
const languages = readdirSync(DIR).filter(f => f.endsWith('.json'));

/** The keys of a language file in the order they stand, each as often as it stands. */
const keysOf = (file: string): string[] =>
    [...readFileSync(join(DIR, file), 'utf8').matchAll(/^\s*"((?:[^"\\]|\\.)*)"\s*:/gm)].map(([, key]) => key);

describe('the language files', () => {
    it.each(languages)('%s names each key once', file => {
        const keys = keysOf(file);
        expect(keys.filter((key, index) => keys.indexOf(key) !== index)).toEqual([]);
    });
});
