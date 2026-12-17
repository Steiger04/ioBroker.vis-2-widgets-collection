/**
 * What the widget „Garten“ says of the garden: the Kartenkopf's line and chip, the counters, each bed as it is read
 * aloud and on its plate, and the tile. What it says of the water comes from `waterView`, of the mowers from `mowerView`,
 * of the Regentonnen from `barrelView`.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/gardenView
 * @remarks
 * Guard rail „no false reassurance“: the Lage of the garden (`gardenSituation`) decides whether all is well; here it
 * only gets its words. Water that may be running unseen comes first, then a mower that needs somebody, then the water
 * that runs, then what is dry, then what nobody knows, each with its names; what the mowers are at stands behind it.
 * While it rains that is said first and nothing asks for water, though what is dry keeps its name. In the winter break
 * the garden rests: nothing is said of what the soil wants, but water that runs and a valve nobody can read still are.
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
import { mowerOrderText } from '@/widgets/families/house/shared/mowerTexts';
import { roomSituations, type RoomSituation } from '@/widgets/families/house/shared/roomSituations';
import { roomText } from '@/widgets/families/house/shared/roomTexts';
import { UNKNOWN } from '@/widgets/families/house/shared/stateLabels';
import { wateredBeds, type WateredBed } from '@/widgets/families/house/shared/valves';
import type { WaterStatus } from '@/widgets/families/house/shared/waterStatus';
import { waterSaid } from '@/widgets/families/house/shared/waterTexts';
import type { KartenkopfChip } from '@/widgets/families/shared/Kartenkopf';

import { barrelLine, barrelViews, withBarrels, type BarrelView } from './barrelView';
import { mowerCounter, mowerLine, mowerName, mowerViews, type MowerView } from './mowerView';
import { doubtPlate, shorterLabels, type PlateText } from './plateTexts';
import { waterCounter, waterLine, waterPlate, type WaterInput } from './waterView';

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
    /** The Regentonnen, in the order of the list. */
    readonly barrels: readonly BarrelView[];
    readonly rooms: readonly OutdoorRoom[];
    /** Whether there is a garden to draw. */
    readonly drawn: boolean;
    readonly tile: HouseTile;
}

type ListedHouse = Extract<House, { kind: 'list' }>;

