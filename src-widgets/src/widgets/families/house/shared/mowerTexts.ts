/**
 * What is said of a mower, the same in every widget and in „Haus einrichten“.
 *
 * @module widgets/families/house/shared/mowerTexts
 * @remarks
 * In the station it is „in der Station“, never „lädt“: no adapter says the one without the other. Pure but for the
 * translation.
 */
import { translate } from '@/core/util/translate';
import { percentText } from './gardenTexts';
import type { MowerOrder } from './mowerOrder';
import type { MowerState } from './gardenDevices';
import { mowerState, type MowerSituation } from './mowerSituation';

/** The key of each state in words (literal keys, complete by type), and of the short word where the other is long. */
const STATE_WORDS: Readonly<Record<MowerState, readonly [long: string, short?: string]>> = {
    mowing: ['house_maeher_maeht'],
    returning: ['house_maeher_faehrt_zurueck', 'house_maeher_zurueck_kurz'],
    docked: ['house_maeher_in_station', 'house_maeher_station_kurz'],
    ready: ['house_maeher_bereit'],
    paused: ['house_maeher_pausiert'],
    stuck: ['house_maeher_steckt_fest', 'house_maeher_fest_kurz'],
    off: ['house_maeher_aus'],
};

/**
 * A state of a mower in words.
 *
 * @param state - The state.
 * @param words - In few characters or not.
 * @returns The words: „fährt zurück“, „zurück“.
 */
export function mowerStateText(state: MowerState, words: 'long' | 'short' = 'long'): string {
    const [long, short = long] = STATE_WORDS[state];
    return translate(words === 'short' ? short : long);
}

/**
 * The battery of a mower as a number.
 *
 * @param mower - The mower.
 * @param mower.battery - What is known of its battery.
 * @param lang - The language.
 * @returns The text: „63 %“; `undefined` where there is no number.
 */
export const batteryNumber = ({ battery }: Pick<MowerSituation, 'battery'>, lang: string): string | undefined =>
    battery?.kind === 'number' ? percentText(battery.value, lang) : undefined;

/** What a mower does, in words. */
function activityText(mower: MowerSituation): string {
    const state = mowerState(mower);
    if (state) {
        return state === 'stuck' ? translate('house_maeher_braucht_hilfe') : mowerStateText(state);
    }
    switch (mower.activity.kind) {
        case 'unreadable':
            return translate('house_maeher_zustand_unlesbar');
        case 'unreported':
            return translate('house_maeher_ohne_zustand');
        case 'unbound':
            return translate('house_beet_kein_datenpunkt');
        default:
            return translate('house_zustand_unbekannt');
    }
}

/** The key of what a mower was told, in words and in few characters (literal keys, complete by type). */
const ORDER_WORDS: Readonly<Record<MowerOrder, readonly [long: string, short: string]>> = {
    go: ['house_maeher_wird_losgeschickt', 'house_maeher_losgeschickt_kurz'],
    dock: ['house_maeher_wird_zurueckgeschickt', 'house_maeher_gerufen_kurz'],
    silent: ['house_maeher_ohne_reaktion', 'house_maeher_stumm_kurz'],
};

/**
 * What a mower was told and has not done yet, in words.
 *
 * @param order - What it was told.
 * @param words - In few characters or not.
 * @returns The words: „wird losgeschickt“, „losgeschickt“.
 */
export const mowerOrderText = (order: MowerOrder, words: 'long' | 'short' = 'long'): string =>
    translate(ORDER_WORDS[order][words === 'short' ? 1 : 0]);

/**
 * Everything that is known of a mower, in words.
 *
 * @param mower - The mower.
 * @param lang - The language.
 * @param order - What it was told and has not done yet.
 * @returns The text: „mäht, Akku 63 %“.
 */
export function mowerText(mower: MowerSituation, lang: string, order?: MowerOrder): string {
    const battery = batteryNumber(mower, lang);
    return [
        activityText(mower),
        ...(order ? [mowerOrderText(order)] : []),
        ...(mower.faultUnknown ? [translate('house_maeher_fehler_unlesbar')] : []),
        ...(battery !== undefined ? [translate('house_akku', battery)] : []),
        ...(mower.battery?.kind === 'unreadable' ? [translate('house_akku_unlesbar')] : []),
    ].join(', ');
}
