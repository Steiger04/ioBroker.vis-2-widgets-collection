/**
 * What the garden says of itself as a whole: the Kartenkopf's line and chip, and the tile.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/gardenSaid
 * @remarks
 * Guard rail „no false reassurance“: first it is gathered what there is to say ({@link factsOf}), then the first of
 * {@link RULES} that has something to say names the chip and the tile. What is more urgent stands first: water that may
 * be running unseen, water that runs too long, a mower that needs somebody, the water that runs, then what is dry, then
 * what nobody knows; that all is well comes only after them. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import {
    isDry,
    isMoist,
    type BedSituation,
    type GardenSituation,
} from '@/widgets/families/house/shared/gardenSituation';
import { gardenName, soilNumber } from '@/widgets/families/house/shared/gardenTexts';
import type { HouseTile } from '@/widgets/families/house/shared/HouseSizeStages';
import { mowerOrderText } from '@/widgets/families/house/shared/mowerTexts';
import { UNKNOWN } from '@/widgets/families/house/shared/stateLabels';
import type { WateredBed } from '@/widgets/families/house/shared/valves';
import type { KartenkopfChip } from '@/widgets/families/shared/Kartenkopf';

import { barrelLine, type BarrelLine } from './barrelView';
import { mowerLine, type MowerLine } from './mowerView';
import { waterLine, type WaterInput, type WaterLine } from './waterView';

/** What the garden says as a whole. */
export interface GardenSaid {
    /** The Kartenkopf's second line; empty while there is nothing to say. */
    readonly line: string;
    readonly chip?: KartenkopfChip;
    readonly tile: HouseTile;
}

/** What it is said of. */
interface GardenSaidInput {
    readonly garden: GardenSituation;
    /** Whether something of the house can not be told. */
    readonly incomplete: boolean;
    /** Whether the house is still being read. */
    readonly loading: boolean;
    /** The places outside: what they are called, and what they say. */
    readonly rooms: readonly { readonly name: string; readonly says: string }[];
    readonly watered: readonly WateredBed[];
    readonly water: WaterInput;
    readonly lang: string;
}

/** A bed by its name. */
export const nameOf = ({ device }: BedSituation): string => gardenName(device);

/** The names of beds, one after the other. */
export const namesOf = (beds: readonly BedSituation[]): string => beds.map(nameOf).join(', ');

/** The beds by what is to be said of their soil. */
type BedGroups = Record<'dry' | 'unreadable' | 'unbound' | 'unjudged' | 'measured', readonly BedSituation[]>;

/**
 * The beds by what is to be said of their soil.
 *
 * @param beds - The beds.
 * @returns Those that are dry, that can not be read, that have lost their data point, that nothing judges, and all that
 * have a moisture.
 */
export const groupsOf = (beds: readonly BedSituation[]): BedGroups => ({
    dry: beds.filter(isDry),
    unreadable: beds.filter(({ soil }) => soil.kind === 'unreadable'),
    unbound: beds.filter(({ soil }) => soil.kind === 'unbound'),
    unjudged: beds.filter(({ soil }) => soil.kind === 'number' && soil.dry === undefined),
    measured: beds.filter(({ device }) => device.moisture),
});

/** What nobody knows of the garden, each with its names. */
interface Doubts {
    readonly all: readonly string[];
    /** Whether something can not be read, though its data point is there. */
    readonly hasUnreadable: boolean;
    /** The first of them without its names. */
    readonly inShort: string;
}

/** What there is to say, in words, before it is chosen. */
interface Facts extends GardenSaidInput {
    readonly rains: boolean;
    readonly rests: boolean;
    readonly waterSays: WaterLine;
    readonly mowing: MowerLine;
    readonly barrel: BarrelLine;
    readonly dry: readonly BedSituation[];
    /** Which beds are dry; nothing in the winter break. */
    readonly tooDry: readonly string[];
    readonly doubts: Doubts;
    /** The winter break or the rain. */
    readonly holds: readonly string[];
    /** That the user has turned the water off: in the winter break with every valve shut. */
    readonly turnedOff: readonly string[];
    /** Which mowers are stuck. */
    readonly stuck: readonly string[];
    /** What stands behind what is most urgent. */
    readonly rest: readonly string[];
}

