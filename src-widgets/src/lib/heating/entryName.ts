/**
 * The name of a list entry of a house type: its Bezeichnung, else „Heizzone n“.
 *
 * @module lib/heating/entryName
 * @remarks
 * One rule for every place that names an entry — the card, the Einfach row, the entry dialog's
 * accessible name, the entry list and the zone choice of the circuit list —, so an entry reads the
 * same everywhere. A type-specific default name is no parameter (ADR-0121 Nachtrag 2026-11-29). Pure;
 * no component.
 */
import { translate } from '../translate';
import { headerKeys } from './meaningCatalog';

import type { WidgetData } from '@iobroker/types-vis-2';

/**
 * The name of entry `entry`.
 *
 * @param data - The widget data.
 * @param entry - The entry number.
 * @returns `bezeichnung{entry}` when it is a non-empty text, else „Heizzone n“.
 */
export function entryName(data: WidgetData, entry: number): string {
    const name = data[headerKeys(entry).name];
    return typeof name === 'string' && name ? name : translate('heating_heizzone', String(entry));
}
