/**
 * What the widget „Raum“ shows of its room: what its devices say, in words and for the drawing, or why there is
 * nothing to show.
 *
 * @module widgets/families/house/HouseRoomCollectionWidget/roomView
 * @remarks
 * Guard rail „no false reassurance“ (ADR-0147). Smoke comes before everything else, also from another room and also
 * without a chosen one. „Closed“ and „off“ are said only when every device of their kind has reported so
 * (`roomSituations`), and not while the device list is incomplete: what is missing in it may stand in this room. What
 * is not readable stands before what is open, so it is not the part that is cut off.
 *
 * The room is found by its id, so a new name and another place show by themselves. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import type { HouseRoom } from '@/widgets/families/house/shared/deviceList';
import { isOutdoors, placeOf } from '@/widgets/families/house/shared/drawing/places';
import type { House } from '@/widgets/families/house/shared/House';
import { doubtTexts, houseBrief } from '@/widgets/families/house/shared/houseBrief';
import { houseMessage, listNotes, smokeText, type HouseMessage } from '@/widgets/families/house/shared/houseMessages';
import type { HouseTile } from '@/widgets/families/house/shared/HouseSizeStages';
import type { HouseSituation } from '@/widgets/families/house/shared/houseSituation';
import {
    roomSituations,
    SHOWN_FIRST,
    together,
    type RoomSituation,
} from '@/widgets/families/house/shared/roomSituations';
import { stayingText } from '@/widgets/families/house/shared/roomTexts';
import { STATE_LABELS, UNKNOWN } from '@/widgets/families/house/shared/stateLabels';
import type { Hint } from '@/widgets/families/shared/HintLine';
import type { KartenkopfChip } from '@/widgets/families/shared/Kartenkopf';

import { roomTemperature, shortTemperature, type RoomTemperature } from './roomTemperature';

/** What the widget shows of its room. */
export interface RoomView {
    /** The room; none while there is none to show. */
    readonly room?: HouseRoom;
    /** What the drawing shows and says of it: a good end only where it is certain. */
    readonly state: RoomSituation;
    /** The Kartenkopf's second line; empty while there is nothing to say. */
    readonly line: string;
    readonly chip?: KartenkopfChip;
    /** What line and chip say together, for the places without a chip. */
    readonly brief: Hint;
    /**
     * The same without the light where its switch stands beside it: the window is what counts there. A lamp that stays on
     * is named here too, it is none of the switch's.
     */
    readonly short: string;
    /** What stands in place of the window, or above it. */
    readonly message?: HouseMessage;
    /** What is to know of the device list itself. */
    readonly notes: readonly string[];
    /** None without a sensor. */
    readonly temperature?: RoomTemperature;
    /** The light its switch speaks of, as far as it is known; none without a lamp that goes off with the others. */
    readonly light?: 'on' | 'off' | 'unknown';
    readonly tile: HouseTile;
}

/** Nothing is known of a room. */
const NOTHING: RoomSituation = { unreadable: 0, devices: 0 };

/** What is known of a room without devices, while the list has gaps. */
const GAPS = { incomplete: true } as const;

/** The window in the line; of a room outside the walls the door that leads there. */
const WINDOW_TEXTS = {
    indoors: {
        open: 'house_raumkarte_fenster_offen',
        tilted: 'house_raumkarte_fenster_gekippt',
        closed: 'house_raumkarte_fenster_zu',
    },
    outdoors: {
        open: 'house_raumkarte_tuer_offen',
        tilted: 'house_raumkarte_tuer_gekippt',
        closed: 'house_raumkarte_tuer_zu',
    },
} as const;

/** Where a room lies, in or before the walls. */
type Side = keyof typeof WINDOW_TEXTS;

/** What the devices of a room report, in words: the light and the window, else what is left to say. */
function statesOf(
    { light, staying, window, smoke, devices, unreadable }: RoomSituation,
    side: Side,
    reading: boolean,
    lang: string,
): readonly string[] {
    const states = [
        ...(light === 'on' ? [staying ? stayingText(staying, lang) : translate('house_raumkarte_licht_an')] : []),
        ...(window ? [translate(WINDOW_TEXTS[side][window])] : []),
    ];
    if (states.length) {
        return states;
    }
    if (!devices) {
        return [translate('house_noch_kein_geraet')];
    }
    if (reading) {
        return [translate('house_wird_gelesen')];
    }
    if (light && !unreadable) {
        return [translate('house_raumkarte_licht_aus')];
    }
    return smoke === 'clear' && !unreadable ? [translate(STATE_LABELS.clear)] : [];
}

/** The value of the tile of a room: its temperature, without a sensor what its window or its light says. */
function tileValue({ window, light }: RoomSituation, temperature: RoomTemperature | undefined): HouseTile['value'] {
    const state = window ?? light;
    return temperature ? shortTemperature(temperature) : state ? translate(STATE_LABELS[state]) : UNKNOWN;
}

