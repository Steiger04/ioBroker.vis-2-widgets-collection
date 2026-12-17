/**
 * What the widget „Garten“ says of the garden: the Kartenkopf's line and chip, the counters, each bed as it is read
 * aloud and on its plate, and the tile. What it says of the water comes from `waterView`, of the mowers from `mowerView`.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/gardenView
 * @remarks
 * Guard rail „no false reassurance“: the Lage of the garden (`gardenSituation`) decides whether all is well; here it
 * only gets its words. Water that may be running unseen comes first, then a mower that needs somebody, then the water
 * that runs, then what is dry, then what nobody knows, each with its names; what the mowers are at stands behind it.
 * What speaks of the house alone, such as a lock that is to be checked, is left to the other widgets; smoke is not. Pure
 * but for the translation.
 */
import { translate } from '@/core/util/translate';
import type { CounterTexts } from '@/widgets/families/house/shared/Counter';
import { BUILDING_PLANS, isOutdoors, roomsByPlace } from '@/widgets/families/house/shared/drawing/places';
import type { HouseRoom } from '@/widgets/families/house/shared/deviceList';
import { isDry, isMoist, urgentFirst, type BedSituation } from '@/widgets/families/house/shared/gardenSituation';
import { gardenName, soilNumber, soilState } from '@/widgets/families/house/shared/gardenTexts';
import type { House } from '@/widgets/families/house/shared/House';
import { houseMessage, listNotes, type HouseMessage } from '@/widgets/families/house/shared/houseMessages';
import type { HouseTile } from '@/widgets/families/house/shared/HouseSizeStages';
import { houseTexts } from '@/widgets/families/house/shared/houseTexts';
import { roomSituations, type RoomSituation } from '@/widgets/families/house/shared/roomSituations';
import { roomText } from '@/widgets/families/house/shared/roomTexts';
import { UNKNOWN } from '@/widgets/families/house/shared/stateLabels';
import type { WaterStatus } from '@/widgets/families/house/shared/waterStatus';
import { waterSaid } from '@/widgets/families/house/shared/waterTexts';
import type { KartenkopfChip } from '@/widgets/families/shared/Kartenkopf';

import { mowerCounter, mowerLine, mowerName, mowerViews, type MowerView } from './mowerView';
import { waterCounter, wateredBeds, waterLine, waterPlate, type WateredBed, type WaterInput } from './waterView';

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

/** What the plates can speak of. */
export type PlateTopic = 'soil' | 'water' | 'mower';

/** A bed as it is shown. */
export interface BedView {
    readonly id: string;
    readonly name: string;
    /** The id of its room. */
    readonly room: string | undefined;
    readonly dry: boolean;
    /** The bed as it is read aloud. */
    readonly says: string;
    /** What its plate says of it by what the plates speak of; nothing where there is nothing to say. */
    readonly plates: Readonly<Partial<Record<PlateTopic, PlateText>>>;
    /** Where its water stands. */
    readonly water: WaterStatus['kind'];
    /** How long it is watered (min); none where that is not told to the device, or it can not be watered. */
    readonly lasts?: number;
    /** Whether stopping its water stops that of every bed of its device. */
    readonly stopsAll: boolean;
    /** Which of the plants grows in it: it keeps them wherever it stands. */
    readonly plant: number;
}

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

const nameOf = ({ device }: BedSituation): string => gardenName(device);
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

