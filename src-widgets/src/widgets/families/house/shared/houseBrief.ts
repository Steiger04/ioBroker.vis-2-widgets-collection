/**
 * The Lage des Hauses in one word and one line, for the places with room for no more: the tile of every house widget.
 *
 * @module widgets/families/house/shared/houseBrief
 * @remarks
 * Guard rail „no false reassurance“: what keeps the house from being called calm is told here once. A widget puts its
 * own word to `calm` and has no other way to come by it. What is not known stands before what is open, so it is not the
 * part that is cut off. Smoke comes before everything, also over a lost connection. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import { countedText } from '@/widgets/families/shared/countedText';
import type { Hint } from '@/widgets/families/shared/HintLine';
import type { House } from './House';
import {
    isToldOf,
    OPEN_KINDS,
    openCount,
    unreadableCount,
    type DeviceSituation,
    type HouseSituation,
    type OpenKind,
} from './houseSituation';
import { openValveTexts } from './valveTexts';

/** The Lage in brief. */
export interface HouseBrief {
    /**
     * What can be said of the house: smoke; that something is open; that all is closed and off, as every device has
     * said; `unknown`: none of it, the line says why.
     */
    readonly says: 'smoke' | 'open' | 'calm' | 'unknown';
    /** How many devices are open, with the valves that should not be. */
    readonly open: number;
    /** Where, what or why. */
    readonly line: Hint;
}

/** What keeps the good end of some devices from being certain. */
export interface Doubts {
    /** How many report nothing readable. */
    readonly unreadable?: number;
    /** How many lamps have confirmed nothing. */
    readonly unconfirmed?: number;
    /** Whether the list itself has gaps. */
    readonly incomplete?: boolean;
}

/**
 * What can not be relied on, in brief.
 *
 * @param doubts - What there is of it.
 * @param doubts.unreadable - How many devices report nothing readable.
 * @param doubts.unconfirmed - How many lamps have confirmed nothing.
 * @param doubts.incomplete - Whether the list has gaps.
 * @returns The parts of the line: „n nicht lesbar“, „n nicht bestätigt“, „Unvollständig“.
 */
export const doubtTexts = ({ unreadable, unconfirmed, incomplete }: Doubts): string[] => [
    ...(unreadable ? [translate('house_n_nicht_lesbar', String(unreadable))] : []),
    ...(unconfirmed ? [translate('house_n_unbestaetigt', String(unconfirmed))] : []),
    ...(incomplete ? [translate('house_unvollstaendig')] : []),
];

/**
 * The devices of the house that can not be relied on, in full.
 *
 * @param situation - The Lage des Hauses.
 * @param lang - The language.
 * @returns The parts of the line.
 */
export function doubtfulDevices(situation: HouseSituation, lang: string): string[] {
    const unreadable = unreadableCount(situation);
    const unconfirmed = situation.unconfirmed.length;
    return [
        ...(unreadable ? [countedText('house_geraete_unlesbar', unreadable, lang)] : []),
        ...(unconfirmed ? [countedText('house_lampen_unbestaetigt', unconfirmed, lang)] : []),
    ];
}

/** Where some devices are: the rooms, each once, for a device without one its name. */
export const placesOf = (some: readonly DeviceSituation[]): string[] => [
    ...new Set(some.map(({ room, device }) => room?.name || device.name).filter(Boolean)),
];

/** Where the smoke is. */
export const smokePlaces = (smoke: readonly DeviceSituation[]): string => placesOf(smoke).join(', ');

/** What is open of a Geräteart: „2 Fenster offen“, „Haustür auf“, „1 Licht an“. */
export const openText: Readonly<Record<OpenKind, (count: number, lang: string) => string>> = {
    window: (count, lang) => countedText('house_fenster_offen', count, lang),
    lock: (count, lang) =>
        count === 1 ? translate('house_haustuer_auf') : countedText('house_aufgeschlossen_n', count, lang),
    light: (count, lang) => countedText('house_lichter_an', count, lang),
};

/**
 * That no lamp is on, or which ones stay on: „2 Lichter bleiben an“.
 *
 * @param situation - The Lage of a house without an open lamp.
 * @param situation.staying - The lamps that burn all the same.
 * @param lang - The language.
 * @returns The text.
 */
export const noLightText = ({ staying }: HouseSituation, lang: string): string =>
    staying.length ? countedText('house_lichter_bleiben_an', staying.length, lang) : translate('house_spur_kein_licht');

/**
 * That the house is calm: everything closed and off but for the lamps that stay on.
 *
 * @param situation - The Lage of a calm house.
 * @param lang - The language.
 * @returns The text.
 */
export const calmText = (situation: HouseSituation, lang: string): string =>
    situation.staying.length
        ? translate('house_alles_zu_und', noLightText(situation, lang))
        : translate('house_alles_zu');

/** Nothing can be said of the house. */
const unknown = (text: string, message?: Hint['message']): HouseBrief => ({
    says: 'unknown',
    open: 0,
    line: { text, ...(message ? { message } : {}) },
});

/** The Lage of a house whose devices are known. */
function briefOf(house: Extract<House, { kind: 'list' }>, lang: string): HouseBrief {
    const { list, situation } = house;
    const { smoke, current, counts, unconfirmed, incomplete, loading, calm, garden } = situation;
    const open = openCount(situation);
    if (!isToldOf(situation)) {
        return unknown(translate('house_nicht_eingerichtet'));
    }
    if (smoke.length) {
        const text = smokePlaces(smoke) || translate('house_rauch_anweisung', list.emergencyNumber);
        return { says: 'smoke', open, line: { text, message: 'störung' } };
    }
    if (!current) {
        return unknown(translate('house_chip_keine_verbindung'), 'hinweis');
    }
    const doubts = doubtTexts({
        unreadable: unreadableCount(situation),
        unconfirmed: unconfirmed.length,
        incomplete,
    });
    if (open) {
        const first = OPEN_KINDS.find(kind => counts[kind].open);
        const water = openValveTexts(garden.valves);
        const is = water.length || !first ? water : [openText[first](counts[first].open, lang)];
        return {
            says: 'open',
            open,
            line: {
                text: [...doubts, ...is].join(' · '),
                ...(doubts.length ? { message: 'hinweis' } : {}),
            },
        };
    }
    if (doubts.length) {
        return unknown(doubts.join(' · '), 'hinweis');
    }
    return calm
        ? { says: 'calm', open: 0, line: { text: translate('house_chip_alles_zu') } }
        : unknown(translate(loading ? 'house_wird_gelesen' : 'house_nichts_eingerichtet'));
}

/**
 * The Lage des Hauses in brief.
 *
 * @param house - The house.
 * @param lang - The language.
 * @returns What can be said of it, and the line to it.
 */
export function houseBrief(house: House, lang: string): HouseBrief {
    switch (house.kind) {
        case 'loading':
            return unknown(translate('house_wird_gelesen'));
        case 'failed':
        case 'unreadable':
            return unknown(translate('house_liste_nicht_lesbar'), 'hinweis');
        case 'missing':
            return unknown(translate('house_nicht_eingerichtet'));
        case 'list':
            return briefOf(house, lang);
    }
}
