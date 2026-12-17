/**
 * What the widget „Garten“ shows of the garden: the counters, each bed as it is read aloud and on its plate, and the
 * notes. What the garden says as a whole comes from `gardenSaid`, what is said of the water from `waterView`, of the
 * mowers from `mowerView`, of the Regentonnen from `barrelView`.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/gardenView
 * @remarks
 * Guard rail „no false reassurance“: the Lage of the garden (`gardenSituation`) decides whether all is well; here it
 * only gets its words. While it rains nothing asks for water, though what is dry keeps its name. In the winter break the
 * garden rests: nothing is said of what the soil wants, but water that runs and a valve nobody can read still are. What
 * speaks of the house alone, such as a lock that is to be checked, is left to the other widgets; smoke is not. Pure but
 * for the translation.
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
import { wateredBeds, type WateredBed } from '@/widgets/families/house/shared/valves';
import type { WaterStatus } from '@/widgets/families/house/shared/waterStatus';
import { waterSaid } from '@/widgets/families/house/shared/waterTexts';

import { barrelViews, withBarrels, type BarrelView } from './barrelView';
import { gardenSaid, groupsOf, nameOf, namesOf, type GardenSaid } from './gardenSaid';
import { mowerCounter, mowerViews, type MowerView } from './mowerView';
import { doubtPlate, shorterLabels, type PlateText } from './plateTexts';
import { waterCounter, waterPlate, type WaterInput } from './waterView';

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
    /** Whether somebody has to look after its water: the valve does not answer, or it runs too long. */
    readonly alarm: boolean;
    /** How long it is watered (min); none where that is not told to the device, or it can not be watered. */
    readonly lasts?: number;
    /** Whether it could be watered, but for what keeps all of them from it and where its water stands. */
    readonly hasStart: boolean;
    /** Whether stopping its water stops that of every bed of its device. */
    readonly stopsAll: boolean;
    /** Which of the plants grows in it: it keeps them wherever it stands. */
    readonly plant: number;
}

/** What the widget says. */
export interface GardenView extends GardenSaid {
    readonly message?: HouseMessage;
    /** What is to know of the list itself. */
    readonly notes: readonly string[];
    /** What there is to count, in the order it is shown. */
    readonly counters: readonly (CounterTexts & { readonly topic: PlateTopic })[];
    /** The beds, the urgent ones first. */
    readonly beds: readonly BedView[];
    /** The mowers, in the order of the list. */
    readonly mowers: readonly MowerView[];
    /** The Regentonnen, in the order of the list. */
    readonly barrels: readonly BarrelView[];
    readonly rooms: readonly OutdoorRoom[];
    /** Whether there is a garden to draw. */
    readonly drawn: boolean;
}

type ListedHouse = Extract<House, { kind: 'list' }>;

/** The soil of a bed on its plate; one that rests wants no water, whatever it says. */
function plateOf({ soil }: BedSituation, resting: boolean, lang: string): PlateText | undefined {
    switch (soil.kind) {
        case 'number': {
            const text = soilNumber(soil, lang) ?? '';
            return soil.dry && !resting
                ? { texts: [`${text} ${translate('house_boden_trocken')}`, text], tone: 'dry' }
                : { texts: [text], tone: 'quiet' };
        }
        case 'rated':
            return {
                texts: [soilState(soil) ?? '', ...(soil.dry ? [] : [translate('house_boden_feucht_kurz')])],
                tone: soil.dry && !resting ? 'dry' : 'quiet',
            };
        case 'unreadable':
        case 'unbound':
            return doubtPlate(soil.kind);
        default:
            return undefined;
    }
}

