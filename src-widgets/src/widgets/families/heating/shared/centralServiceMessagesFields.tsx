/**
 * The panel group of the Homematic-Zusatz „Servicemeldungen der Zentrale“: its switch, its Suchbereich
 * and the InfoBox that says what it does (stage-3 spec „Was gespeichert wird“ → Zusatz-Schalter;
 * ADR-0118 Nachtrag 2026-11-29).
 *
 * @module widgets/families/heating/shared/centralServiceMessagesFields
 * @remarks
 * - `servicemeldungenZentrale` (boolean, off by default): the switch; off, the widget reads no object
 *   for the Zusatz and subscribes nothing (`widgets/families/heating/shared/useCentralServiceMessages`).
 * - `suchbereich` (text, empty = every hm-rpc instance): only where the type asks for it (the
 *   Servicemeldungen; the Gerätestatus looks at its own device) and shown only while the switch is on.
 * - The InfoBox names what the type tells the user — that Quittieren writes to the central unit; a
 *   custom field that stores nothing (its name `servicemeldungenZentrale:hinweis` is no data key).
 */
import type React from 'react';

import { InfoBox } from '@/core/ui/controls';
import { guardWidgetData } from '@/core/fields/fieldFactories';
import { translate } from '@/core/util/translate';

import type { RxWidgetInfoAttributesField, WidgetData } from '@iobroker/types-vis-2';

/** The switch of the Zusatz. */
export const CENTRAL_SWITCH = 'servicemeldungenZentrale';

/** The Suchbereich of the Zusatz. */
export const SEARCH_RANGE = 'suchbereich';

/** The name of the InfoBox: no data key carries a colon. */
export const CENTRAL_NOTICE_FIELD = 'servicemeldungenZentrale:hinweis';

/** Whether the Zusatz is switched on in the panel's data. */
const switchedOn = (data: WidgetData): boolean => data[CENTRAL_SWITCH] === true;

/** Options of {@link centralServiceMessagesFields}. */
export interface CentralServiceMessagesFieldOptions {
    /** Whether the type has a Suchbereich. */
    searchRange: boolean;
    /** The translation key of the InfoBox. */
    notice: string;
}

/**
 * The fields of the Zusatz group.
 *
 * @param options - See {@link CentralServiceMessagesFieldOptions}.
 * @param options.searchRange - Whether the type has a Suchbereich.
 * @param options.notice - The translation key of the InfoBox.
 * @returns The switch, the Suchbereich where asked for (shown while on) and the InfoBox.
 */
export function centralServiceMessagesFields({
    searchRange,
    notice,
}: CentralServiceMessagesFieldOptions): RxWidgetInfoAttributesField[] {
    function Notice(): React.JSX.Element {
        return <InfoBox text={translate(notice)} />;
    }
    return [
        { name: CENTRAL_SWITCH, type: 'checkbox', label: 'heating_servicemeldungen_zentrale', default: false },
        ...(searchRange
            ? [
                  {
                      name: SEARCH_RANGE,
                      type: 'text',
                      label: 'heating_suchbereich',
                      hidden: (data: WidgetData) => !switchedOn(data),
                  } satisfies RxWidgetInfoAttributesField,
              ]
            : []),
        {
            name: CENTRAL_NOTICE_FIELD,
            type: 'custom',
            label: '',
            noBinding: true,
            component: guardWidgetData(() => <Notice />),
        },
    ];
}
