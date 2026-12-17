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

/**
 * What is said while nobody knows whether the water runs, or while it runs too long (ADR-0147): in no language may it
 * use the word for water that is off, stopped or closed, for then nobody goes and looks.
 */
const WATER_UNCERTAIN = [
    'house_ventil_antwortet_nicht_wo',
    'house_ventil_schweigt',
    'house_ventil_unklar',
    'house_ventil_unklar_wo',
    'house_unklar',
    'house_laeuft_vielleicht',
    'house_ventil_nicht_lesbar',
    'house_ventil_unlesbar_wo',
    'house_ventil_unbekannt',
    'house_chip_ventil',
    'house_wasser_zu_lange_wo',
    'house_laeuft_zu_lange',
    'house_chip_zu_lange',
    'house_zu_lange',
    'house_stoppt_nicht_wo',
    'house_wartet',
    'house_wartet_auf_wasser',
    'house_wartet_auf_wasser_wo',
    'house_noch_in_warteschlange_wo',
    'house_chip_wartet',
];
/** The stems of off, stopped and closed. Where one is also part of another word, the pattern ends at the word. */
const WATER_OFF: Record<string, RegExp> = {
    'de.json': /(?<!\p{L})(aus|gestoppt|geschlossen|zu(?! lange)|abgestellt)(?!\p{L})/iu,
    'en.json': /(?<!\p{L})(off|stopped|closed|shut)(?!\p{L})/iu,
    'es.json': /(?<!\p{L})(cerrad|parad|detenid|cortad|apagad)/iu,
    'fr.json': /(?<!\p{L})(fermé|arrêté|coupé|éteint)/iu,
    'it.json': /(?<!\p{L})(chius|fermat|ferma|spent|staccat)/iu,
    'nl.json': /(?<!\p{L})(uit|gestopt|gesloten|dicht|afgesloten)(?!\p{L})/iu,
    'pl.json': /(?<!\p{L})(zamknięt|zakręcon|zatrzyman|wyłączon|odcięt)/iu,
    'pt.json': /(?<!\p{L})(fechad|parad|desligad|cortad)/iu,
    'ru.json': /(?<!\p{L})(закрыт|перекрыт|остановлен|выключен|отключен)/iu,
    'uk.json': /(?<!\p{L})(закрит|перекрит|зупинен|вимкнен|відключен)/iu,
    'zh-cn.json': /已关|关闭|停止|已停/u,
};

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

    it('never call water off that may still be running', () => {
        expect(WATER_UNCERTAIN.filter(key => WATER_OFF[file].test(texts[key]))).toEqual([]);
        // The pattern does know the word that this language uses for water that is off.
        expect(texts.house_wasser_aus_wo).toMatch(WATER_OFF[file]);
        expect(texts.house_wasser_aus_kurz).toMatch(WATER_OFF[file]);
    });

    it('tell an open valve from a closed one', () => {
        const [open, closed] = words(['house_setup_state_valve_open', 'house_setup_state_valve_closed']);

        expect(open).not.toContain(closed);
    });
});
