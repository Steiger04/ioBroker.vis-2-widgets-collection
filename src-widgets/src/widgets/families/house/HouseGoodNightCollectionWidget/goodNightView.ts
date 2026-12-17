/**
 * What the widget „Gute Nacht“ says of the house before sleep, and how full its moon is.
 *
 * @module widgets/families/house/HouseGoodNightCollectionWidget/goodNightView
 * @remarks
 * Guard rail „no false reassurance“: „Schlaf gut“ and the full moon come from `calm` of the Lage (`houseSituation`)
 * and from nothing else. What is not known keeps the moon from being full like something open does; without a
 * connection, and while there is smoke, nothing of it is lit. What a tap does is named as far as it goes: the widget can
 * not close a window, so it names the room. Where something is not known the word says that, and not how near the house
 * is to its rest, also while something is open.
 *
 * The texts of a tap come from what „Alles aus“ would do in this house, not from whether it can be operated here: the
 * preview says the same as the canvas. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import type { House } from '@/widgets/families/house/shared/House';
import { offPlan, type ActionPlan } from '@/widgets/families/house/shared/houseActions';
import { calmText, doubtfulDevices, doubtTexts, openText, placesOf } from '@/widgets/families/house/shared/houseBrief';
import { houseMessage, nothingToWatch, type HouseMessage } from '@/widgets/families/house/shared/houseMessages';
import {
    OPEN_KINDS,
    openCount,
    unreadableCount,
    type DeviceSituation,
} from '@/widgets/families/house/shared/houseSituation';
import { UNKNOWN } from '@/widgets/families/house/shared/stateLabels';
import { houseTexts } from '@/widgets/families/house/shared/houseTexts';
import { openValveTexts } from '@/widgets/families/house/shared/valveTexts';

/** The large word with its line. */
export interface GoodNightWords {
    readonly word: string;
    readonly line: string;
    /** The line where there is little room. */
    readonly short: string;
}

/** What the widget says and shows. */
export interface GoodNightView {
    /** Stands above the house and in place of the words: smoke, no house, nothing to speak of. */
    readonly message?: HouseMessage;
    readonly words?: GoodNightWords;
    /** How much of the moon is lit, from 0 to 1. */
    readonly moon: number;
    /** The moon as it is read aloud: what is still open, and that it is no moon phase. */
    readonly moonSays: string;
    /** What a tap does, in words; none while there is nothing to do. */
    readonly tapDoes?: string;
}

/** The parts of a line. */
const joined = (...parts: readonly (string | undefined)[]): string => parts.filter(Boolean).join(' · ');

/** What a tap does, as it is read aloud and as it stands in the line. */
const TAP_TEXTS = {
    both: { aloud: 'house_nacht_tut', line: 'house_nacht_tipp' },
    lights: { aloud: 'house_nacht_tut_licht', line: 'house_nacht_tipp_licht' },
    door: { aloud: 'house_nacht_tut_tuer', line: 'house_nacht_tipp_tuer' },
} as const;

/** The texts of what a tap would do: the lamps, the front door or both. */
function tapTexts(plan: ActionPlan | undefined): { readonly aloud: string; readonly line: string } | undefined {
    if (!plan) {
        return undefined;
    }
    // Nobody knows yet what becomes of one that has not answered.
    const has = (kind: string): boolean =>
        plan.targets.some(({ device }) => device.device.kind === kind && !device.pending);
    const { aloud, line } = TAP_TEXTS[!has('lock') ? 'lights' : !has('light') ? 'door' : 'both'];
    return { aloud: translate(aloud), line: translate(line) };
}

/**
 * How much of the moon is lit: the less, the more is open or not known.
 *
 * @param house - The house.
 * @returns The share; 1 only while the house is calm.
 */
function moonShare(house: House): number {
    if (house.kind !== 'list') {
        return 0;
    }
    const { calm, current, smoke, unconfirmed, incomplete, devices, garden } = house.situation;
    if (calm) {
        return 1;
    }
    const left =
        openCount(house.situation) +
        unreadableCount(house.situation) +
        unconfirmed.length +
        devices.filter(({ pending }) => pending).length +
        garden.beds.filter(({ water }) => water.kind === 'pending').length +
        (incomplete ? 1 : 0);
    if (!current || smoke.length || !left) {
        return 0;
    }
    // A sixth for each of the first five, then ever less: it never goes out while only devices are open.
    return left <= 5 ? 1 - left / 6 : 5 / (6 * left);
}