const join = (...parts: readonly (readonly string[])[]): string => parts.flat().join(' · ');

const incompleteChip = (): KartenkopfChip => ({ text: translate('house_unvollstaendig'), tone: 'hinweis' });
const rainChip = (): KartenkopfChip => ({ text: translate('house_regen_giesst'), tone: 'neutral' });

/** The tile that knows nothing. */
const unknownTile = (text: string, message?: 'hinweis', shorterLines: readonly string[] = []): HouseTile => ({
    value: UNKNOWN,
    line: { text, ...(message ? { message } : {}) },
    shorterLines,
});

/** What nobody knows; in the winter break only what has to do with a valve or a mower that went its own way. */
function doubtsOf(
    beds: BedGroups,
    { water, mowing, barrel, rests }: { water: WaterLine; mowing: MowerLine; barrel: BarrelLine; rests: boolean },
): Doubts {
    const unreadable = rests
        ? water.unreadable
        : [
              ...(beds.unreadable.length ? [translate('house_boden_unlesbar_wo', namesOf(beds.unreadable))] : []),
              ...water.unreadable,
              ...mowing.unreadable,
              ...barrel.unreadable,
          ];
    const withoutPoint = rests
        ? []
        : [
              ...beds.unbound.map(nameOf),
              ...mowing.unbound.map(({ device }) => gardenName(device)),
              ...barrel.unbound.map(({ device }) => gardenName(device)),
          ];
    const unjudged = rests ? [] : beds.unjudged;
    return {
        all: [
            ...unreadable,
            ...mowing.silent,
            ...(withoutPoint.length ? [translate('house_ohne_datenpunkt_wo', withoutPoint.join(', '))] : []),
            ...(unjudged.length ? [translate('house_ohne_schwelle_wo', namesOf(unjudged))] : []),
        ],
        hasUnreadable: unreadable.length > 0,
        inShort: unreadable.length
            ? translate('house_nicht_lesbar')
            : mowing.silent.length
              ? mowerOrderText('silent')
              : withoutPoint.length
                ? translate('house_beet_ohne_datenpunkt')
                : translate('house_unvollstaendig'),
    };
}

/** Gathers what there is to say. */
function factsOf(input: GardenSaidInput): Facts {
    const { garden, watered, water, lang } = input;
    const rains = garden.bar === 'rain';
    const rests = garden.bar === 'winter';
    const beds = groupsOf(garden.beds);
    const waterSays = waterLine(watered, { now: water.now, lang });
    const mowing = mowerLine(garden.mowers, water.operated, lang);
    const barrel = barrelLine(garden.barrels, lang);
    const doubts = doubtsOf(beds, { water: waterSays, mowing, barrel, rests });
    // The user has turned it off; that is not said where a valve leaves room for doubt.
    const turnedOff =
        rests && watered.every(({ status }) => status.kind === 'off') ? [translate('house_wasser_abgestellt')] : [];
    const holds = rests ? [translate('house_winterpause'), ...turnedOff] : rains ? [translate('house_es_regnet')] : [];
    const tooDry = beds.dry.length && !rests ? [translate('house_zu_trocken_wo', namesOf(beds.dry))] : [];
    const stuck = mowing.stuck.map(({ device }) => gardenName(device)).join(', ');
    return {
        ...input,
        rains,
        rests,
        waterSays,
        mowing,
        barrel,
        dry: beds.dry,
        tooDry,
        doubts,
        holds,
        turnedOff,
        stuck: mowing.stuck.length ? [translate('house_maeher_fest_wo', stuck)] : [],
        rest: [...waterSays.goingOn, ...holds, ...tooDry, ...doubts.all, ...mowing.goingOn],
    };
}

