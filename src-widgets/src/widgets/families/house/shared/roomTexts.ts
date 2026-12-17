/**
 * What a room and the front door of the drawn house say aloud.
 *
 * @module widgets/families/house/shared/roomTexts
 * @remarks
 * The picture says with light and colour what stands here in words: smoke first, then the light and the window, and
 * how many devices can not be relied on. Nothing is said of a Geräteart the room has no device of. Pure but for the
 * translation.
 */
import { translate } from '@/core/util/translate';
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
 * A room as it is read aloud.
 *
 * @param name - Its name, unshortened.
 * @param room - What its devices say; none without a device.
 * @returns The text.
 */
export function roomText(name: string, room: RoomSituation | undefined): string {
    if (!room) {
        return said(name, translate('house_kein_geraet'));
    }
    const { smoke, light, window } = room;
    const states = [
        ...(smoke ? [translate(STATE_TEXTS.smoke[smoke])] : []),
        ...(light ? [translate(STATE_TEXTS.light[light])] : []),
        ...(window ? [translate(STATE_TEXTS.window[window])] : []),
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