/** The soil of a bed as it is read aloud, with the same as on its plate. */
function soilSaid({ soil }: BedSituation, resting: boolean, lang: string): string {
    switch (soil.kind) {
        case 'number':
            return [
                translate('house_bodenfeuchte', soilNumber(soil, lang) ?? ''),
                resting ? undefined : soilState(soil),
            ]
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
const TO_STOP: readonly WaterStatus['kind'][] = ['running', 'opening', 'closing', 'waiting', 'unclear'];

/** The counter „Boden“; none where no bed has a moisture. */
function soilCounter(beds: readonly BedSituation[], current: boolean, resting: boolean): CounterTexts | undefined {
    const { dry, unreadable, unbound, unjudged, measured } = groupsOf(beds);
    if (!measured.length) {
        return undefined;
    }
    const name = translate('house_boden');
    const doubt = unreadable.length ? translate('house_n_nicht_lesbar', String(unreadable.length)) : undefined;
    const unsure = current && unreadable.length + unbound.length + unjudged.length > 0;
    const [value, short] = !current
        ? [UNKNOWN, UNKNOWN]
        : resting
          ? [translate('house_ruht'), translate('house_ruht')]
          : dry.length
            ? [translate('house_n_trocken', String(dry.length)), translate('house_n_trocken', String(dry.length))]
            : measured.every(isMoist)
              ? [translate('house_boden_feucht'), translate('house_boden_feucht_kurz')]
              : [UNKNOWN, UNKNOWN];
    return {
        name,
        label: [name, ...(current && doubt ? [doubt] : [])].join(' · '),
        shorterLabels: shorterLabels(name, [], unsure),
        value,
        short,
        unsure,
    };
}

/**
 * What to know before the water is stopped, as long as there is any to stop: which valves somebody has to go to because
 * their command can not be given, and which beds a command reaches that stops all of its device.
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
    const barred = situations.filter(
        ({ device, stop }) => runs.has(device.id) && stop && 'lacks' in stop && stop.lacks !== 'pending',
    );
    return [
        ...(barred.length ? [translate('house_stoppt_nicht_wo', namesOf(barred))] : []),
        ...[...devices.values()]
            .filter(those => those.some(({ device }) => runs.has(device.id)))
            .map(those => translate('house_stoppt_alle', namesOf(those))),
    ];
}

/** A bed as it is shown. */
function bedView(
    bed: BedSituation,
    plant: number,
    {
        watered,
        current,
        resting,
        now,
        lang,
    }: { watered: Omit<WateredBed, 'bed'>; current: boolean; resting: boolean; now: number; lang: string },
): BedView {
    const { device, room, start } = bed;
    const { status, tooLong } = watered;
    const soil = current ? plateOf(bed, resting, lang) : undefined;
    const water = current ? waterPlate(watered, { now, lang }) : undefined;
    const said = current
        ? [
              soilSaid(bed, resting, lang),
              waterSaid(status, { now, lang }),
              ...(tooLong ? [translate('house_zu_lange')] : []),
          ]
              .filter(Boolean)
              .join(', ')
        : translate('house_zustand_unbekannt');
    const lasts = start && 'command' in start ? start.command.lasts : undefined;
    return {
        id: device.id,
        name: nameOf(bed),
        room: room?.id,
        dry: current && !resting && isDry(bed),
        says: `${nameOf(bed)}: ${said}`,
        plates: { ...(soil ? { soil } : {}), ...(water ? { water } : {}) },
        water: status.kind,
        alarm: current && (status.kind === 'unclear' || tooLong),
        ...(lasts === undefined ? {} : { lasts }),
        hasStart: !!start && 'command' in start,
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
        tile: { value: UNKNOWN, line: { text: title }, shorterLines: [translate('house_kein_garten_kurz')] },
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
    const nothing = {
        notes: listNotes(house, lang),
        counters: [],
        beds: [],
        mowers: [],
        barrels: [],
        rooms: [],
        drawn: false,
    };
    if (house.kind === 'missing') {
        return { ...nothing, ...noGarden() };
    }
    if (house.kind !== 'list') {
        const { line, chip, message } = houseTexts(house, lang);
        const tile: HouseTile = {
            value: UNKNOWN,
            line: { text: line, ...(chip?.tone === 'hinweis' ? { message: 'hinweis' } : {}) },
            shorterLines: [],
        };
        return { ...nothing, line, ...(chip && { chip }), ...(message && { message }), tile };
    }
    const { situation } = house;
    const { garden, incomplete, smoke } = situation;
    const { current } = garden;
    const rooms = outdoorRoomsOf(house, lang);
    const isThere = garden.total > 0 || rooms.length > 0;
    const plantOf = new Map(garden.beds.map(({ device }, index) => [device.id, index]));
    const watered = wateredBeds(garden, input.operated);
    const wateredOf = new Map(watered.map(one => [one.bed.device.id, one]));
    const resting = garden.bar === 'winter';
    const beds = (resting ? garden.beds : urgentFirst(garden.beds)).map(bed =>
        bedView(bed, plantOf.get(bed.device.id) ?? 0, {
            watered: wateredOf.get(bed.device.id) ?? { status: { kind: 'none' }, tooLong: false },
            current,
            resting,
            now: input.now,
            lang,
        }),
    );
    /** A valve that does not answer goes before one that is open for too long. */
    const rankOf = ({ alarm, water }: BedView): number => (!alarm ? 2 : water === 'unclear' ? 0 : 1);
    const soil = soilCounter(garden.beds, current, resting);
    const water = withBarrels(waterCounter(watered, current, lang), garden.barrels, current, lang);
    const mower = mowerCounter(garden.mowers, current, lang);
    const view: GardenView = {
        ...nothing,
        ...(isThere || incomplete
            ? gardenSaid({
                  garden,
                  incomplete,
                  loading: situation.loading,
                  rooms: rooms.map(({ room, says }) => ({ name: room.name, says })),
                  watered,
                  water: input,
                  lang,
              })
            : noGarden()),
        counters: [
            ...(soil ? [{ topic: 'soil' as const, ...soil }] : []),
            ...(water ? [{ topic: 'water' as const, ...water }] : []),
            ...(mower ? [{ topic: 'mower' as const, ...mower }] : []),
        ],
        notes: [...nothing.notes, ...(current ? stopNotes(beds, garden.beds) : [])],
        // A bed that is watered keeps its place: nothing moves away from under the finger that stops it.
        beds: [...beds].sort((one, other) => rankOf(one) - rankOf(other)),
        mowers: mowerViews(garden.mowers, current, input.operated, lang),
        barrels: barrelViews(garden.barrels, current, lang),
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
