/**
 * The messages every house widget has to show in place of what it is for, or above it: smoke, and that there is no
 * house to speak of.
 *
 * @module widgets/families/house/shared/houseMessages
 * @remarks
 * Smoke comes before everything else. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import { countedText } from '@/widgets/families/shared/countedText';
import { needsDoorCheck } from './deviceCommands';
import { HOUSE_STATE_ID } from './deviceList';
import type { House } from './House';
import { smokePlaces } from './houseBrief';
import { hasValveTrouble, isToldOf, OPEN_KINDS, type DeviceSituation } from './houseSituation';
import { deviceName } from './operationTexts';

/** A message that stands in for what a widget shows, or over it. */
export interface HouseMessage {
    readonly title: string;
    readonly text: string;
    /** Whether it is the smoke alarm. */
    readonly alarm?: true;
}

/**
 * Where the smoke is: the rooms, for a detector without one its name.
 *
 * @param smoke - The detectors that report it.
 * @returns The text: „Rauch: Küche“.
 */
export const smokeText = (smoke: readonly DeviceSituation[]): string => {
    const places = smokePlaces(smoke);
    return places ? translate('house_rauch_in', places) : translate('house_rauch');
};

/**
 * What stands above everything the widget shows.
 *
 * @param house - The house.
 * @returns The message; none while there is a house and no smoke.
 */
export function houseMessage(house: House): HouseMessage | undefined {
    switch (house.kind) {
        case 'loading':
            return undefined;
        case 'failed':
            return { title: translate('house_liste_nicht_lesbar'), text: translate('house_liste_nicht_geliefert') };
        case 'unreadable':
            return {
                title: translate('house_liste_nicht_lesbar'),
                text: translate('house_liste_keine', HOUSE_STATE_ID),
            };
        case 'missing':
            return { title: translate('house_nicht_eingerichtet'), text: translate('house_einrichten_weg') };
        case 'list': {
            const { list, situation } = house;
            if (situation.smoke.length) {
                return {
                    title: smokeText(situation.smoke),
                    text: translate('house_rauch_anweisung', list.emergencyNumber),
                    alarm: true,
                };
            }
            return isToldOf(situation) ? undefined : houseMessage({ kind: 'missing' });
        }
    }
}

/**
 * What stands in place of a Lage des Hauses while the list names nothing that could be open, on or not locked, and no
 * valve is in trouble.
 *
 * @param house - The house.
 * @returns The message; none where there is such a device.
 */
export const nothingToWatch = (house: House): HouseMessage | undefined =>
    house.kind === 'list' &&
    house.situation.current &&
    OPEN_KINDS.every(kind => !house.situation.counts[kind].total) &&
    !hasValveTrouble(house.situation)
        ? { title: translate('house_nichts_eingerichtet'), text: translate('house_einrichten_weg') }
        : undefined;

/**
 * What is to know of the device list itself.
 *
 * @param house - The house.
 * @param lang - The language.
 * @returns The notes.
 */
export const listNotes = (house: House, lang: string): readonly string[] =>
    house.kind === 'list'
        ? [
              ...(house.newer ? [translate('house_neuere_version')] : []),
              ...(house.dropped ? [countedText('house_eintraege_unbrauchbar', house.dropped, lang)] : []),
          ]
        : [];

/**
 * The locks that are shown but not operated until the user has checked them at the door, and the way to do it.
 *
 * @param house - The house.
 * @returns The note; none without such a lock.
 */
export function uncheckedLocks(house: House): readonly string[] {
    const names = house.kind === 'list' ? house.situation.devices.filter(needsDoorCheck).map(deviceName) : [];
    return names.length ? [translate('house_schloss_ungeprueft', names.join(', '))] : [];
}
