/**
 * The field module of the Gerätestatus: its Kartenkopf texts and its widget values (spec stage 3
 * „Was gespeichert wird“, ADR-0118 Nachtrag 2026-11-29).
 *
 * @module HeatingDeviceStatusCollectionWidget/deviceStatusFields
 * @remarks
 * - The binding is the device subset (`DEVICE`) through the family's binding building block
 *   (`lib/heating/bindingFields`), unnumbered — a Gerätestatus binds one device: the main Bedeutung
 *   `erreichbarkeit`, whose pick prefills the whole device (ADR-0119 Nachtrag 2026-11-29), with its
 *   prefill notice, Bezeichnung and Unterzeile (ADR-0123 Nachtrag 2026-11-29), then the Wartungs-
 *   Bedeutungen with their Wertezuordnungen.
 * - Then the valve list as the Raumthermostat's (`lib/heating/valveListFields`): flat, without a zone
 *   reference, each valve with its optional Ventilzustand.
 * - The widget values are those of the size stages, `ansicht` and `inhaltsabstand`
 *   (`lib/widgetFamily/stageFields`).
 * - The Homematic-Zusatz „Servicemeldungen der Zentrale“ is the family's group
 *   (`lib/heating/centralServiceMessagesFields`) without a Suchbereich — the Gerätestatus looks at the
 *   device of its binding —, plus an InfoBox while the switch is on and the reachability unbound:
 *   without the main Bedeutung no device is known, the Zusatz reads nothing.
 */
import type React from 'react';

import { InfoBox } from '@/components/controls';
import { guardWidgetData } from '@/lib/fieldFactories';
import { translate } from '@/lib/translate';
import { contentInsetField, viewField } from '@/lib/widgetFamily/stageFields';
import { heatingBindingFields } from '@/lib/heating/bindingFields';
import { CENTRAL_SWITCH, centralServiceMessagesFields } from '@/lib/heating/centralServiceMessagesFields';
import { DEVICE, meaningKeys } from '@/lib/heating/meaningCatalog';
import { singleTypeDeclarationOf } from '@/lib/heating/typeDeclaration';
import { heatingValveListFields } from '@/lib/heating/valveListFields';
import { boundIdOf } from '@/lib/heating/zoneReading';

import type { ExtendedField } from '@/types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField, WidgetData } from '@iobroker/types-vis-2';

/** The InfoBox of the Zusatz without a device: no data key carries a colon. */
export const CENTRAL_WITHOUT_DEVICE_FIELD = 'servicemeldungenZentrale:ohneGeraet';

/** The InfoBox while the Zusatz is on and the reachability unbound. */
function WithoutDevice(): React.JSX.Element {
    return <InfoBox text={translate('heating_zusatz_ohne_geraet')} />;
}

/**
 * The Gerätestatus, declared once (ADR-0121 Nachtrag 2026-11-30): one device with `erreichbarkeit`
 * as its main Bedeutung, valves with their Ventilzustand, „Gerät binden“ without it. Its fields, its
 * class's Lese-Naht and its frame's notice read it.
 */
export const DEVICE_STATUS_TYPE = singleTypeDeclarationOf(DEVICE, { unboundNotice: 'heating_notice_bind_device' });

/**
 * The binding fields of the Gerätestatus.
 *
 * @returns Main Bedeutung, Bezeichnung, Unterzeile, the other Bedeutungen, then the valve list.
 */
export function deviceStatusBindingFields(): RxWidgetInfoAttributesField[] {
    return [...heatingBindingFields(DEVICE_STATUS_TYPE.subset), ...heatingValveListFields(DEVICE_STATUS_TYPE)];
}

/**
 * The widget values of the Gerätestatus.
 *
 * @returns `ansicht` (`voll`) and `inhaltsabstand` (1.5).
 */
export function deviceStatusValueFields(): (RxWidgetInfoAttributesField | ExtendedField)[] {
    return [viewField(), contentInsetField()];
}

/**
 * The Zusatz group of the Gerätestatus.
 *
 * @returns The switch and its InfoBox, then the InfoBox without a device.
 */
export function deviceStatusCentralFields(): RxWidgetInfoAttributesField[] {
    return [
        ...centralServiceMessagesFields({ searchRange: false, notice: 'heating_zusatz_geraetestatus_hinweis' }),
        {
            name: CENTRAL_WITHOUT_DEVICE_FIELD,
            type: 'custom',
            label: '',
            noBinding: true,
            hidden: (data: WidgetData) =>
                data[CENTRAL_SWITCH] !== true || boundIdOf(data, meaningKeys('erreichbarkeit').field) !== undefined,
            component: guardWidgetData(() => <WithoutDevice />),
        },
    ];
}
