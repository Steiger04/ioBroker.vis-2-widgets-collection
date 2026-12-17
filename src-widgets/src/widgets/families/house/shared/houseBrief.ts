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
import { OPEN_KINDS, type DeviceSituation, type OpenKind } from './houseSituation';

/** The Lage in brief. */
export interface HouseBrief {
    /**
     * What can be said of the house: smoke; that something is open; that all is closed and off, as every device has
     * said; `unknown`: none of it, the line says why.
     */
    readonly says: 'smoke' | 'open' | 'calm' | 'unknown';
    /** How many devices are open. */
    readonly open: number;
    /** Where, what or why. */
    readonly line: Hint;
}

/** „n nicht lesbar“. */
export const unreadableCount = (count: number): string => translate('house_n_nicht_lesbar', String(count));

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

/** Nothing can be said of the house. */
const unknown = (text: string, message?: Hint['message']): HouseBrief => ({
    says: 'unknown',
    open: 0,
    line: { text, ...(message ? { message } : {}) },
});

/** The Lage of a house whose devices are known. */
function briefOf(house: Extract<House, { kind: 'list' }>, lang: string): HouseBrief {
    const { list, newer, dropped, situation } = house;
    const { smoke, current, open, counts, unreadable, loading, calm } = situation;
    const incomplete = newer || dropped > 0;
    if (!list.devices.length && !incomplete) {
        return unknown(translate('house_nicht_eingerichtet'));
    }
    if (smoke.length) {
        const text = smokePlaces(smoke) || translate('house_rauch_anweisung', list.emergencyNumber);
        return { says: 'smoke', open: open.length, line: { text, message: 'störung' } };
    }
    if (!current) {
        return unknown(translate('house_chip_keine_verbindung'), 'hinweis');
    }
    const doubts = [
        ...(unreadable.length ? [unreadableCount(unreadable.length)] : []),
        ...(incomplete ? [translate('house_unvollstaendig')] : []),
    ];
    const first = OPEN_KINDS.find(kind => counts[kind].open);
    if (first) {
        return {
            says: 'open',
            open: open.length,
            line: {
                text: [...doubts, openText[first](counts[first].open, lang)].join(' · '),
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
