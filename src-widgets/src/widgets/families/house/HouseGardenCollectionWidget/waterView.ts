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
import type { BedSituation, GardenSituation } from '@/widgets/families/house/shared/gardenSituation';
import { gardenName } from '@/widgets/families/house/shared/gardenTexts';
import type { HouseTile } from '@/widgets/families/house/shared/HouseSizeStages';
import { UNKNOWN } from '@/widgets/families/house/shared/stateLabels';
import { waterStatus, type OperatedWater, type WaterStatus } from '@/widgets/families/house/shared/waterStatus';
import { minutesLeft, waterText, type Said } from '@/widgets/families/house/shared/waterTexts';
import type { PlateText } from './gardenView';

/** What the water is told from beyond the Lage. */
export interface WaterInput {
    /** Where operating the garden stands. */
    readonly operated: OperatedWater;
    /** The current time (ms). */
    readonly now: number;
}

/** A bed with where its water stands. */
export interface WateredBed {
    readonly bed: BedSituation;
    readonly status: WaterStatus;
    /** Whether it runs too long; not once it closes or its valve does not answer. */
    readonly tooLong: boolean;
}

/**
 * Where the water of each bed stands.
 *
 * @param garden - The garden.
 * @param garden.beds - Its beds.
 * @param garden.valves - Its valves, with what has gone past its time.
 * @param operated - Where operating the garden stands.
 * @returns The beds that have water.
 */
export const wateredBeds = (
    { beds, valves: { late } }: Pick<GardenSituation, 'beds' | 'valves'>,
    operated: OperatedWater,
): readonly WateredBed[] =>
    beds
        .map(bed => {
            const status = waterStatus(bed, operated, late.overdue);
            return { bed, status, tooLong: status.kind === 'running' && late.tooLong.has(bed.device.id) };
        })
        .filter(({ status }) => status.kind !== 'none');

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
        return { text: translate('house_laeuft_zu_lange'), tone: 'alarm' };
    }
    const text = waterText(status, said);
    return text === undefined
        ? undefined
        : { text, tone: status.kind === 'unclear' ? 'alarm' : status.kind === 'unreadable' ? 'unsure' : 'quiet' };
}

const ofKind = (beds: readonly WateredBed[], kind: WaterStatus['kind']): readonly WateredBed[] =>
    beds.filter(({ status }) => status.kind === kind);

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
                : beds.every(({ status }) => status.kind === 'off')
                  ? word(translate('house_aus'))
                  : word(UNKNOWN);
    return {
        name,
        label: [
            name,
            ...(running.length > 1 ? [countedText('house_beete', running.length, lang)] : []),
            ...(unreadable ? [translate('house_n_nicht_lesbar', String(unreadable))] : []),
        ].join(' · '),
        ...says,
        unsure: has('unclear') || tooLong || unreadable > 0,
    };
}

/** What the line, the chip and the tile take from the water. */
export interface WaterLine {
    /** What nobody knows of the water that may be running; none as long as every valve has answered. */
    readonly unclear: string | undefined;
    /** The same where there is room for a few words: first what it is about. */
    readonly unclearInShort: string | undefined;
    /** Where it runs too long, with the names of the beds. */
    readonly tooLong: readonly string[];
    /** What else goes on, with the names of the beds. */
    readonly goingOn: readonly string[];
    /** The chip and the main value of the tile while something goes on. */
    readonly chip: KartenkopfChip | undefined;
    readonly value: string;
    /** The valves nobody can read, with the names of their beds. */
    readonly unreadable: readonly string[];
    /** That the water is off, where every valve has said so. */
    readonly off: readonly string[];
}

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
        const since = status.kind === 'running' && running.length === 1 ? status.water.since : undefined;
        return {
            chip: since
                ? translate('house_chip_laeuft_seit', formatSince(since, now, lang))
                : translate('house_chip_wasser_laeuft'),
            value: translate('house_chip_laeuft'),
        };
    }
    const key = ofKind(beds, 'opening').length
        ? 'house_chip_oeffnet'
        : ofKind(beds, 'closing').length
          ? 'house_chip_schliesst'
          : undefined;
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
    const named = (key: string, these: readonly WateredBed[]): readonly string[] => {
        const names = these.map(({ bed }) => gardenName(bed.device));
        return names.length ? [translate(key, names.join(', '))] : [];
    };
    const namedIn = (key: string, kind: WaterStatus['kind']): readonly string[] => named(key, ofKind(beds, kind));
    const isTooLong = ({ tooLong }: WateredBed): boolean => tooLong;
    const goingOn = goingOnTexts(beds, said);
    return {
        unclear: namedIn('house_ventil_antwortet_nicht_wo', 'unclear')[0],
        unclearInShort: namedIn('house_ventil_unklar_wo', 'unclear')[0],
        tooLong: named('house_wasser_zu_lange_wo', beds.filter(isTooLong)),
        goingOn: [
            ...named(
                'house_wird_gegossen_wo',
                ofKind(beds, 'running').filter(one => !isTooLong(one)),
            ),
            ...namedIn('house_ventil_oeffnet_wo', 'opening'),
            ...namedIn('house_ventil_schliesst_wo', 'closing'),
        ],
        chip: goingOn && { text: goingOn.chip, tone: 'kühl' },
        value: goingOn?.value ?? UNKNOWN,
        unreadable: namedIn('house_ventil_unlesbar_wo', 'unreadable'),
        off:
            beds.length > 0 && beds.every(({ status }) => status.kind === 'off')
                ? [translate('house_wasser_ist_aus')]
                : [],
    };
}
