/**
 * The name of a list entry of a house type: its Bezeichnung, else its list's default name —
 * „Heizzone n“ for a list of Heizzonen.
 *
 * @module widgets/families/heating/shared/entryName
 * @remarks
 * One rule for every place that names an entry — the card, the Einfach row, the entry dialog's
 * accessible name, the entry list and the zone choice of the circuit list —, so an entry reads the
 * same everywhere. The default name is the list declaration's (`entryListDeclarationOf`, ADR-0121
 * Nachtrag 2026-11-29, stage 3: a list of devices names „Gerät n“). Pure; no component.
 */
import { translate } from '@/core/util/translate';
import { headerKeys } from './meaningCatalog';

import type { WidgetData } from '@iobroker/types-vis-2';

/** The default name of a Heizzone: „Heizzone n“. */
export const ZONE_NAME = 'heating_heizzone';

/**
 * The name of entry `entry`.
 *
 * @param data - The widget data.
 * @param entry - The entry number.
 * @param defaultName - The translation key of the list's default name, the number as `%s`; „Heizzone
 *   n“ where left out.
 * @returns `bezeichnung{entry}` when it is a non-empty text, else the default name.
 */
export function entryName(data: WidgetData, entry: number, defaultName: string = ZONE_NAME): string {
    const name = data[headerKeys(entry).name];
    return typeof name === 'string' && name ? name : translate(defaultName, String(entry));
}
