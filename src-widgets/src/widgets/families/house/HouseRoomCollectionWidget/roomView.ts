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
 * Of a room at the place of the garden the line says the water and the mowers too, as they are drawn there
 * (`roomGarden`): first a valve that is in doubt or open for too long. Of a room anywhere else nothing is said of them.
 *
 * The room is found by its id, so a new name and another place show by themselves. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import type { HouseRoom } from '@/widgets/families/house/shared/deviceList';
import { isGarden, isOutdoors, placeOf } from '@/widgets/families/house/shared/drawing/places';
import type { House } from '@/widgets/families/house/shared/House';
import { doubtTexts, houseBrief } from '@/widgets/families/house/shared/houseBrief';
import { houseMessage, listNotes, smokeText, type HouseMessage } from '@/widgets/families/house/shared/houseMessages';
import type { HouseTile } from '@/widgets/families/house/shared/HouseSizeStages';
import type { HouseSituation } from '@/widgets/families/house/shared/houseSituation';
import { roomGarden, type RoomGarden } from '@/widgets/families/house/shared/roomGarden';
import {
    roomSituations,
    SHOWN_FIRST,
    together,
    type RoomSituation,
} from '@/widgets/families/house/shared/roomSituations';
import { mowersSaid, stayingText } from '@/widgets/families/house/shared/roomTexts';
import { STATE_LABELS, UNKNOWN } from '@/widgets/families/house/shared/stateLabels';
import { NOTHING_TOLD, type OperatedWater } from '@/widgets/families/house/shared/waterStatus';
import { ofKind, waterParts } from '@/widgets/families/house/shared/waterTexts';
import { countedText } from '@/widgets/families/shared/countedText';
import type { Hint } from '@/widgets/families/shared/HintLine';
import type { KartenkopfChip } from '@/widgets/families/shared/Kartenkopf';

import { roomTemperature, shortTemperature, type RoomTemperature } from './roomTemperature';

