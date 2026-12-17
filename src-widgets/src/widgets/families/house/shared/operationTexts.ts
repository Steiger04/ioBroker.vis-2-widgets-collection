/**
 * What is said of operating the house: what became of an action, and who did not react.
 *
 * @module widgets/families/house/shared/operationTexts
 * @remarks
 * Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import { countedText } from '@/widgets/families/shared/countedText';
import type { GardenDeed } from './gardenActions';
import type { GardenOutcome, GardenResult } from './gardenOperator';
import { gardenName } from './gardenTexts';
import type { Deed } from './houseActions';
import type { Outcome } from './houseOperator';
import type { DeviceSituation } from './houseSituation';
import { doorText } from './roomTexts';

/** What a tap does, in words. */
const DEED_TEXTS: Readonly<Record<Deed, string>> = {
    on: 'house_tipp_licht_an',
    off: 'house_tipp_licht_aus',
    lock: 'house_tipp_abschliessen',
    unlock: 'house_aufschliessen',
};

/**
 * What a tap does.
 *
 * @param does - What it brings about.
 * @returns The text: „Licht ausschalten“.
 */
export const deedText = (does: Deed): string => translate(DEED_TEXTS[does]);

/**
 * A device by its name, with its room where it has one: „Leselampe (Bibliothek)“.
 *
 * @param entry - The device.
 * @param entry.device - The device of the list.
 * @param entry.room - Its room.
 * @returns The name; of a device without one, what it is.
 */
export function deviceName({ device, room }: DeviceSituation): string {
    const name = device.name || translate(device.kind === 'lock' ? 'house_haustuer' : 'house_zaehler_licht');
    return room?.name ? `${name} (${room.name})` : name;
}

/**
 * Who did not do what they were told.
 *
 * @param silent - The devices.
 * @returns The text: „Nicht reagiert: Leselampe (Bibliothek), Haustür“.
 */
export const silentText = (silent: readonly DeviceSituation[]): string =>
    translate('house_nicht_reagiert', silent.map(deviceName).join(', '));

/**
 * What became of an action.
 *
 * @param outcome - The outcome.
 * @param outcome.deed - What the user did.
 * @param outcome.done - The devices that did as told.
 * @param outcome.silent - Those that did not.
 * @param lang - The language.
 * @returns The text.
 */
export function outcomeText({ deed, done, silent }: Outcome, lang: string): string {
    const lamps = done.filter(({ device }) => device.kind === 'light').length;
    const light = translate(deed === 'off' ? 'house_aus' : 'house_ein');
    return [
        ...(lamps ? [`${countedText('house_lichter', lamps, lang)}: ${light}`] : []),
        ...(done.length > lamps ? [doorText(deed === 'unlock' ? 'unlocked' : 'locked')] : []),
        ...(silent.length ? [silentText(silent)] : []),
    ].join('. ');
}

/** What is said of the devices of the garden that did as told. */
const GARDEN_DONE: Readonly<Record<GardenDeed, string>> = {
    water: 'house_wasser_laeuft_wo',
    stop: 'house_wasser_aus_wo',
    go: 'house_maeher_maeht_wo',
    dock: 'house_maeher_zurueck_wo',
};

/** What is said of those whose turn has not come; a mower says no such thing. */
const GARDEN_WAITS: Readonly<Record<GardenDeed, string>> = {
    water: 'house_wartet_auf_wasser_wo',
    // It is not off: the device waters it as soon as it comes to it, if only for a moment.
    stop: 'house_noch_in_warteschlange_wo',
    go: 'house_nicht_reagiert',
    dock: 'house_nicht_reagiert',
};

/** What is said of those that did not answer, and of those that could not be told. */
const GARDEN_SILENT: Readonly<Record<GardenDeed, string>> = {
    water: 'house_ventil_antwortet_nicht_wo',
    stop: 'house_ventil_antwortet_nicht_wo',
    go: 'house_nicht_reagiert',
    dock: 'house_nicht_reagiert',
};
const GARDEN_REFUSED: Readonly<Record<GardenDeed, string>> = {
    water: 'house_nicht_gestartet_wo',
    // It was to be closed and is not: what matters is the water.
    stop: 'house_ventil_antwortet_nicht_wo',
    go: 'house_maeher_nicht_los_wo',
    dock: 'house_maeher_nicht_zurueck_wo',
};

/**
 * What became of something the user had the garden do.
 *
 * @param outcome - The outcome.
 * @param outcome.told - What became of each device.
 * @returns The text: „Wasser läuft: Tomaten. Nicht gestartet: Salat“.
 */
export function gardenOutcomeText({ told }: GardenOutcome): string {
    const keyOf: Readonly<Record<GardenResult, Readonly<Record<GardenDeed, string>>>> = {
        done: GARDEN_DONE,
        waits: GARDEN_WAITS,
        silent: GARDEN_SILENT,
        refused: GARDEN_REFUSED,
    };
    const names = new Map<string, string[]>();
    for (const { device, deed, result } of told) {
        const key = keyOf[result][deed];
        names.set(key, [...(names.get(key) ?? []), gardenName(device)]);
    }
    return [...names].map(([key, those]) => translate(key, those.join(', '))).join('. ');
}
