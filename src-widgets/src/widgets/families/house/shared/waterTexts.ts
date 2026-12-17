/**
 * What is said of the water of a Beet, the same in every widget.
 *
 * @module widgets/families/house/shared/waterTexts
 * @remarks
 * How long it still runs stands there only as the device says it, else since when it runs. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import { formatSince } from '@/widgets/families/shared/momentText';
import type { OpenWater } from './bedWater';
import { believedMoment } from './believedMoment';
import type { BedSituation } from './gardenSituation';
import { gardenName } from './gardenTexts';
import type { WaterStatus } from './waterStatus';

/** When it is, and in which language it is said. */
export interface Said {
    /** The current time (ms). */
    readonly now: number;
    readonly lang: string;
}

/**
 * How many minutes the water still runs, as the device says: a begun one counts.
 *
 * @param water - The water.
 * @param water.remaining - What the device says.
 * @returns The minutes; `undefined` where it does not say.
 */
export const minutesLeft = ({ remaining }: OpenWater): number | undefined =>
    remaining === undefined ? undefined : Math.ceil(remaining / 60);

/**
 * Since when the water runs, where the moment can be believed.
 *
 * @param water - The water.
 * @param water.since - When the device says it began.
 * @param now - The current time (ms).
 * @returns The moment (ms); `undefined` where there is none to say.
 */
export const runningSince = ({ since }: OpenWater, now: number): number | undefined => believedMoment(since, now);

/** How long the water runs still or already: „noch 12 min“, „läuft seit 14:05“. */
function runningText(water: OpenWater, { now, lang }: Said): string {
    const left = minutesLeft(water);
    if (left !== undefined) {
        return translate('house_noch_min', String(left));
    }
    const since = runningSince(water, now);
    return since === undefined
        ? translate('house_laeuft')
        : translate('house_laeuft_seit', formatSince(since, now, lang));
}

/**
 * The water of a Beet in few words: „noch 12 min“, „aus“, „Ventil unklar“.
 *
 * @param status - Where it stands.
 * @param said - When it is, and the language.
 * @returns The text; `undefined` where there is nothing to say of it.
 */
export function waterText(status: WaterStatus, said: Said): string | undefined {
    switch (status.kind) {
        case 'running':
            return runningText(status.water, said);
        case 'off':
            return translate('house_wasser_aus_kurz');
        case 'opening':
            return translate('house_oeffnet');
        case 'closing':
            return translate('house_schliesst');
        case 'waiting':
            return translate('house_wartet');
        case 'unclear':
            return translate('house_ventil_unklar');
        case 'unreadable':
            return translate('house_nicht_lesbar');
        default:
            return undefined;
    }
}

/** Where the water of a Beet stands, within a sentence; `undefined` where there is nothing to say of it. */
function statusSaid(status: WaterStatus, said: Said): string | undefined {
    switch (status.kind) {
        case 'running': {
            const running = runningText(status.water, said);
            return minutesLeft(status.water) === undefined
                ? translate('house_wasser_ist', running)
                : `${translate('house_wasser_ist', translate('house_laeuft'))}, ${running}`;
        }
        case 'off':
            return translate('house_wasser_ist', translate('house_wasser_aus_kurz'));
        case 'opening':
            return translate('house_ventil_oeffnet');
        case 'closing':
            return translate('house_ventil_schliesst');
        case 'waiting':
            return translate('house_wartet_auf_wasser');
        case 'unclear':
            return translate('house_ventil_schweigt');
        case 'unreadable':
            return translate('house_ventil_nicht_lesbar');
        case 'pending':
            return translate('house_ventil_unbekannt');
        case 'none':
            return undefined;
    }
}

/**
 * The Beete whose water stands so.
 *
 * @param beds - The Beete that have water.
 * @param kind - Where it stands.
 * @returns They.
 */
export const ofKind = (beds: readonly BedSituation[], kind: WaterStatus['kind']): readonly BedSituation[] =>
    beds.filter(({ status }) => status.kind === kind);

/** What a line takes from the water of some Beete, each part with their names. */
export interface WaterParts {
    /** What nobody knows of the water that may be running; none as long as every valve has answered. */
    readonly unclear: string | undefined;
    /** The same where there is room for a few words: first what it is about. */
    readonly unclearInShort: string | undefined;
    /** Where it runs too long. */
    readonly tooLong: readonly string[];
    /** What else goes on. */
    readonly goingOn: readonly string[];
    /** The valves nobody can read. */
    readonly unreadable: readonly string[];
    /** That the water is off, where every valve has said so. */
    readonly off: readonly string[];
}

/**
 * What a line says of the water.
 *
 * @param beds - The Beete that have water.
 * @returns Its parts.
 */
export function waterParts(beds: readonly BedSituation[]): WaterParts {
    const named = (key: string, these: readonly BedSituation[]): readonly string[] => {
        const names = these.map(({ device }) => gardenName(device));
        return names.length ? [translate(key, names.join(', '))] : [];
    };
    const namedIn = (key: string, kind: WaterStatus['kind']): readonly string[] => named(key, ofKind(beds, kind));
    const isTooLong = ({ tooLong }: BedSituation): boolean => tooLong;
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
            ...namedIn('house_wartet_auf_wasser_wo', 'waiting'),
        ],
        unreadable: namedIn('house_ventil_unlesbar_wo', 'unreadable'),
        off:
            beds.length > 0 && beds.every(({ status }) => status.kind === 'off')
                ? [translate('house_wasser_ist_aus')]
                : [],
    };
}

/**
 * The water of a Beet as it is read aloud, with that it runs too long.
 *
 * @param bed - The Beet.
 * @param bed.status - Where its water stands.
 * @param bed.tooLong - Whether it runs longer than the Beet allows.
 * @param said - When it is, and the language.
 * @returns The text: „Wasser läuft seit 22:06, zu lange“; `undefined` where there is nothing to say of it.
 */
export function waterSaid(
    { status, tooLong }: Pick<BedSituation, 'status' | 'tooLong'>,
    said: Said,
): string | undefined {
    const water = statusSaid(status, said);
    return water && tooLong ? `${water}, ${translate('house_zu_lange')}` : water;
}