const nameOf = ({ device }: BedSituation): string => gardenName(device);
const namesOf = (beds: readonly BedSituation[]): string => beds.map(nameOf).join(', ');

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
    const { incomplete, loading } = situation;
    const { beds, mowers, barrels, bar, good, current, loading: gardenLoading } = situation.garden;
    const rains = bar === 'rain';
    const unknown = (text: string, message?: 'hinweis'): HouseTile => ({
        value: UNKNOWN,
        line: { text, ...(message ? { message } : {}) },
        shorterLines: [],
    });
    if (!current) {
        const text = translate('house_chip_keine_verbindung');
        return {
            line: translate('house_keine_verbindung'),
            chip: { text, tone: 'hinweis' },
            tile: { ...unknown(text, 'hinweis'), shorterLines: [translate('house_offline')] },
        };
    }
    const { dry, unreadable, unbound, unjudged } = groupsOf(beds);
    const mowing = mowerLine(mowers, operated, lang);
    const water = waterLine(watered, { now, lang });
    const barrel = barrelLine(barrels, lang);
    const withoutPoint = [
        ...unbound.map(nameOf),
        ...mowing.unbound.map(mowerName),
        ...barrel.unbound.map(({ device }) => gardenName(device)),
    ];
    const unreadables = [
        ...(unreadable.length ? [translate('house_boden_unlesbar_wo', namesOf(unreadable))] : []),
        ...water.unreadable,
        ...mowing.unreadable,
        ...barrel.unreadable,
    ];
    const doubts =
        bar === 'winter'
            ? [...water.unreadable, ...mowing.silent]
            : [
                  ...unreadables,
                  ...mowing.silent,
                  ...(withoutPoint.length ? [translate('house_ohne_datenpunkt_wo', withoutPoint.join(', '))] : []),
                  ...(unjudged.length ? [translate('house_ohne_schwelle_wo', namesOf(unjudged))] : []),
              ];
    const incompleteChip = { text: translate('house_unvollstaendig'), tone: 'hinweis' } as const;
    /** The first of the doubts without its names. */
    const doubtInShort = [
        (bar === 'winter' ? water.unreadable : unreadables).length
            ? translate('house_nicht_lesbar')
            : mowing.silent.length
              ? mowerOrderText('silent')
              : withoutPoint.length
                ? translate('house_beet_ohne_datenpunkt')
                : incompleteChip.text,
    ];
    // The user has turned it off; that is not said where a valve leaves room for doubt.
    const turnedOff = watered.every(({ status }) => status.kind === 'off')
        ? [translate('house_wasser_abgestellt')]
        : [];
    const holds =
        bar === 'winter' ? [translate('house_winterpause'), ...turnedOff] : rains ? [translate('house_es_regnet')] : [];
    const rainChip = { text: translate('house_regen_giesst'), tone: 'neutral' } as const;
    const tooDry = dry.length && bar !== 'winter' ? [translate('house_zu_trocken_wo', namesOf(dry))] : [];
    const stuck = mowing.stuck.length
        ? [translate('house_maeher_fest_wo', mowing.stuck.map(mowerName).join(', '))]
        : [];
    const [tooLong] = water.tooLong;
    const rest = [...water.goingOn, ...holds, ...tooDry, ...doubts, ...mowing.goingOn];
    if (water.unclear) {
        return {
            line: [water.unclear, ...water.tooLong, ...stuck, ...rest].join(' · '),
            chip: { text: translate('house_chip_ventil'), tone: 'störung' },
            tile: {
                value: translate('house_pruefen'),
                line: { text: water.unclearInShort ?? '', message: 'störung' },
                // It is the valve nobody knows of: that stays, in whatever few words.
                shorterLines: [translate('house_ventil_unklar'), `${translate('house_setup_valve')} ?`],
            },
        };
    }
    if (tooLong) {
        return {
            line: [tooLong, ...stuck, ...rest].join(' · '),
            chip: { text: translate('house_chip_zu_lange'), tone: 'hinweis' },
            tile: {
                value: translate('house_chip_laeuft'),
                line: { text: tooLong, message: 'hinweis' },
                shorterLines: [translate('house_chip_zu_lange'), translate('house_zu_lange')],
            },
        };
    }
    if (stuck.length) {
        const [text] = stuck;
        return {
            line: [text, ...rest].join(' · '),
            chip: { text: translate('house_chip_maeher_fest'), tone: 'hinweis' },
            tile: {
                value: translate('house_hilfe'),
                line: { text, message: 'hinweis' },
                shorterLines: [translate('house_chip_maeher_fest'), translate('house_maeher_steckt_fest')],
            },
        };
    }
    if (water.chip) {
        return {
            line: rest.join(' · '),
            chip: water.chip,
            tile: {
                value: water.value,
                line: { text: water.goingOn[0] },
                shorterLines: water.goingOnInShort,
            },
        };
    }
    if (bar === 'winter') {
        return {
            line: rest.join(' · '),
            chip: { text: holds[0], tone: 'neutral' },
            tile: {
                value: translate('house_pause'),
                line: { text: turnedOff[0] ?? doubts[0] ?? holds[0] },
                shorterLines: turnedOff.length || !doubts.length ? [] : doubtInShort,
            },
        };
    }
    if (dry.length && !(rains && doubts.length)) {
        const [text] = tooDry;
        return {
            line: rest.join(' · '),
            chip: rains ? rainChip : { text: translate('house_chip_trocken'), tone: 'heizt' },
            tile: {
                value: rains
                    ? translate('house_regen')
                    : (soilNumber(dry[0].soil, lang) ?? translate('house_chip_trocken')),
                line: { text },
                shorterLines: [translate('house_chip_trocken')],
            },
        };
    }
    if (doubts.length) {
        return {
            line: rest.join(' · '),
            ...(unreadables.length
                ? { chip: { text: translate('house_nicht_lesbar'), tone: 'hinweis' } }
                : incomplete
                  ? { chip: incompleteChip }
                  : rains
                    ? { chip: rainChip }
                    : {}),
            tile: {
                ...unknown(doubts[0], 'hinweis'),
                shorterLines: doubtInShort,
            },
        };
    }
    if (gardenLoading || loading) {
        const text = translate('house_wird_gelesen');
        return { line: text, tile: unknown(text) };
    }
    if (incomplete) {
        return {
            line: [...holds, ...mowing.goingOn].join(' · '),
            chip: incompleteChip,
            tile: unknown(incompleteChip.text, 'hinweis'),
        };
    }
    if (good) {
        // With no soil to speak of it is the mowers that say so.
        const said = beds.some(isMoist)
            ? [[translate('house_boden_alles_feucht'), ...water.off].join(' · '), ...mowing.goingOn]
            : [[...water.off, ...mowing.all, ...barrel.all].join(' · ')];
        return {
            line: [...holds, ...said].join(' · '),
            chip: rains ? rainChip : { text: translate('house_alles_gut'), tone: 'neutral' },
            tile: {
                value: translate('house_gut'),
                line: { text: said[0] },
                shorterLines: beds.some(isMoist)
                    ? [
                          translate('house_boden_alles_feucht'),
                          translate('house_boden_ist', translate('house_boden_feucht_kurz')),
                      ]
                    : water.off.length
                      ? water.off
                      : mowing.allInShort,
            },
        };
    }
    // Nothing is measured and no mower at work: what is left is what they, the valves and the Regentonnen say, and the
    // light outside.
    const line =
        [...holds, ...water.off, ...mowing.all, ...barrel.all, ...rooms.map(({ says }) => says)].join(' · ') ||
        translate('house_keine_bodenfeuchte');
    return {
        line,
        ...(rains ? { chip: rainChip } : {}),
        tile:
            barrel.levels !== undefined && !beds.length && !mowers.length
                ? { value: barrel.levels, line: { text: barrels.map(({ device }) => gardenName(device)).join(', ') } }
                : {
                      ...unknown(line),
                      shorterLines: mowers.length
                          ? mowing.allInShort
                          : [rooms.map(({ room }) => room.name).join(', ')].filter(Boolean),
                  },
    };
}

/** The counter „Boden“; none where no bed has a moisture. */
function soilCounter(beds: readonly BedSituation[], current: boolean, resting: boolean): CounterTexts | undefined {
    const { dry, unreadable, unbound, unjudged, measured } = groupsOf(beds);
    if (!measured.length) {
        return undefined;
    }
    const name = translate('house_boden');
    const doubt = unreadable.length ? translate('house_n_nicht_lesbar', String(unreadable.length)) : undefined;
    const unsure = current && unreadable.length + unbound.length + unjudged.length > 0;
    const isMoist = measured.every(({ soil }) => 'dry' in soil && soil.dry === false);
    const [value, short] = !current
        ? [UNKNOWN, UNKNOWN]
        : resting
          ? [translate('house_ruht'), translate('house_ruht')]
          : dry.length
            ? [translate('house_n_trocken', String(dry.length)), translate('house_n_trocken', String(dry.length))]
            : isMoist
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
        ...(isThere || incomplete ? saidOf(house, rooms, watered, input, lang) : noGarden()),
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
