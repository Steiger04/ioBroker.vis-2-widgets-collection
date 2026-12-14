/**
 * The field module of the Boost und Urlaub: its binding and its widget values (spec stage 3
 * „Was gespeichert wird“, ADR-0118 Nachtrag 2026-11-29).
 *
 * @module widgets/families/heating/HeatingBoostHolidayCollectionWidget/boostHolidayFields
 * @remarks
 * - `bezeichnung` and `unterzeile` name the zone in its Kartenkopf (ADR-0123 Nachtrag 2026-11-29).
 * - The binding is the Boost-und-Urlaub subset of the meaning catalogue (`BOOST_HOLIDAY`: the
 *   Raumthermostat's with its main Bedeutung `soll`, plus `boostDauer`, `urlaubBeginn`,
 *   `urlaubTemperatur`) from the binding building block (`widgets/families/heating/shared/bindingFields`), unnumbered —
 *   one Heizzone — and the valve list as in the Raumthermostat (`widgets/families/heating/shared/valveListFields`).
 * - After the Urlaubstemperatur the InfoBox that the Urlaub only shows (`widgets/families/heating/HeatingBoostHolidayCollectionWidget/holidayNoticeField`).
 * - The widget values are the family's `komfort` and `absenk` (`widgets/families/heating/shared/heatingValueFields`; the
 *   holiday temperature starts at it) and those of the size stages, `ansicht` and `inhaltsabstand`
 *   (`widgets/families/shared/stageFields`).
 */
import { contentInsetField, viewField } from '@/widgets/families/shared/stageFields';
import { heatingBindingFields } from '@/widgets/families/heating/shared/bindingFields';
import { heatingTemperatureFields } from '@/widgets/families/heating/shared/heatingValueFields';
import { holidayNoticeField } from './holidayNoticeField';
import { BOOST_HOLIDAY, meaningKeys } from '@/widgets/families/heating/shared/meaningCatalog';
import { singleTypeDeclarationOf } from '@/widgets/families/heating/shared/typeDeclaration';
import { heatingValveListFields } from '@/widgets/families/heating/shared/valveListFields';

import type { ExtendedField } from '@/types/field-definitions/extended-field';
import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

/**
 * The Boost und Urlaub, declared once (ADR-0121 Nachtrag 2026-11-30): one Heizzone with `soll` as
 * its main Bedeutung, valves with their Ventilzustand, „Heizzone binden“ without a set-point. Its
 * fields, its class's Lese-Naht and its frame's notice read it.
 */
export const BOOST_HOLIDAY_TYPE = singleTypeDeclarationOf(BOOST_HOLIDAY, { unboundNotice: 'heating_notice_bind_zone' });

/**
 * The binding fields of the Boost und Urlaub.
 *
 * @returns Main Bedeutung, Bezeichnung, Unterzeile, the other Bedeutungen with the Urlaub notice, then
 *   the valve list.
 */
export function boostHolidayBindingFields(): RxWidgetInfoAttributesField[] {
    const fields = heatingBindingFields(BOOST_HOLIDAY_TYPE.subset);
    // The notice that the Urlaub only shows stands beside its last parameter.
    const after = fields.findIndex(field => field.name === meaningKeys('urlaubTemperatur').field) + 1;
    return [
        ...fields.slice(0, after),
        holidayNoticeField(),
        ...fields.slice(after),
        ...heatingValveListFields(BOOST_HOLIDAY_TYPE),
    ];
}

/**
 * The widget values of the Boost und Urlaub.
 *
 * @returns `komfort` (21), `absenk` (17), `ansicht` (`voll`) and `inhaltsabstand` (1.5).
 */
export function boostHolidayValueFields(): (RxWidgetInfoAttributesField | ExtendedField)[] {
    return [...heatingTemperatureFields(), viewField(), contentInsetField()];
}
