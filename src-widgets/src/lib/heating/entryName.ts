/**
 * The name of a list entry of a house type: its Bezeichnung, else a substitute label with its number
 * („Heizzone n“).
 *
 * @module lib/heating/entryName
 * @remarks
 * One rule for every place that names an entry — the card, the Einfach row, the entry dialog's
 * accessible name, the entry list and the zone choice of the circuit list —, so an entry reads the
 * same everywhere. Pure; no component.
 */
import { translate } from '../translate';
import { headerKeys } from './meaningCatalog';

import type { WidgetData } from '@iobroker/types-vis-2';

/** The substitute label of an entry without a Bezeichnung: „Heizzone n“. */
export const UNNAMED_ENTRY = 'heating_heizzone';

/**
 * The name of entry `entry`.
 *
 * @param data - The widget data.
 * @param entry - The entry number.
 * @param unnamedLabel - The translation key of the substitute label, taking the number.
 * @returns `bezeichnung{entry}` when it is a non-empty text, else the translated substitute label.
 */
export function entryName(data: WidgetData, entry: number, unnamedLabel: string = UNNAMED_ENTRY): string {
    const name = data[headerKeys(entry).name];
    return typeof name === 'string' && name ? name : translate(unnamedLabel, String(entry));
}
