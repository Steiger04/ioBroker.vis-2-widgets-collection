/**
 * What a widget that speaks of the whole house says of it: the Kartenkopf's line and chip, with the family's message
 * and notes (`houseMessages`).
 *
 * @module widgets/families/house/shared/houseTexts
 * @remarks
 * Guard rail „no false reassurance“: what can be said comes from `houseVerdict`; here it only gets its words. The same in
 * one word and one line is `houseBrief`. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import { countedText } from '@/widgets/families/shared/countedText';
import type { KartenkopfChip } from '@/widgets/families/shared/Kartenkopf';
import type { House } from './House';
import { calmText, doubtfulDevices, doubtTexts } from './houseBrief';
import { houseMessage, listNotes, smokeText, uncheckedLocks, type HouseMessage } from './houseMessages';
import { OPEN_KINDS, type HouseSituation, type OpenKind } from './houseSituation';
import { houseVerdict } from './houseVerdict';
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

/** The line and the chip of a house whose devices are known. */
function situationTexts(situation: HouseSituation, lang: string): Pick<HouseTexts, 'line' | 'chip'> {
    const { smoke, counts, loading, garden } = situation;
    const { says, open, doubts } = houseVerdict(situation);
    switch (says) {
        case 'notSetUp':
            return notSetUp();
        case 'smoke':
            return { line: smokeText(smoke), chip: { text: translate('house_rauch'), tone: 'störung' } };
        case 'disconnected':
            return {
                line: translate('house_keine_verbindung'),
                chip: { text: translate('house_chip_keine_verbindung'), tone: 'hinweis' },
            };
        case 'open':
            return {
                line: [
                    ...openValveTexts(garden.valves),
                    ...OPEN_KINDS.filter(kind => counts[kind].open).map(kind =>
                        openText[kind](counts[kind].open, lang),
                    ),
                    // A gap in the list is said in full in the notes.
                    ...doubtTexts({ ...doubts, incomplete: false }),
                ].join(' · '),
                chip: { text: translate('house_noch', String(open)), tone: 'heizt' },
            };
        case 'doubt': {
            const devicesSay = doubtfulDevices(doubts, lang).join(' · ');
            return !devicesSay && loading
                ? { line: translate('house_wird_gelesen') }
                : { line: devicesSay, chip: { text: doubtTexts(doubts)[0], tone: 'hinweis' } };
        }
        case 'reading':
            return { line: translate('house_wird_gelesen') };
        case 'calm':
            return {
                line: calmText(situation, lang),
                chip: { text: translate('house_chip_alles_zu'), tone: 'neutral' },
            };
        case 'nothing':
            return { line: '' };
    }
}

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
        case 'list':
            return { ...shared, ...situationTexts(house.situation, lang) };
    }
}
