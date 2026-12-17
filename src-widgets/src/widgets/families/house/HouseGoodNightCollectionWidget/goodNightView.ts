/**
 * What the widget „Gute Nacht“ says of the house before sleep, and how full its moon is.
 *
 * @module widgets/families/house/HouseGoodNightCollectionWidget/goodNightView
 * @remarks
 * Guard rail „no false reassurance“: „Schlaf gut“ and the full moon come from `calm` of the Lage (`houseSituation`)
 * and from nothing else. What is not known keeps the moon from being full like something open does; without a
 * connection, and while there is smoke, nothing of it is lit. What a tap does is named as far as it goes: the widget can
 * not close a window, so it names the room.
 *
 * The texts of a tap come from what „Alles aus“ would do in this house, not from whether it can be operated here: the
 * preview says the same as the canvas. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import { countedText } from '@/widgets/families/shared/countedText';
import type { House } from '@/widgets/families/house/shared/House';
import { offPlan, type ActionPlan } from '@/widgets/families/house/shared/houseActions';
import { openText, placesOf, unreadableCount } from '@/widgets/families/house/shared/houseBrief';
import { houseMessage, nothingToWatch, type HouseMessage } from '@/widgets/families/house/shared/houseMessages';
import { OPEN_KINDS, type DeviceSituation } from '@/widgets/families/house/shared/houseSituation';
import { UNKNOWN } from '@/widgets/families/house/shared/HouseSizeStages';
import { houseTexts } from '@/widgets/families/house/shared/houseTexts';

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

/** The texts of what a tap would do: the lamps, the front door or both. */
function tapTexts(plan: ActionPlan | undefined): { readonly aloud: string; readonly line: string } | undefined {
    if (!plan) {
        return undefined;
    }
    const has = (kind: string): boolean => plan.targets.some(({ device }) => device.device.kind === kind);
    const what = !has('lock') ? '_licht' : !has('light') ? '_tuer' : '';
    return { aloud: translate(`house_nacht_tut${what}`), line: translate(`house_nacht_tipp${what}`) };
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
    const { newer, dropped, situation } = house;
    const { calm, current, smoke, open, unreadable, devices } = situation;
    if (calm) {
        return 1;
    }
    const left =
        open.length + unreadable.length + devices.filter(({ pending }) => pending).length + (newer || dropped ? 1 : 0);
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
    { newer, dropped, situation }: Extract<House, { kind: 'list' }>,
    { plan, countdown, busy, lang }: { plan: ActionPlan | undefined; countdown: string; busy: boolean; lang: string },
): GoodNightWords {
    const { calm, current, open, unreadable, loading } = situation;
    const same = (word: string, line: string): GoodNightWords => ({ word: translate(word), line, short: line });
    if (!current) {
        return same('house_nacht_unklar', translate('house_keine_verbindung'));
    }
    if (calm) {
        return same('house_nacht_schlaf_gut', translate('house_alles_zu'));
    }
    const silent = unreadable.length;
    const incomplete = newer || dropped ? translate('house_unvollstaendig') : undefined;
    const doubts = joined(silent ? unreadableCount(silent) : undefined, incomplete);
    const tap = busy ? undefined : tapTexts(plan)?.line;
    const tapShort = tap && translate('house_nacht_tipp_kurz');
    if (plan?.targets.some(({ device }) => device.state === 'on')) {
        return {
            word: translate('house_nacht_gleich_dunkel'),
            line: tap ?? countdown,
            short: joined(doubts, translate('house_noch', String(open.length)), tapShort),
        };
    }
    if (open.length) {
        const left = openWhere(
            open.filter(one => !plan?.targets.some(({ device }) => device === one)),
            lang,
        );
        return {
            word: translate('house_nacht_fast_fertig'),
            line: joined(doubts, left, tap) || countdown,
            short: joined(doubts, left, tapShort) || countdown,
        };
    }
    if (doubts) {
        const who = silent ? countedText('house_geraete_unlesbar', silent, lang) : undefined;
        return {
            word: translate('house_nacht_unklar'),
            line: joined(who, incomplete, tap),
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
    const open = house.kind === 'list' && house.situation.current ? house.situation.open.length : 0;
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
