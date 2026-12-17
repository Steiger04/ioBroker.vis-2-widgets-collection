/**
 * What the widget „Garten“ says of the water: on the plate of a bed, in its counter, and what the line takes from it.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/waterView
 * @remarks
 * Guard rail „water is never glossed over“: that it is off is said of all valves or of none, and only where each has
 * reported so. How long it runs is the longest the devices say, and nothing as soon as one of them does not. Pure but for
 * the translation.
 */
import { translate } from '@/core/util/translate';
import { countedText } from '@/widgets/families/shared/countedText';
import { formatSince } from '@/widgets/families/shared/momentText';
import type { KartenkopfChip } from '@/widgets/families/shared/Kartenkopf';
import type { CounterTexts } from '@/widgets/families/house/shared/Counter';
import type { HouseTile } from '@/widgets/families/house/shared/HouseSizeStages';
import { UNKNOWN } from '@/widgets/families/house/shared/stateLabels';
import type { WateredBed } from '@/widgets/families/house/shared/valves';
import type { OperatedWater, WaterStatus } from '@/widgets/families/house/shared/waterStatus';
import {
    minutesLeft,
    ofKind,
    runningSince,
    waterParts,
    waterText,
    type Said,
    type WaterParts,
} from '@/widgets/families/house/shared/waterTexts';
import { doubtPlate, shorterLabels, type PlateText } from './plateTexts';

/** What the water is told from beyond the Lage. */
export interface WaterInput {
    /** Where operating the garden stands. */
    readonly operated: OperatedWater;
    /** The current time (ms). */
    readonly now: number;
}

/** What `waterText` says, in fewer words: „12 min“, „seit 22:06“. */
function inFewerWords(status: WaterStatus, { now, lang }: Said): readonly string[] {
    if (status.kind === 'unclear') {
        return [translate('house_unklar')];
    }
    if (status.kind !== 'running') {
        return [];
    }
    const left = minutesLeft(status.water);
    if (left !== undefined) {
        return [translate('house_min', String(left))];
    }
    const since = runningSince(status.water, now);
    return [
        ...(since === undefined ? [] : [translate('house_spur_seit', formatSince(since, now, lang))]),
        translate('house_laeuft'),
    ];
}

/**
 * The water of a bed on its plate.
 *
 * @param watered - The bed.
 * @param watered.status - Where its water stands.
 * @param watered.tooLong - Whether it runs too long.
 * @param said - When it is, and the language.
 * @returns The plate; `undefined` where there is nothing to say of it.
 */
export function waterPlate({ status, tooLong }: Omit<WateredBed, 'bed'>, said: Said): PlateText | undefined {
    if (tooLong) {
        return { texts: [translate('house_laeuft_zu_lange'), translate('house_zu_lange')], tone: 'alarm' };
    }
    if (status.kind === 'unreadable') {
        return doubtPlate('unreadable');
    }
    const text = waterText(status, said);
    return text === undefined
        ? undefined
        : { texts: [text, ...inFewerWords(status, said)], tone: status.kind === 'unclear' ? 'alarm' : 'quiet' };
}

/** How long the water runs at the most (min); `undefined` as soon as one of the devices does not say. */
function longest(running: readonly WateredBed[]): number | undefined {
    const minutes = running.map(({ status }) => (status.kind === 'running' ? minutesLeft(status.water) : undefined));
    return minutes.length && minutes.every(one => one !== undefined) ? Math.max(...minutes) : undefined;
}

/**
 * The counter „Wasser“.
 *
 * @param beds - The beds that have water.
 * @param current - Whether what is known of them is of now.
 * @param lang - The language.
 * @returns The counter; none without a valve.
 */
export function waterCounter(beds: readonly WateredBed[], current: boolean, lang: string): CounterTexts | undefined {
    if (!beds.length) {
        return undefined;
    }
    const name = translate('house_wasser');
    if (!current) {
        return { name, label: name, value: UNKNOWN, short: UNKNOWN, unsure: false };
    }
    const running = ofKind(beds, 'running');
    const unreadable = ofKind(beds, 'unreadable').length;
    const left = longest(running);
    const has = (kind: WaterStatus['kind']): boolean => ofKind(beds, kind).length > 0;
    const word = (text: string): { value: string; short: string } => ({ value: text, short: text });
    const tooLong = beds.some(one => one.tooLong);
    const says = has('unclear')
        ? word(translate('house_unklar'))
        : tooLong
          ? word(translate('house_zu_lange'))
          : running.length
            ? left === undefined
                ? word(translate('house_laeuft'))
                : { value: translate('house_noch_min', String(left)), short: translate('house_min', String(left)) }
            : has('opening')
              ? word(translate('house_oeffnet'))
              : has('closing')
                ? word(translate('house_schliesst'))
                : has('waiting')
                  ? word(translate('house_wartet'))
                  : beds.every(({ status }) => status.kind === 'off')
                    ? word(translate('house_wasser_aus_kurz'))
                    : word(UNKNOWN);
    const unsure = has('unclear') || unreadable > 0;
    const doubts = unreadable ? [translate('house_n_nicht_lesbar', String(unreadable))] : [];
    return {
        name,
        label: [
            name,
            ...(running.length > 1 ? [countedText('house_beete', running.length, lang)] : []),
            ...doubts,
        ].join(' · '),
        shorterLabels: shorterLabels(name, doubts, unsure),
        ...says,
        unsure,
    };
}

/** What the line, the chip and the tile take from the water. */
export interface WaterLine extends WaterParts {
    /** The chip and the main value of the tile while something goes on. */
    readonly chip: KartenkopfChip | undefined;
    readonly value: string;
    /** What goes on first, beside that value, in fewer words. */
    readonly goingOnInShort: readonly string[];
}

/** What is said where no water runs but something is under way, what comes first at the top. */
const CHANGING = [
    ['opening', 'house_chip_oeffnet'],
    ['closing', 'house_chip_schliesst'],
    ['waiting', 'house_chip_wartet'],
] as const;

/** The chip and the tile's value while something goes on. */
function goingOnTexts(
    beds: readonly WateredBed[],
    { now, lang }: Said,
): { readonly chip: string; readonly value: HouseTile['value'] } | undefined {
    const running = ofKind(beds, 'running');
    const [only] = running;
    if (only) {
        const left = longest(running);
        if (left !== undefined) {
            return {
                chip: translate('house_chip_noch_min', String(left)),
                value: translate('house_min', String(left)),
            };
        }
        const { status } = only;
        const since = status.kind === 'running' && running.length === 1 ? runningSince(status.water, now) : undefined;
        return {
            chip:
                since !== undefined
                    ? translate('house_chip_laeuft_seit', formatSince(since, now, lang))
                    : translate('house_chip_wasser_laeuft'),
            value: translate('house_chip_laeuft'),
        };
    }
    const [, key] = CHANGING.find(([kind]) => ofKind(beds, kind).length > 0) ?? [];
    return key ? { chip: translate(key), value: translate(key) } : undefined;
}

/**
 * What the line says of the water.
 *
 * @param beds - The beds that have water.
 * @param said - When it is, and the language.
 * @returns Its parts.
 */
export function waterLine(beds: readonly WateredBed[], said: Said): WaterLine {
    const goingOn = goingOnTexts(beds, said);
    return {
        ...waterParts(beds),
        chip: goingOn && { text: goingOn.chip, tone: 'kühl' },
        value: goingOn?.value ?? UNKNOWN,
        goingOnInShort: ofKind(beds, 'running').length ? [translate('house_chip_wasser_laeuft')] : [],
    };
}