/** One thing the garden can stand for; nothing where that is not how it is. */
type Rule = (facts: Facts) => GardenSaid | undefined;

/** A valve does not answer: nobody knows whether water runs. */
const unclearValve: Rule = ({ waterSays: { unclear, unclearInShort, tooLong }, stuck, rest }) =>
    unclear
        ? {
              line: join([unclear], tooLong, stuck, rest),
              chip: { text: translate('house_chip_ventil'), tone: 'störung' },
              tile: {
                  value: translate('house_pruefen'),
                  line: { text: unclearInShort ?? '', message: 'störung' },
                  // It is the valve nobody knows of: that stays, in whatever few words.
                  shorterLines: [translate('house_ventil_unklar'), `${translate('house_setup_valve')} ?`],
              },
          }
        : undefined;

/** Water runs longer than it should. */
const tooLongOpen: Rule = ({ waterSays: { tooLong }, stuck, rest }) =>
    tooLong.length
        ? {
              line: join(tooLong, stuck, rest),
              chip: { text: translate('house_chip_zu_lange'), tone: 'hinweis' },
              tile: {
                  value: translate('house_chip_laeuft'),
                  line: { text: tooLong[0], message: 'hinweis' },
                  shorterLines: [translate('house_chip_zu_lange'), translate('house_zu_lange')],
              },
          }
        : undefined;

/** A mower waits for somebody. */
const stuckMower: Rule = ({ stuck, rest }) =>
    stuck.length
        ? {
              line: join(stuck, rest),
              chip: { text: translate('house_chip_maeher_fest'), tone: 'hinweis' },
              tile: {
                  value: translate('house_hilfe'),
                  line: { text: stuck[0], message: 'hinweis' },
                  shorterLines: [translate('house_chip_maeher_fest'), translate('house_maeher_steckt_fest')],
              },
          }
        : undefined;

/** Water runs, or is about to. */
const waterGoingOn: Rule = ({ waterSays: { chip, value, goingOn, goingOnInShort }, rest }) =>
    chip
        ? { line: join(rest), chip, tile: { value, line: { text: goingOn[0] }, shorterLines: goingOnInShort } }
        : undefined;

/** The winter break: the garden rests. */
const winterBreak: Rule = ({ rests, holds, turnedOff, doubts, rest }) =>
    rests
        ? {
              line: join(rest),
              chip: { text: holds[0], tone: 'neutral' },
              tile: {
                  value: translate('house_pause'),
                  line: { text: turnedOff[0] ?? doubts.all[0] ?? holds[0] },
                  shorterLines: turnedOff.length || !doubts.all.length ? [] : [doubts.inShort],
              },
          }
        : undefined;

/** Beds are dry. While it rains nothing asks for water, and what nobody knows goes first. */
const dryBeds: Rule = ({ dry, tooDry, rains, doubts, rest, lang }) =>
    dry.length && !(rains && doubts.all.length)
        ? {
              line: join(rest),
              chip: rains ? rainChip() : { text: translate('house_chip_trocken'), tone: 'heizt' },
              tile: {
                  value: rains
                      ? translate('house_regen')
                      : (soilNumber(dry[0].soil, lang) ?? translate('house_chip_trocken')),
                  line: { text: tooDry[0] },
                  shorterLines: [translate('house_chip_trocken')],
              },
          }
        : undefined;

/** The chip over what nobody knows; none where the line alone says it. */
function doubtChip({ doubts, incomplete, rains }: Facts): KartenkopfChip | undefined {
    if (doubts.hasUnreadable) {
        return { text: translate('house_nicht_lesbar'), tone: 'hinweis' };
    }
    return incomplete ? incompleteChip() : rains ? rainChip() : undefined;
}

