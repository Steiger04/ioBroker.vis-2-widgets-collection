import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The words of the house widgets that must not be mistaken for each other (ADR-0147): a door that is not locked is
 * closed all the same, so in no language may it be called what an open window is called, nor the other way round.
 */
const DIR = __dirname;
const languages = readdirSync(DIR).filter(file => file.endsWith('.json'));

const UNLOCKED = [
    'house_aufgeschlossen',
    'house_aufgeschlossen_kurz',
    'house_setup_state_unlocked',
    'house_haustuer_auf',
    'house_aufgeschlossen_n_one',
    'house_aufgeschlossen_n_other',
];
const LOCKED = [
    'house_abgeschlossen',
    'house_abgeschlossen_kurz',
    'house_alle_abgeschlossen_kurz',
    'house_setup_state_locked',
    'house_alle_abgeschlossen_one',
    'house_alle_abgeschlossen_other',
];
const WINDOW = [
    'house_setup_state_open',
    'house_setup_state_tilted',
    'house_setup_state_closed',
    'house_offen_one',
    'house_offen_other',
    'house_alle_zu_one',
    'house_alle_zu_other',
    'house_zu_kurz',
    'house_alle_zu_kurz',
];

describe.each(languages)('the words of the house widgets in %s', file => {
    const texts = JSON.parse(readFileSync(join(DIR, file), 'utf8')) as Record<string, string>;
    const words = (keys: readonly string[]): string[] => keys.map(key => texts[key].toLowerCase());

    it('never call a lock what a window is called', () => {
        const window = words(WINDOW);

        expect(words([...UNLOCKED, ...LOCKED]).filter(word => window.includes(word))).toEqual([]);
    });

    it('tell locked from unlocked', () => {
        const locked = words(LOCKED);

        expect(words(UNLOCKED).filter(word => locked.includes(word))).toEqual([]);
        expect(texts.house_tipp_abschliessen).not.toBe(texts.house_aufschliessen);
    });

    it('keep the large word of „Gute Nacht“ short enough for its narrowest width', () => {
        const large = [
            'house_nacht_schlaf_gut',
            'house_nacht_gleich_dunkel',
            'house_nacht_fast_fertig',
            'house_nacht_unklar',
        ];

        expect(large.map(key => texts[key]).filter(word => word.length > 13)).toEqual([]);
    });
});
