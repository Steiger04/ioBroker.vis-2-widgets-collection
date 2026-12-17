/**
 * What the widget „Garten“ says of the garden: the Kartenkopf's line and chip, the counters, each bed as it is read
 * aloud and on its plate, and the tile. What it says of the mowers comes from `mowerView`.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/gardenView
 * @remarks
 * Guard rail „no false reassurance“: the Lage of the garden (`gardenSituation`) decides whether all is well; here it
 * only gets its words. A mower that needs somebody comes first, then what is dry, then what nobody knows, each with its
 * names; what the mowers are at stands behind it. What speaks of the house alone, such as a lock that is to be checked,
 * is left to the other widgets; smoke is not. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import type { CounterTexts } from '@/widgets/families/house/shared/Counter';
import { BUILDING_PLANS, isOutdoors, roomsByPlace } from '@/widgets/families/house/shared/drawing/places';
import type { HouseRoom } from '@/widgets/families/house/shared/deviceList';
import { isDry, isMoist, urgentFirst, type BedSituation } from '@/widgets/families/house/shared/gardenSituation';
import { soilNumber, soilState } from '@/widgets/families/house/shared/gardenTexts';
import type { House } from '@/widgets/families/house/shared/House';
import { houseMessage, listNotes, type HouseMessage } from '@/widgets/families/house/shared/houseMessages';
import type { HouseTile } from '@/widgets/families/house/shared/HouseSizeStages';
import { houseTexts } from '@/widgets/families/house/shared/houseTexts';
import { roomSituations, type RoomSituation } from '@/widgets/families/house/shared/roomSituations';
import { roomText } from '@/widgets/families/house/shared/roomTexts';
import { UNKNOWN } from '@/widgets/families/house/shared/stateLabels';
import type { KartenkopfChip } from '@/widgets/families/shared/Kartenkopf';

import { mowerCounter, mowerLine, mowerName, mowerViews, type MowerView } from './mowerView';

/** A place outside with its room. */
export interface OutdoorRoom {
    /** The id of the place. */
    readonly place: string;
    readonly room: HouseRoom;
    /** What its devices say; none without a device. */
    readonly state: RoomSituation | undefined;
    readonly hasLamp: boolean;
    /** The room as it is read aloud. */
    readonly says: string;
}

/** What a plate says. */
export interface PlateText {
    readonly text: string;
    /** What follows where there is room. */
    readonly more?: string;
    /** `dry`: it wants water; `alarm`: it needs somebody; `unsure`: nobody knows. */
    readonly tone: 'quiet' | 'dry' | 'alarm' | 'unsure';
}

/** A bed as it is shown. */
export interface BedView {
    readonly id: string;
    readonly name: string;
    /** The id of its room. */
    readonly room: string | undefined;
    readonly dry: boolean;
    /** The bed as it is read aloud. */
    readonly says: string;
    /** Its soil on the plate; none where there is nothing to say of it. */
    readonly soil: PlateText | undefined;
    /** Which of the plants grows in it: it keeps them wherever it stands. */
    readonly plant: number;
}

/** What the plates can speak of. */
export type PlateTopic = 'soil' | 'mower';

/** What the widget says. */
export interface GardenView {
    /** The Kartenkopf's second line; empty while there is nothing to say. */
    readonly line: string;
    readonly chip?: KartenkopfChip;
    readonly message?: HouseMessage;
    /** What is to know of the list itself. */
    readonly notes: readonly string[];
    /** What there is to count, in the order it is shown. */
    readonly counters: readonly (CounterTexts & { readonly topic: PlateTopic })[];
    /** The beds, the urgent ones first. */
    readonly beds: readonly BedView[];
    /** The mowers, in the order of the list. */
    readonly mowers: readonly MowerView[];
    readonly rooms: readonly OutdoorRoom[];
    /** Whether there is a garden to draw. */
    readonly drawn: boolean;
    readonly tile: HouseTile;
}

type ListedHouse = Extract<House, { kind: 'list' }>;

const nameOf = ({ device }: BedSituation): string => device.name || translate('house_setup_bed');
const namesOf = (beds: readonly BedSituation[]): string => beds.map(nameOf).join(', ');

/** The soil of a bed on its plate. */
function plateOf({ soil }: BedSituation, lang: string): PlateText | undefined {
    switch (soil.kind) {
        case 'number': {
            const text = soilNumber(soil, lang) ?? '';
            return soil.dry ? { text, more: translate('house_boden_trocken'), tone: 'dry' } : { text, tone: 'quiet' };
        }
        case 'rated':
            return { text: soilState(soil) ?? '', tone: soil.dry ? 'dry' : 'quiet' };
        case 'unreadable':
            return { text: translate('house_nicht_lesbar'), tone: 'unsure' };
        case 'unbound':
            return { text: translate('house_beet_ohne_datenpunkt'), tone: 'unsure' };
        default:
            return undefined;
    }
}

