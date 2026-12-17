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
import type { WaterStatus } from './waterStatus';

/** How far a valve may have opened ahead of this device's clock before the moment is not believed (ms). */
const CLOCK_SKEW = 5 * 60_000;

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

/** How long the water runs still or already: „noch 12 min“, „läuft seit 14:05“. */
function runningText(water: OpenWater, { now, lang }: Said): string {
    const left = minutesLeft(water);
    if (left !== undefined) {
        return translate('house_noch_min', String(left));
    }
    const { since } = water;
    return since !== undefined && since > 0 && since <= now + CLOCK_SKEW
        ? translate('house_laeuft_seit', formatSince(since, now, lang))
        : translate('house_laeuft');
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
            return translate('house_aus');
        case 'opening':
            return translate('house_oeffnet');
        case 'closing':
            return translate('house_schliesst');
        case 'unclear':
            return translate('house_ventil_unklar');
        case 'unreadable':
            return translate('house_nicht_lesbar');
        default:
            return undefined;
    }
}

/**
 * The water of a Beet as it is read aloud, within a sentence.
 *
 * @param status - Where it stands.
 * @param said - When it is, and the language.
 * @returns The text: „Wasser läuft, noch 12 min“; `undefined` where there is nothing to say of it.
 */
export function waterSaid(status: WaterStatus, said: Said): string | undefined {
    switch (status.kind) {
        case 'running': {
            const running = runningText(status.water, said);
            return minutesLeft(status.water) === undefined
                ? translate('house_wasser_ist', running)
                : `${translate('house_wasser_ist', translate('house_laeuft'))}, ${running}`;
        }
        case 'off':
            return translate('house_wasser_ist', translate('house_aus'));
        case 'opening':
            return translate('house_ventil_oeffnet');
        case 'closing':
            return translate('house_ventil_schliesst');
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