/** What the widget shows of its room. */
export interface RoomView {
    /** The room; none while there is none to show. */
    readonly room?: HouseRoom;
    /** What the drawing shows and says of it: a good end only where it is certain. */
    readonly state: RoomSituation;
    /** Its garden devices; only of a room at the place of the garden that has some. */
    readonly garden?: RoomGarden;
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

/** What the line says of the garden of a room. */
interface GardenWords {
    /** The valves nobody may overlook, with the names of their Beete. */
    readonly troubles: readonly string[];
    /** The same in the few words there is room for in the chip: what may be running, else none. */
    readonly alert?: string;
    /** How many valves report nothing readable. */
    readonly unreadable: number;
    /** What goes on, and what the mowers do. */
    readonly states: readonly string[];
    /** What is left to say where nothing goes on. */
    readonly atRest: readonly string[];
    /** The value of the tile; none where its water says nothing. */
    readonly value?: string;
}

const NO_GARDEN: GardenWords = { troubles: [], unreadable: 0, states: [], atRest: [] };

/** The garden of a room in words. */
function gardenWords(garden: RoomGarden | undefined, incomplete: boolean, lang: string): GardenWords {
    if (!garden) {
        return NO_GARDEN;
    }
    const { watered, beds } = garden;
    const { unclearInShort, tooLong, unreadable, goingOn, off } = waterParts(watered);
    const alert = unclearInShort
        ? translate('house_ventil_unklar')
        : tooLong.length
          ? translate('house_chip_zu_lange')
          : undefined;
    const value = ofKind(watered, 'running').length
        ? translate('house_chip_laeuft')
        : off.length && !incomplete
          ? translate(STATE_LABELS.off)
          : undefined;
    return {
        troubles: [...(unclearInShort ? [unclearInShort] : []), ...tooLong, ...unreadable],
        ...(alert ? { alert } : {}),
        unreadable: ofKind(watered, 'unreadable').length,
        states: [...goingOn, ...mowersSaid(garden, lang)],
        atRest: off.length && !incomplete ? off : beds ? [countedText('house_beete', beds, lang)] : [],
        ...(value ? { value } : {}),
    };
}

/** What the devices of a room report, in words: the light, the window and its garden, else what is left to say. */
function statesOf(
    { light, staying, window, smoke, devices, unreadable }: RoomSituation,
    { troubles, states: gardenStates, atRest }: GardenWords,
    side: Side,
    reading: boolean,
    lang: string,
): readonly string[] {
    const states = [
        ...(light === 'on' ? [staying ? stayingText(staying, lang) : translate('house_raumkarte_licht_an')] : []),
        ...(window ? [translate(WINDOW_TEXTS[side][window])] : []),
        ...gardenStates,
    ];
    if (states.length) {
        return states;
    }
    if (!devices) {
        return atRest.length || troubles.length ? atRest : [translate('house_noch_kein_geraet')];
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
function tileValue(
    { window, light }: RoomSituation,
    temperature: RoomTemperature | undefined,
    water: string | undefined,
): HouseTile['value'] {
    const state = window ?? light;
    return temperature ? shortTemperature(temperature) : state ? translate(STATE_LABELS[state]) : (water ?? UNKNOWN);
}

/** The line, the chip and the brief of a room in a house that is connected and has no smoke. */
function ofRoom(
    state: RoomSituation,
    garden: GardenWords,
    side: Side,
    reading: boolean,
    lang: string,
): Pick<RoomView, 'line' | 'chip' | 'brief' | 'short'> {
    const { troubles, alert } = garden;
    const doubts = [...troubles, ...doubtTexts(state)];
    const states = statesOf(state, garden, side, reading, lang);
    const { window, staying } = state;
    const all = [...doubts, ...states].join(' · ');
    const short =
        window && !staying ? [...doubts, translate(WINDOW_TEXTS[side][window]), ...garden.states].join(' · ') : all;
    const brief: Hint = { text: all, ...(doubts.length ? { message: 'hinweis' } : {}) };
    // Water nobody may overlook goes before a door that is open.
    if (window && window !== 'closed' && !troubles.length) {
        return { line: all, chip: { text: translate(STATE_LABELS[window]), tone: 'kühl' }, brief, short };
    }
    if (!doubts.length) {
        return { line: all, brief, short };
    }
    // The names of the Beete stand in the line: in the chip they would leave no room for the name of the room.
    const inChip = alert ?? doubtTexts({ ...state, unreadable: state.unreadable + garden.unreadable }).join(' · ');
    return {
        line: [...troubles, ...(alert ? doubtTexts(state) : []), ...states].join(' · '),
        chip: { text: inChip, tone: 'hinweis' },
        brief,
        short,
    };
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
    operated: OperatedWater,
): Pick<RoomView, 'room' | 'state' | 'garden' | 'temperature' | 'light'> & {
    readonly side: Side;
    readonly reading: boolean;
} {
    const { list, situation } = house;
    const room = list.rooms.find(({ id }) => id === chosen);
    if (!room) {
        return { state: NOTHING, side: 'indoors', reading: false };
    }
    const state = roomSituations(situation).get(room.id) ?? { ...NOTHING, ...(situation.incomplete && GAPS) };
    const devices = situation.devices.filter(one => one.room?.id === room.id);
    const opening = placeOf(room, list.building)?.opening;
    const temperature = roomTemperature(devices, situation, lang);
    const garden = isGarden(opening) ? roomGarden(situation, room.id, operated) : undefined;
    const lamps = devices.filter(({ device }) => device.kind === 'light' && !device.staysOn).map(({ state: is }) => is);
    return {
        room,
        state,
        ...(garden ? { garden } : {}),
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
    garden: RoomGarden | undefined,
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
    if (
        situation?.current &&
        house.kind === 'list' &&
        (house.situation.devices.length || situation.incomplete || garden)
    ) {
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
 * @param operated - Where operating the garden stands.
 * @returns The view.
 */
export function roomView(house: House, chosen: string, lang: string, operated: OperatedWater = NOTHING_TOLD): RoomView {
    const notes = listNotes(house, lang);
    const { side, reading, ...found } =
        house.kind === 'list'
            ? inList(house, chosen, lang, operated)
            : { state: NOTHING, side: 'indoors' as const, reading: false };
    const { state, garden, temperature } = found;
    const said = ofHouse(house, state, garden, lang);
    if (said) {
        const message = houseMessage(house);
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
    const words = gardenWords(garden, !!state.incomplete, lang);
    const texts = ofRoom(state, words, side, reading, lang);
    return {
        ...found,
        ...texts,
        notes,
        tile: { value: tileValue(state, temperature, words.value), line: texts.brief },
    };
}