/** The soil of a bed as it is read aloud. */
function soilSaid({ soil }: BedSituation, lang: string): string {
    switch (soil.kind) {
        case 'number':
            return [translate('house_bodenfeuchte', soilNumber(soil, lang) ?? ''), soilState(soil)]
                .filter(Boolean)
                .join(', ');
        case 'rated':
            return translate('house_boden_ist', soilState(soil) ?? '');
        case 'unreadable':
            return translate('house_bodenfeuchte_unlesbar');
        case 'unmeasured':
            return translate('house_ohne_bodenfeuchte');
        case 'unbound':
            return translate('house_beet_kein_datenpunkt');
        case 'pending':
            return translate('house_zustand_unbekannt');
    }
}

/** The places outside that have a room, in the order of the drawing. */
export function outdoorRoomsOf({ list, situation }: ListedHouse, lang: string): readonly OutdoorRoom[] {
    const taken = roomsByPlace(list);
    const states = roomSituations(situation);
    return BUILDING_PLANS[list.building].places.flatMap(({ id, opening }) => {
        const room = isOutdoors(opening) ? taken.get(id) : undefined;
        const state = room && states.get(room.id);
        return room
            ? [
                  {
                      place: id,
                      room,
                      state,
                      hasLamp: situation.devices.some(
                          ({ device }) => device.kind === 'light' && device.room === room.id,
                      ),
                      says: roomText(room.name, state, lang, true),
                  },
              ]
            : [];
    });
}

/** The beds by what is to be said of them. */
const groupsOf = (
    beds: readonly BedSituation[],
): Record<'dry' | 'unreadable' | 'unbound' | 'unjudged' | 'measured', readonly BedSituation[]> => ({
    dry: beds.filter(isDry),
    unreadable: beds.filter(({ soil }) => soil.kind === 'unreadable'),
    unbound: beds.filter(({ soil }) => soil.kind === 'unbound'),
    unjudged: beds.filter(({ soil }) => soil.kind === 'number' && soil.dry === undefined),
    measured: beds.filter(({ device }) => device.moisture),
});

/** The line, the chip and the tile of a garden. */
function saidOf(
    { situation }: ListedHouse,
    rooms: readonly OutdoorRoom[],
    lang: string,
): Pick<GardenView, 'line' | 'chip' | 'tile'> {
    const { current, incomplete, loading } = situation;
    const { beds, mowers, good, loading: gardenLoading } = situation.garden;
    const unknown = (text: string, message?: 'hinweis'): HouseTile => ({
        value: UNKNOWN,
        line: { text, ...(message ? { message } : {}) },
    });
    if (!current) {
        const text = translate('house_chip_keine_verbindung');
        return {
            line: translate('house_keine_verbindung'),
            chip: { text, tone: 'hinweis' },
            tile: unknown(text, 'hinweis'),
        };
    }
    const { dry, unreadable, unbound, unjudged } = groupsOf(beds);
    const mowing = mowerLine(mowers, lang);
    const withoutPoint = [...unbound.map(nameOf), ...mowing.unbound.map(mowerName)];
    const doubts = [
        ...(unreadable.length ? [translate('house_boden_unlesbar_wo', namesOf(unreadable))] : []),
        ...mowing.unreadable,
        ...(withoutPoint.length ? [translate('house_ohne_datenpunkt_wo', withoutPoint.join(', '))] : []),
        ...(unjudged.length ? [translate('house_ohne_schwelle_wo', namesOf(unjudged))] : []),
    ];
    const tooDry = dry.length ? [translate('house_zu_trocken_wo', namesOf(dry))] : [];
    if (mowing.stuck.length) {
        const text = translate('house_maeher_fest_wo', mowing.stuck.map(mowerName).join(', '));
        return {
            line: [text, ...tooDry, ...doubts, ...mowing.goingOn].join(' · '),
            chip: { text: translate('house_chip_maeher_fest'), tone: 'hinweis' },
            tile: { value: translate('house_hilfe'), line: { text, message: 'hinweis' } },
        };
    }
    if (dry.length) {
        const [text] = tooDry;
        return {
            line: [text, ...doubts, ...mowing.goingOn].join(' · '),
            chip: { text: translate('house_chip_trocken'), tone: 'heizt' },
            tile: { value: soilNumber(dry[0].soil, lang) ?? translate('house_chip_trocken'), line: { text } },
        };
    }
    const incompleteChip = { text: translate('house_unvollstaendig'), tone: 'hinweis' } as const;
    if (doubts.length) {
        return {
            line: [...doubts, ...mowing.goingOn].join(' · '),
            ...(unreadable.length + mowing.unreadable.length
                ? { chip: { text: translate('house_nicht_lesbar'), tone: 'hinweis' } }
                : incomplete
                  ? { chip: incompleteChip }
                  : {}),
            tile: unknown(doubts[0], 'hinweis'),
        };
    }
    if (gardenLoading || loading) {
        const text = translate('house_wird_gelesen');
        return { line: text, tile: unknown(text) };
    }
    if (incomplete) {
        return {
            line: mowing.goingOn.join(' · '),
            chip: incompleteChip,
            tile: unknown(incompleteChip.text, 'hinweis'),
        };
    }
    if (good) {
        // With no soil to speak of it is the mowers that say so.
        const said = beds.some(isMoist)
            ? [translate('house_boden_alles_feucht'), ...mowing.goingOn]
            : [mowing.all.join(' · ')];
        return {
            line: said.join(' · '),
            chip: { text: translate('house_alles_gut'), tone: 'neutral' },
            tile: { value: translate('house_gut'), line: { text: said[0] } },
        };
    }
    // Nothing is measured and no mower at work: what is left is what they say, and the light outside.
    const line = [...mowing.all, ...rooms.map(({ says }) => says)].join(' · ') || translate('house_keine_bodenfeuchte');
    return { line, tile: unknown(line) };
}

