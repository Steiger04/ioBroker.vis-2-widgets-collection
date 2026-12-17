/**
 * What a room and the front door of the drawn house say aloud.
 *
 * @module widgets/families/house/shared/roomTexts
 * @remarks
 * The picture says with light and colour what stands here in words: smoke first, then the light and the window, and
 * how many devices can not be relied on. Where only lamps burn that stay on, they are named: the switch of the room speaks
 * of the others. Nothing is said of a Geräteart the room has no device of. The water and the mowers of the garden are
 * said where they are drawn. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import { countedText } from '@/widgets/families/shared/countedText';
import { doubtTexts } from './houseBrief';
import { gardenName } from './gardenTexts';
import { mowerText } from './mowerTexts';
import type { RoomGarden, RoomWater } from './roomGarden';
import type { DoorSituation, RoomSituation } from './roomSituations';

/** The states of a room in words. */
const STATE_TEXTS = {
    smoke: { smoke: 'house_raum_rauch', clear: 'house_raum_kein_rauch' },
    light: { on: 'house_raum_licht_an', off: 'house_raum_licht_aus' },
    window: {
        open: 'house_raum_fenster_offen',
        tilted: 'house_raum_fenster_gekippt',
        closed: 'house_raum_fenster_zu',
    },
} as const;

/** The window of a room outside the walls: a door or a gate leads there. */
const WAY_OUT_TEXTS = {
    open: 'house_raum_tuer_offen',
    tilted: 'house_raum_tuer_gekippt',
    closed: 'house_raum_tuer_zu',
} as const;

/** The state of the front door in words. */
const DOOR_TEXTS: Readonly<Record<DoorSituation, string>> = {
    locked: 'house_abgeschlossen',
    unlocked: 'house_aufgeschlossen',
    unreadable: 'house_zustand_nicht_lesbar',
    unknown: 'house_zustand_unbekannt',
    incomplete: 'house_zustand_unbekannt',
};

/** What a room says whose devices are all of the garden. */
const NO_HOUSE_DEVICE: RoomSituation = { unreadable: 0, devices: 0 };

/** „Küche: Licht an, Fenster gekippt“. */
const said = (name: string, ...states: readonly string[]): string => `${name}: ${states.join(', ')}`;

/**
 * The lamps that burn where only such as „stay on“ do: „Aquarium an“, of several „2 Lichter an“.
 *
 * @param names - Their names.
 * @param lang - The language.
 * @returns The text.
 */
export const stayingText = (names: readonly string[], lang: string): string =>
    names.length === 1 && names[0]
        ? translate('house_lampe_an', names[0])
        : countedText('house_lichter_an', names.length, lang);

/** The water of a room in words. */
const WATER_TEXTS: Readonly<Record<RoomWater, () => string>> = {
    unclear: () => translate('house_ventil_schweigt'),
    tooLong: () => translate('house_wasser_ist', translate('house_laeuft_zu_lange')),
    unreadable: () => translate('house_ventil_nicht_lesbar'),
    running: () => translate('house_wasser_ist', translate('house_laeuft')),
    opening: () => translate('house_ventil_oeffnet'),
    closing: () => translate('house_ventil_schliesst'),
    waiting: () => translate('house_wartet_auf_wasser'),
    off: () => translate('house_wasser_ist', translate('house_wasser_aus_kurz')),
};

/**
 * The mowers of a room, each with its name: „Robbi: mäht, Akku 63 %“.
 *
 * @param garden - The garden of the room.
 * @param garden.mowers - Its mowers.
 * @param lang - The language.
 * @returns A sentence for each.
 */
export const mowersSaid = ({ mowers }: RoomGarden, lang: string): readonly string[] =>
    mowers.map(mower => `${gardenName(mower.device)}: ${mowerText(mower, lang)}`);

/**
 * A room as it is read aloud.
 *
 * @param name - Its name, unshortened.
 * @param room - What its devices say; none without a device.
 * @param lang - The language.
 * @param outdoors - Whether it lies outside the walls.
 * @param garden - The garden devices that are shown with it; none where it shows none.
 * @returns The text.
 */
export function roomText(
    name: string,
    room: RoomSituation | undefined,
    lang: string,
    outdoors: boolean = false,
    garden?: RoomGarden,
): string {
    if (!room && !garden) {
        return said(name, translate('house_kein_geraet'));
    }
    const known = room ?? NO_HOUSE_DEVICE;
    const { smoke, light, staying, window } = known;
    const states = [
        ...(smoke ? [translate(STATE_TEXTS.smoke[smoke])] : []),
        ...(light ? [staying ? stayingText(staying, lang) : translate(STATE_TEXTS.light[light])] : []),
        ...(window ? [translate((outdoors ? WAY_OUT_TEXTS : STATE_TEXTS.window)[window])] : []),
        ...(garden?.water.map(water => WATER_TEXTS[water]()) ?? []),
        ...doubtTexts(known),
    ];
    const mowers = garden ? mowersSaid(garden, lang) : [];
    const first = states.length
        ? said(name, ...states)
        : mowers.length
          ? name
          : said(name, translate('house_zustand_unbekannt'));
    return [first, ...mowers].join('. ');
}

/**
 * The front door as it is read aloud.
 *
 * @param door - What its locks say.
 * @returns The text.
 */
export const doorText = (door: DoorSituation): string => said(translate('house_haustuer'), translate(DOOR_TEXTS[door]));
