/**
 * The field module of the Verlauf: its Kartenkopf texts and its widget values (spec stage 3
 * „Was gespeichert wird“, ADR-0118 Nachtrag 2026-11-29).
 *
 * @module widgets/families/heating/HeatingHistoryCollectionWidget/historyFields
 * @remarks
 * - The binding is the binding building block (`widgets/families/heating/shared/bindingFields`) of the Verlauf subset —
 *   its main Bedeutung `ist` with Vorfüllen, Bezeichnung and Unterzeile (ADR-0123 Nachtrag
 *   2026-11-29), then `soll` — and the valve list as in the Raumthermostat
 *   (`widgets/families/heating/shared/valveListFields`), for the valve series, without the Ventilzustand: the chart draws
 *   the valves' level, the state has no place in it.
 * - The widget values are those of the size stages, `ansicht` and `inhaltsabstand`
 *   (`widgets/families/shared/stageFields`).
 */
import { contentInsetField, viewField } from '@/widgets/families/shared/stageFields';
import { heatingBindingFields } from '@/widgets/families/heating/shared/bindingFields';
import { HISTORY } from '@/widgets/families/heating/shared/meaningCatalog';
import { singleTypeDeclarationOf } from '@/widgets/families/heating/shared/typeDeclaration';
import { heatingValveListFields } from '@/widgets/families/heating/shared/valveListFields';

import type { ExtendedField } from '@/types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

/**
 * The Verlauf, declared once (ADR-0121 Nachtrag 2026-11-30): one Heizzone with `ist` as its main
 * Bedeutung, „Ist binden“ without it. It draws the valves' level alone: its valves carry no
 * Ventilzustand. Its fields, its class's Lese-Naht and its frame's notice read it.
 */
export const HISTORY_TYPE = singleTypeDeclarationOf(HISTORY, {
    unboundNotice: 'heating_notice_bind_actual',
    valveState: false,
});

/**
 * The binding fields of the Verlauf.
 *
 * @returns Ist with its prefill notice, Bezeichnung, Unterzeile, Soll, then the valve list.
 */
export function historyBindingFields(): RxWidgetInfoAttributesField[] {
    return [...heatingBindingFields(HISTORY_TYPE.subset), ...heatingValveListFields(HISTORY_TYPE)];
}

/**
 * The widget values of the Verlauf.
 *
 * @returns `ansicht` (`voll`) and `inhaltsabstand` (1.5).
 */
export function historyValueFields(): (RxWidgetInfoAttributesField | ExtendedField)[] {
    return [viewField(), contentInsetField()];
}