/** Where the water of a bed stands while there is something to stop. */
const TO_STOP: readonly WaterStatus['kind'][] = ['running', 'opening', 'closing', 'unclear'];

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
    watered: readonly WateredBed[],
    { now, operated }: WaterInput,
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
    const mowing = mowerLine(mowers, operated, lang);
    const water = waterLine(watered, { now, lang });
    const withoutPoint = [...unbound.map(nameOf), ...mowing.unbound.map(mowerName)];
    const doubts = [
        ...(unreadable.length ? [translate('house_boden_unlesbar_wo', namesOf(unreadable))] : []),
        ...water.unreadable,
        ...mowing.unreadable,
        ...mowing.silent,
        ...(withoutPoint.length ? [translate('house_ohne_datenpunkt_wo', withoutPoint.join(', '))] : []),
        ...(unjudged.length ? [translate('house_ohne_schwelle_wo', namesOf(unjudged))] : []),
    ];
    const tooDry = dry.length ? [translate('house_zu_trocken_wo', namesOf(dry))] : [];
    const stuck = mowing.stuck.length
        ? [translate('house_maeher_fest_wo', mowing.stuck.map(mowerName).join(', '))]
        : [];
    const rest = [...water.goingOn, ...tooDry, ...doubts, ...mowing.goingOn];
    if (water.unclear) {
        return {
            line: [water.unclear, ...stuck, ...rest].join(' · '),
            chip: { text: translate('house_chip_ventil'), tone: 'störung' },
            tile: { value: translate('house_pruefen'), line: { text: water.unclearInShort ?? '', message: 'störung' } },
        };
    }
    if (stuck.length) {
        const [text] = stuck;
        return {
            line: [text, ...rest].join(' · '),
            chip: { text: translate('house_chip_maeher_fest'), tone: 'hinweis' },
            tile: { value: translate('house_hilfe'), line: { text, message: 'hinweis' } },
        };
    }
    if (water.chip) {
        return {
            line: rest.join(' · '),
            chip: water.chip,
            tile: { value: water.value, line: { text: water.goingOn[0] } },
        };
    }
    if (dry.length) {
        const [text] = tooDry;
        return {
            line: rest.join(' · '),
            chip: { text: translate('house_chip_trocken'), tone: 'heizt' },
            tile: { value: soilNumber(dry[0].soil, lang) ?? translate('house_chip_trocken'), line: { text } },
        };
    }
    const incompleteChip = { text: translate('house_unvollstaendig'), tone: 'hinweis' } as const;
    if (doubts.length) {
        return {
            line: rest.join(' · '),
            ...(unreadable.length + water.unreadable.length + mowing.unreadable.length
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
            ? [[translate('house_boden_alles_feucht'), ...water.off].join(' · '), ...mowing.goingOn]
            : [[...water.off, ...mowing.all].join(' · ')];
        return {
            line: said.join(' · '),
            chip: { text: translate('house_alles_gut'), tone: 'neutral' },
            tile: { value: translate('house_gut'), line: { text: said[0] } },
        };
    }
    // Nothing is measured and no mower at work: what is left is what they and the valves say, and the light outside.
    const line =
        [...water.off, ...mowing.all, ...rooms.map(({ says }) => says)].join(' · ') ||
        translate('house_keine_bodenfeuchte');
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

/**
 * What to know before the water is stopped: which beds a command reaches that stops all of its device, as long as one of
 * them is to be stopped.
 */
function stopNotes(beds: readonly BedView[], situations: readonly BedSituation[]): readonly string[] {
    const runs = new Set(beds.filter(({ water }) => TO_STOP.includes(water)).map(({ id }) => id));
    const devices = new Map<string, BedSituation[]>();
    for (const bed of situations) {
        const { stop } = bed.device;
        if (stop?.stopsAll && bed.stop && 'command' in bed.stop) {
            const key = `${stop.oid} ${JSON.stringify(stop.value)}`;
            devices.set(key, [...(devices.get(key) ?? []), bed]);
        }
    }
    return [...devices.values()]
        .filter(those => those.some(({ device }) => runs.has(device.id)))
        .map(those => translate('house_stoppt_alle', namesOf(those)));
}

/** A bed as it is shown. */
function bedView(
    bed: BedSituation,
    plant: number,
    { status, current, now, lang }: { status: WaterStatus; current: boolean; now: number; lang: string },
): BedView {
    const { device, room, start } = bed;
    const soil = current ? plateOf(bed, lang) : undefined;
    const water = current ? waterPlate(status, { now, lang }) : undefined;
    const said = current
        ? [soilSaid(bed, lang), waterSaid(status, { now, lang })].filter(Boolean).join(', ')
        : translate('house_zustand_unbekannt');
    const lasts = start && 'command' in start ? start.command.lasts : undefined;
    return {
        id: device.id,
        name: nameOf(bed),
        room: room?.id,
        dry: current && isDry(bed),
        says: `${nameOf(bed)}: ${said}`,
        plates: { ...(soil ? { soil } : {}), ...(water ? { water } : {}) },
        water: status.kind,
        ...(lasts === undefined ? {} : { lasts }),
        stopsAll: !!device.stop?.stopsAll,
        plant,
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
 * @param input - What is known of the water beyond the Lage.
 * @returns The view.
 */
export function gardenView(house: House, lang: string, input: WaterInput): GardenView {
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
    const watered = wateredBeds(garden.beds, input);
    const statusOf = new Map(watered.map(({ bed, status }) => [bed.device.id, status]));
    const beds = urgentFirst(garden.beds).map(bed =>
        bedView(bed, plantOf.get(bed.device.id) ?? 0, {
            status: statusOf.get(bed.device.id) ?? { kind: 'none' },
            current,
            now: input.now,
            lang,
        }),
    );
    const isUnclear = ({ water }: BedView): boolean => current && water === 'unclear';
    const soil = soilCounter(garden.beds, current);
    const water = waterCounter(watered, current, lang);
    const mower = mowerCounter(garden.mowers, current, lang);
    const view: GardenView = {
        ...nothing,
        ...(isThere || incomplete ? saidOf(house, rooms, watered, input, lang) : noGarden()),
        counters: [
            ...(soil ? [{ topic: 'soil' as const, ...soil }] : []),
            ...(water ? [{ topic: 'water' as const, ...water }] : []),
            ...(mower ? [{ topic: 'mower' as const, ...mower }] : []),
        ],
        notes: [...nothing.notes, ...(current ? stopNotes(beds, garden.beds) : [])],
        // A bed that is watered keeps its place: nothing moves away from under the finger that stops it.
        beds: [...beds.filter(isUnclear), ...beds.filter(bed => !isUnclear(bed))],
        mowers: mowerViews(garden.mowers, current, input.operated, lang),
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
