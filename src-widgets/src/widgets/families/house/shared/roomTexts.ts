/**
 * What a room and the front door of the drawn house say aloud.
 *
 * @module widgets/families/house/shared/roomTexts
 * @remarks
 * The picture says with light and colour what stands here in words: smoke first, then the light and the window, and
 * how many devices can not be relied on. Where only lamps burn that stay on, they are named: the switch of the room speaks
 * of the others. Nothing is said of a Geräteart the room has no device of. Pure but for the
 * translation.
 */
import { translate } from '@/core/util/translate';
import { countedText } from '@/widgets/families/shared/countedText';
import { doubtTexts } from './houseBrief';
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

/**
 * A room as it is read aloud.
 *
 * @param name - Its name, unshortened.
 * @param room - What its devices say; none without a device.
 * @param lang - The language.
 * @param outdoors - Whether it lies outside the walls.
 * @returns The text.
 */
export function roomText(
    name: string,
    room: RoomSituation | undefined,
    lang: string,
    outdoors: boolean = false,
): string {
    if (!room) {
        return said(name, translate('house_kein_geraet'));
    }
    const { smoke, light, staying, window } = room;
    const states = [
        ...(smoke ? [translate(STATE_TEXTS.smoke[smoke])] : []),
        ...(light ? [staying ? stayingText(staying, lang) : translate(STATE_TEXTS.light[light])] : []),
        ...(window ? [translate((outdoors ? WAY_OUT_TEXTS : STATE_TEXTS.window)[window])] : []),
        ...doubtTexts(room),
    ];
    return said(name, ...(states.length ? states : [translate('house_zustand_unbekannt')]));
}

/**
 * The front door as it is read aloud.
 *
 * @param door - What its locks say.
 * @returns The text.
 */
export const doorText = (door: DoorSituation): string => said(translate('house_haustuer'), translate(DOOR_TEXTS[door]));