/** The line, the chip and the brief of a room in a house that is connected and has no smoke. */
function ofRoom(
    state: RoomSituation,
    side: Side,
    reading: boolean,
    lang: string,
): Pick<RoomView, 'line' | 'chip' | 'brief' | 'short'> {
    const doubts = doubtTexts(state);
    const states = statesOf(state, side, reading, lang);
    const { window, staying } = state;
    const all = [...doubts, ...states].join(' · ');
    const short = window && !staying ? [...doubts, translate(WINDOW_TEXTS[side][window])].join(' · ') : all;
    const brief: Hint = { text: all, ...(doubts.length ? { message: 'hinweis' } : {}) };
    if (window && window !== 'closed') {
        return { line: all, chip: { text: translate(STATE_LABELS[window]), tone: 'kühl' }, brief, short };
    }
    return doubts.length
        ? { line: states.join(' · '), chip: { text: doubts.join(' · '), tone: 'hinweis' }, brief, short }
        : { line: all, brief, short };
}

/** Why there is no room to show, and the way to one. */
function noRoom(chosen: string): HouseMessage {
    return chosen
        ? { title: translate('house_raumkarte_raum_weg'), text: translate('house_raumkarte_raum_weg_text') }
        : { title: translate('house_raumkarte_kein_raum'), text: translate('house_raumkarte_kein_raum_text') };
}

/** The room of a list, with what its devices say. */
function inList(
    house: Extract<House, { kind: 'list' }>,
    chosen: string,
    lang: string,
): Pick<RoomView, 'room' | 'state' | 'temperature' | 'light'> & { readonly side: Side; readonly reading: boolean } {
    const { list, situation } = house;
    const room = list.rooms.find(({ id }) => id === chosen);
    if (!room) {
        return { state: NOTHING, side: 'indoors', reading: false };
    }
    const state = roomSituations(situation).get(room.id) ?? { ...NOTHING, ...(situation.incomplete && GAPS) };
    const devices = situation.devices.filter(one => one.room?.id === room.id);
    const opening = placeOf(room, list.building)?.opening;
    const temperature = roomTemperature(devices, situation, lang);
    const lamps = devices.filter(({ device }) => device.kind === 'light' && !device.staysOn).map(({ state: is }) => is);
    return {
        room,
        state,
        ...(temperature ? { temperature } : {}),
        // Of the lamps the switch operates: an entry that is missing in the list is none of them.
        ...(lamps.length ? { light: (situation.current && together(lamps, SHOWN_FIRST.light)) || 'unknown' } : {}),
        side: opening && isOutdoors(opening) ? 'outdoors' : 'indoors',
        reading: devices.some(({ pending }) => pending),
    };
}

/**
 * What the widget says while it speaks of the house and not of its room: smoke, no connection, no house.
 *
 * @returns It; none while there is nothing to say of the house.
 */
function ofHouse(
    house: House,
    state: RoomSituation,
    lang: string,
): Pick<RoomView, 'line' | 'chip' | 'brief' | 'short' | 'tile'> | undefined {
    const { says, line: brief } = houseBrief(house, lang);
    const situation: HouseSituation | undefined = house.kind === 'list' ? house.situation : undefined;
    if (situation && says === 'smoke') {
        const line = state.smoke === 'smoke' ? translate('house_raumkarte_rauchmelder') : smokeText(situation.smoke);
        return {
            line,
            chip: { text: translate('house_rauch'), tone: 'störung' },
            brief: { text: line, message: 'störung' },
            short: line,
            tile: { value: translate('house_rauch'), line: brief, alarm: true },
        };
    }
    if (situation?.current && house.kind === 'list' && (house.situation.devices.length || situation.incomplete)) {
        return undefined;
    }
    const chip: KartenkopfChip | undefined = brief.message && { text: brief.text, tone: 'hinweis' };
    return {
        line: situation && !situation.current ? translate('house_keine_verbindung') : brief.text,
        ...(chip ? { chip } : {}),
        brief,
        short: brief.text,
        tile: { value: UNKNOWN, line: brief },
    };
}

/**
 * What the widget shows.
 *
 * @param house - The house.
 * @param chosen - The id of its room as it is stored; empty without a choice.
 * @param lang - The language.
 * @returns The view.
 */
export function roomView(house: House, chosen: string, lang: string): RoomView {
    const notes = listNotes(house, lang);
    const { side, reading, ...found } =
        house.kind === 'list'
            ? inList(house, chosen, lang)
            : { state: NOTHING, side: 'indoors' as const, reading: false };
    const { state, temperature } = found;
    const message = houseMessage(house);
    const said = ofHouse(house, state, lang);
    if (said) {
        return { ...found, ...said, notes, ...(message ? { message } : {}) };
    }
    if (!found.room) {
        const none = noRoom(chosen);
        const brief: Hint = { text: none.title, ...(chosen ? { message: 'hinweis' } : {}) };
        return {
            ...found,
            line: '',
            brief,
            short: none.title,
            notes,
            message: none,
            tile: { value: UNKNOWN, line: brief },
        };
    }
    const texts = ofRoom(state, side, reading, lang);
    return { ...found, ...texts, notes, tile: { value: tileValue(state, temperature), line: texts.brief } };
}
