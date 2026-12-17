/**
 * What a widget that speaks of the whole house says of it: the Kartenkopf's line and chip, the message before
 * everything else and the notes on the device list.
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
import { HOUSE_STATE_ID } from './deviceList';
import type { House } from './House';
import { smokePlaces, unreadableCount } from './houseBrief';
import { OPEN_KINDS, type HouseSituation, type OpenKind } from './houseSituation';

/** A message that stands in for what the widget shows, or before it. */
export interface HouseMessage {
    readonly title: string;
    readonly text: string;
    /** Whether it is the smoke alarm. */
    readonly alarm?: true;
}

/** What a widget says of the whole house. */
export interface HouseTexts {
    /** The Kartenkopf's second line; empty while there is nothing to say. */
    readonly line: string;
    readonly chip?: KartenkopfChip;
    readonly message?: HouseMessage;
    /** What is to know of the list itself. */
    readonly notes: readonly string[];
}

/** A Geräteart in the line of what is open: „2 Fenster“, „Haustür“, „3 Lichter“. */
const openText: Readonly<Record<OpenKind, (count: number, lang: string) => string>> = {
    window: (count, lang) => countedText('house_fenster', count, lang),
    lock: (count, lang) => (count === 1 ? translate('house_haustuer') : countedText('house_tueren', count, lang)),
    light: (count, lang) => countedText('house_lichter', count, lang),
};

/** Where the smoke is, as the widget says it. */
const smokeText = (smoke: HouseSituation['smoke']): string => {
    const places = smokePlaces(smoke);
    return places ? translate('house_rauch_in', places) : translate('house_rauch');
};

/** The line and the chip of a house whose devices are known. */
function situationTexts(
    { current, smoke, open, counts, unreadable, loading, calm }: HouseSituation,
    complete: boolean,
    lang: string,
): Pick<HouseTexts, 'line' | 'chip'> {
    if (smoke.length) {
        return { line: smokeText(smoke), chip: { text: translate('house_rauch'), tone: 'störung' } };
    }
    if (!current) {
        return {
            line: translate('house_keine_verbindung'),
            chip: { text: translate('house_chip_keine_verbindung'), tone: 'hinweis' },
        };
    }
    const silent = unreadable.length;
    if (open.length) {
        return {
            line: [
                ...OPEN_KINDS.filter(kind => counts[kind].open).map(kind => openText[kind](counts[kind].open, lang)),
                ...(silent ? [unreadableCount(silent)] : []),
            ].join(' · '),
            chip: { text: translate('house_noch', String(open.length)), tone: 'heizt' },
        };
    }
    if (silent) {
        return {
            line: countedText('house_geraete_unlesbar', silent, lang),
            chip: { text: unreadableCount(silent), tone: 'hinweis' },
        };
    }
    if (loading) {
        return { line: translate('house_wird_gelesen') };
    }
    if (!complete) {
        return { line: '', chip: { text: translate('house_unvollstaendig'), tone: 'hinweis' } };
    }
    return calm
        ? { line: translate('house_alles_zu'), chip: { text: translate('house_chip_alles_zu'), tone: 'neutral' } }
        : { line: '' };
}

/** The message of a list that could not be read. */
const unreadableList = (text: string): Pick<HouseTexts, 'line' | 'chip' | 'message'> => {
    const title = translate('house_liste_nicht_lesbar');
    return {
        line: title,
        chip: { text: translate('house_nicht_lesbar'), tone: 'hinweis' },
        message: { title, text },
    };
};

/** A house nobody has set up. */
const notSetUp = (): Pick<HouseTexts, 'line' | 'chip' | 'message'> => ({
    line: translate('house_noch_kein_geraet'),
    chip: { text: translate('house_nicht_eingerichtet'), tone: 'neutral' },
    message: { title: translate('house_nicht_eingerichtet'), text: translate('house_einrichten_weg') },
});

/**
 * What a widget says of its house.
 *
 * @param house - The house.
 * @param lang - The language.
 * @returns The texts.
 */
export function houseTexts(house: House, lang: string): HouseTexts {
    switch (house.kind) {
        case 'loading':
            return { line: translate('house_wird_gelesen'), notes: [] };
        case 'failed':
            return { ...unreadableList(translate('house_liste_nicht_geliefert')), notes: [] };
        case 'unreadable':
            return { ...unreadableList(translate('house_liste_keine', HOUSE_STATE_ID)), notes: [] };
        case 'missing':
            return { ...notSetUp(), notes: [] };
        case 'list': {
            const { list, newer, dropped, situation } = house;
            const complete = !newer && !dropped;
            if (!list.devices.length && complete) {
                return { ...notSetUp(), notes: [] };
            }
            return {
                ...situationTexts(situation, complete, lang),
                ...(situation.smoke.length
                    ? {
                          message: {
                              title: smokeText(situation.smoke),
                              text: translate('house_rauch_anweisung', list.emergencyNumber),
                              alarm: true,
                          },
                      }
                    : {}),
                notes: [
                    ...(newer ? [translate('house_neuere_version')] : []),
                    ...(dropped ? [countedText('house_eintraege_unbrauchbar', dropped, lang)] : []),
                ],
            };
        }
    }
}