/** The counter „Boden“; none where no bed has a moisture. */
function soilCounter(beds: readonly BedSituation[], current: boolean): CounterTexts | undefined {
    const { dry, unreadable, unbound, unjudged, measured } = groupsOf(beds);
    if (!measured.length) {
        return undefined;
    }
    const name = translate('house_boden');
    const doubt = unreadable.length ? translate('house_n_nicht_lesbar', String(unreadable.length)) : undefined;
    const isMoist = measured.every(({ soil }) => 'dry' in soil && soil.dry === false);
    const [value, short] = !current
        ? [UNKNOWN, UNKNOWN]
        : dry.length
          ? [translate('house_n_trocken', String(dry.length)), translate('house_n_trocken', String(dry.length))]
          : isMoist
            ? [translate('house_boden_feucht'), translate('house_boden_feucht_kurz')]
            : [UNKNOWN, UNKNOWN];
    return {
        name,
        label: [name, ...(current && doubt ? [doubt] : [])].join(' · '),
        value,
        short,
        unsure: current && unreadable.length + unbound.length + unjudged.length > 0,
    };
}

/** What the widget says where nobody has set up a garden. */
function noGarden(): Pick<GardenView, 'line' | 'message' | 'tile'> {
    const title = translate('house_kein_garten');
    return {
        line: '',
        message: { title, text: translate('house_einrichten_weg') },
        tile: { value: UNKNOWN, line: { text: title } },
    };
}

/**
 * What the widget says of the garden of a house.
 *
 * @param house - The house.
 * @param lang - The language.
 * @returns The view.
 */
export function gardenView(house: House, lang: string): GardenView {
    const nothing = { notes: listNotes(house, lang), counters: [], beds: [], mowers: [], rooms: [], drawn: false };
    if (house.kind === 'missing') {
        return { ...nothing, ...noGarden() };
    }
    if (house.kind !== 'list') {
        const { line, chip, message } = houseTexts(house, lang);
        const tile: HouseTile = {
            value: UNKNOWN,
            line: { text: line, ...(chip?.tone === 'hinweis' ? { message: 'hinweis' } : {}) },
        };
        return { ...nothing, line, ...(chip && { chip }), ...(message && { message }), tile };
    }
    const { situation } = house;
    const { garden, current, incomplete, smoke } = situation;
    const rooms = outdoorRoomsOf(house, lang);
    const isThere = garden.total > 0 || rooms.length > 0;
    const plantOf = new Map(garden.beds.map(({ device }, index) => [device.id, index]));
    const soil = soilCounter(garden.beds, current);
    const mower = mowerCounter(garden.mowers, current, lang);
    const view: GardenView = {
        ...nothing,
        ...(isThere || incomplete ? saidOf(house, rooms, lang) : noGarden()),
        counters: [
            ...(soil ? [{ topic: 'soil' as const, ...soil }] : []),
            ...(mower ? [{ topic: 'mower' as const, ...mower }] : []),
        ],
        beds: urgentFirst(garden.beds).map(bed => ({
            id: bed.device.id,
            name: nameOf(bed),
            room: bed.room?.id,
            dry: current && isDry(bed),
            says: `${nameOf(bed)}: ${current ? soilSaid(bed, lang) : translate('house_zustand_unbekannt')}`,
            soil: current ? plateOf(bed, lang) : undefined,
            plant: plantOf.get(bed.device.id) ?? 0,
        })),
        mowers: mowerViews(garden.mowers, current, lang),
        rooms,
        drawn: isThere,
    };
    if (!smoke.length) {
        return view;
    }
    const message = houseMessage(house);
    return {
        ...view,
        line: message?.title ?? '',
        chip: { text: translate('house_rauch'), tone: 'störung' },
        message,
        tile: {
            value: translate('house_rauch'),
            line: { text: message?.title ?? '', message: 'störung' },
            alarm: true,
        },
    };
}