/** What is open of some devices, with where it is: „2 Fenster offen: Küche, Bad“. */
const openWhere = (some: readonly DeviceSituation[], lang: string): string =>
    joined(
        ...OPEN_KINDS.map(kind => {
            const these = some.filter(({ device }) => device.kind === kind);
            const places = placesOf(these).join(', ');
            return these.length ? [openText[kind](these.length, lang), places].filter(Boolean).join(': ') : undefined;
        }),
    );

/** The words for a house whose devices are known. */
function wordsOf(
    { situation }: Extract<House, { kind: 'list' }>,
    { plan, countdown, busy, lang }: { plan: ActionPlan | undefined; countdown: string; busy: boolean; lang: string },
): GoodNightWords {
    const { calm, current, open, unconfirmed, incomplete, loading, garden } = situation;
    const unreadable = unreadableCount(situation);
    const count = openCount(situation);
    const same = (word: string, line: string): GoodNightWords => ({ word: translate(word), line, short: line });
    if (!current) {
        return same('house_nacht_unklar', translate('house_keine_verbindung'));
    }
    if (calm) {
        return same('house_nacht_schlaf_gut', calmText(situation, lang));
    }
    const doubts = joined(...doubtTexts({ unreadable, unconfirmed: unconfirmed.length, incomplete }));
    const tap = busy ? undefined : tapTexts(plan)?.line;
    const tapShort = tap && translate('house_nacht_tipp_kurz');
    // What a tap turns off or locks is named with the tap.
    const left = openWhere(
        open.filter(one => !(tap && plan?.targets.some(({ device }) => device === one))),
        lang,
    );
    const burning = plan?.targets.some(({ device }) => device.state === 'on');
    const water = openValveTexts(garden.valves);
    // Water nobody may overlook stands first, where the line may be cut, and says more than how many are left.
    const others = !burning ? left : water.length ? undefined : translate('house_noch', String(count));
    const short = joined(...water, doubts, others, tapShort);
    // A lamp that is just being told to go out still has the time to confirm it.
    const isSilent = garden.valves.open.some(({ why }) => why === 'unclear');
    if (count && (unreadable || incomplete || isSilent || (unconfirmed.length && !busy))) {
        return {
            word: translate('house_nacht_unklar'),
            line: joined(doubts, ...water, left, tap),
            short,
        };
    }
    if (burning) {
        return {
            word: translate('house_nacht_gleich_dunkel'),
            line: joined(...water, tap) || countdown,
            short,
        };
    }
    if (count) {
        return {
            word: translate('house_nacht_fast_fertig'),
            line: joined(doubts, ...water, left, tap) || countdown,
            short: short || countdown,
        };
    }
    if (doubts) {
        return {
            word: translate('house_nacht_unklar'),
            line: joined(...doubtfulDevices(situation, lang), ...doubtTexts({ incomplete }), tap),
            short: joined(doubts, tapShort),
        };
    }
    return { ...same('house_nacht_unklar', countdown), ...(loading ? { word: UNKNOWN } : {}) };
}

/**
 * What the widget says and shows of its house.
 *
 * @param house - The house.
 * @param busy - Whether devices have been told something and are not through yet.
 * @param lang - The language.
 * @returns The view.
 */
export function goodNightView(house: House, busy: boolean, lang: string): GoodNightView {
    const message = houseMessage(house) ?? nothingToWatch(house);
    const { line } = houseTexts(house, lang);
    const plan = house.kind === 'list' ? offPlan(house, 'house') : undefined;
    const words = message
        ? undefined
        : house.kind === 'list'
          ? wordsOf(house, { plan, countdown: line, busy, lang })
          : { word: UNKNOWN, line, short: line };
    const open = house.kind === 'list' && house.situation.current ? openCount(house.situation) : 0;
    const left =
        message?.title ?? (open ? `${translate('house_noch', String(open))}: ${line}` : line || (words?.line ?? ''));
    const aloud = tapTexts(plan)?.aloud;
    return {
        ...(message ? { message } : {}),
        ...(words ? { words } : {}),
        moon: moonShare(house),
        moonSays: [left, translate('house_nacht_mond')].join('. '),
        ...(aloud ? { tapDoes: aloud } : {}),
    };
}
