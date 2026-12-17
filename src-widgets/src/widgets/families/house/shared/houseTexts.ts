/**
 * What a widget that speaks of the whole house says of it: the Kartenkopf's line and chip, with the family's message
 * and notes (`houseMessages`).
 *
 * @module widgets/families/house/shared/houseTexts
 * @remarks
 * Guard rail „no false reassurance“: the Lage (`houseSituation`) decides whether the house is calm; here it only gets
 * its words. Smoke comes before everything else. The same Lage in one word and one line is `houseBrief`. Pure but for
 * the translation.
 */
import { translate } from '@/core/util/translate';
import { countedText } from '@/widgets/families/shared/countedText';
import type { KartenkopfChip } from '@/widgets/families/shared/Kartenkopf';
import type { House } from './House';
import { calmText, doubtfulDevices, doubtTexts } from './houseBrief';
import { houseMessage, listNotes, smokeText, uncheckedLocks, type HouseMessage } from './houseMessages';
import { isToldOf, OPEN_KINDS, openCount, unreadableCount, type HouseSituation, type OpenKind } from './houseSituation';
import { openValveTexts } from './valveTexts';

/** What a widget says of the whole house. */
export interface HouseTexts {
    /** The Kartenkopf's second line; empty while there is nothing to say. */
    readonly line: string;
    readonly chip?: KartenkopfChip;
    readonly message?: HouseMessage;
    /** What is to know of the list itself, and which lock is not operated. */
    readonly notes: readonly string[];
}

/** A Geräteart in the line of what is open: „2 Fenster“, „Haustür“, „3 Lichter“. */
const openText: Readonly<Record<OpenKind, (count: number, lang: string) => string>> = {
    window: (count, lang) => countedText('house_fenster', count, lang),
    lock: (count, lang) => (count === 1 ? translate('house_haustuer') : countedText('house_tueren', count, lang)),
    light: (count, lang) => countedText('house_lichter', count, lang),
};

/** The line and the chip of a house whose devices are known. */
function situationTexts(situation: HouseSituation, lang: string): Pick<HouseTexts, 'line' | 'chip'> {
    const { current, smoke, counts, unconfirmed, incomplete, loading, calm, garden } = situation;
    const open = openCount(situation);
    if (smoke.length) {
        return { line: smokeText(smoke), chip: { text: translate('house_rauch'), tone: 'störung' } };
    }
    if (!current) {
        return {
            line: translate('house_keine_verbindung'),
            chip: { text: translate('house_chip_keine_verbindung'), tone: 'hinweis' },
        };
    }
    const doubts = doubtTexts({ unreadable: unreadableCount(situation), unconfirmed: unconfirmed.length });
    if (open) {
        return {
            line: [
                ...openValveTexts(garden.valves),
                ...OPEN_KINDS.filter(kind => counts[kind].open).map(kind => openText[kind](counts[kind].open, lang)),
                ...doubts,
            ].join(' · '),
            chip: { text: translate('house_noch', String(open)), tone: 'heizt' },
        };
    }
    if (doubts.length) {
        return {
            line: doubtfulDevices(situation, lang).join(' · '),
            chip: { text: doubts[0], tone: 'hinweis' },
        };
    }
    if (loading) {
        return { line: translate('house_wird_gelesen') };
    }
    if (incomplete) {
        return { line: '', chip: { text: translate('house_unvollstaendig'), tone: 'hinweis' } };
    }
    return calm
        ? { line: calmText(situation, lang), chip: { text: translate('house_chip_alles_zu'), tone: 'neutral' } }
        : { line: '' };
}

/** The line and the chip of a list that could not be read. */
const unreadableList = (): Pick<HouseTexts, 'line' | 'chip'> => ({
    line: translate('house_liste_nicht_lesbar'),
    chip: { text: translate('house_nicht_lesbar'), tone: 'hinweis' },
});

/** The line and the chip of a house nobody has set up. */
const notSetUp = (): Pick<HouseTexts, 'line' | 'chip'> => ({
    line: translate('house_noch_kein_geraet'),
    chip: { text: translate('house_nicht_eingerichtet'), tone: 'neutral' },
});

/**
 * What a widget says of its house.
 *
 * @param house - The house.
 * @param lang - The language.
 * @returns The texts.
 */
export function houseTexts(house: House, lang: string): HouseTexts {
    const message = houseMessage(house);
    const shared = { ...(message ? { message } : {}), notes: [...listNotes(house, lang), ...uncheckedLocks(house)] };
    switch (house.kind) {
        case 'loading':
            return { ...shared, line: translate('house_wird_gelesen') };
        case 'failed':
        case 'unreadable':
            return { ...shared, ...unreadableList() };
        case 'missing':
            return { ...shared, ...notSetUp() };
        case 'list': {
            const { situation } = house;
            return {
                ...shared,
                ...(isToldOf(situation) ? situationTexts(situation, lang) : notSetUp()),
            };
        }
    }
}