/** Something can not be told. */
const unknown: Rule = facts => {
    const { doubts, rest } = facts;
    const chip = doubtChip(facts);
    return doubts.all.length
        ? {
              line: join(rest),
              ...(chip ? { chip } : {}),
              tile: unknownTile(doubts.all[0], 'hinweis', [doubts.inShort]),
          }
        : undefined;
};

/** It is still being read. */
const beingRead: Rule = ({ garden, loading }) => {
    const text = translate('house_wird_gelesen');
    return garden.loading || loading ? { line: text, tile: unknownTile(text) } : undefined;
};

/** Something else of the house can not be told. */
const incompleteHouse: Rule = ({ incomplete, holds, mowing }) =>
    incomplete
        ? {
              line: join(holds, mowing.goingOn),
              chip: incompleteChip(),
              tile: unknownTile(translate('house_unvollstaendig'), 'hinweis'),
          }
        : undefined;

/** All is well. With no soil to speak of it is the mowers that say so. */
const allWell: Rule = ({ garden, holds, waterSays, mowing, barrel, rains }) => {
    if (!garden.good) {
        return undefined;
    }
    const moist = garden.beds.some(isMoist);
    const said = moist
        ? join([translate('house_boden_alles_feucht')], waterSays.off)
        : join(waterSays.off, mowing.all, barrel.all);
    const inShort = moist
        ? [translate('house_boden_alles_feucht'), translate('house_boden_ist', translate('house_boden_feucht_kurz'))]
        : waterSays.off.length
          ? waterSays.off
          : mowing.allInShort;
    return {
        line: join(holds, [said], moist ? mowing.goingOn : []),
        chip: rains ? rainChip() : { text: translate('house_alles_gut'), tone: 'neutral' },
        tile: { value: translate('house_gut'), line: { text: said }, shorterLines: inShort },
    };
};

/**
 * Nothing is measured and no mower at work: what is left is what they, the valves and the Regentonnen say, and the
 * light outside.
 */
function whatIsLeft({ garden, holds, waterSays, mowing, barrel, rooms, rains }: Facts): GardenSaid {
    const { beds, mowers, barrels } = garden;
    const line =
        join(
            holds,
            waterSays.off,
            mowing.all,
            barrel.all,
            rooms.map(({ says }) => says),
        ) || translate('house_keine_bodenfeuchte');
    const inShort = mowers.length ? mowing.allInShort : [rooms.map(({ name }) => name).join(', ')].filter(Boolean);
    return {
        line,
        ...(rains ? { chip: rainChip() } : {}),
        tile:
            barrel.levels !== undefined && !beds.length && !mowers.length
                ? { value: barrel.levels, line: { text: barrels.map(({ device }) => gardenName(device)).join(', ') } }
                : unknownTile(line, undefined, inShort),
    };
}

/** What the garden can stand for, what is more urgent first. */
const RULES: readonly Rule[] = [
    unclearValve,
    tooLongOpen,
    stuckMower,
    waterGoingOn,
    winterBreak,
    dryBeds,
    unknown,
    beingRead,
    incompleteHouse,
    allWell,
];

/** What it says without a connection: nothing that is known still counts. */
function disconnected(): GardenSaid {
    const text = translate('house_chip_keine_verbindung');
    return {
        line: translate('house_keine_verbindung'),
        chip: { text, tone: 'hinweis' },
        tile: unknownTile(text, 'hinweis', [translate('house_offline')]),
    };
}

/**
 * What the garden says as a whole.
 *
 * @param input - What it is said of.
 * @returns The line, the chip and the tile.
 */
export function gardenSaid(input: GardenSaidInput): GardenSaid {
    if (!input.garden.current) {
        return disconnected();
    }
    const facts = factsOf(input);
    for (const rule of RULES) {
        const said = rule(facts);
        if (said) {
            return said;
        }
    }
    return whatIsLeft(facts);
}
