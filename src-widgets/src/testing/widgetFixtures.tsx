/**
 * The widget fixtures the render seams share: per placeable widget its React body and minimal
 * stored data under which it shows its content (KI-Integration Naht 2, Widget-Render-Naht).
 *
 * @module testing/widgetFixtures
 * @remarks
 * Naht 2 (`core/widget/aiRawDataRender.test.tsx`) renders every placeable widget from raw assistant data,
 * the Widget-Render-Naht (`core/theme/widgetFrameRender.test.tsx`) from stored data under a stored
 * theme. Both render an instance of the widget's class over the same fixture, so a widget shows
 * its header, content and footer in both. A test that renders a body or a widget class with the
 * fixtures mocks what needs a real canvas itself (the gauge, the chart).
 */
import type { FC } from 'react';

import { encodeBlob } from '@/core/util/encoding';
import ButtonGroupCollection from '@/widgets/collection/ButtonGroupCollectionWidget/ButtonGroupCollection';
import CheckboxCollection from '@/widgets/collection/CheckboxCollectionWidget/CheckboxCollection';
import DateTimeDayRingCollection from '@/widgets/families/datetime/DateTimeDayRingCollectionWidget/DateTimeDayRingCollection';
import DateTimeDayViewCollection from '@/widgets/families/datetime/DateTimeDayViewCollectionWidget/DateTimeDayViewCollection';
import DateTimePointsCollection from '@/widgets/families/datetime/DateTimePointsCollectionWidget/DateTimePointsCollection';
import DateTimeWorldClockCollection from '@/widgets/families/datetime/DateTimeWorldClockCollectionWidget/DateTimeWorldClockCollection';
import DateTimeSunMoonCollection from '@/widgets/families/datetime/DateTimeSunMoonCollectionWidget/DateTimeSunMoonCollection';
import DateTimeCalendarCollection from '@/widgets/families/datetime/DateTimeCalendarCollectionWidget/DateTimeCalendarCollection';
import DateTimeAlarmCollection from '@/widgets/families/datetime/DateTimeAlarmCollectionWidget/DateTimeAlarmCollection';
import DateTimePeriodCollection from '@/widgets/families/datetime/DateTimePeriodCollectionWidget/DateTimePeriodCollection';
import DialogCollection from '@/widgets/collection/DialogCollectionWidget/DialogCollection';
import EchartsCollection from '@/widgets/collection/EchartsCollectionWidget/EchartsCollection';
import GaugeCollection from '@/widgets/collection/GaugeCollectionWidget/GaugeCollection';
import HeatingBoostHolidayCollection from '@/widgets/families/heating/HeatingBoostHolidayCollectionWidget/HeatingBoostHolidayCollection';
import HeatingDeviceStatusCollection from '@/widgets/families/heating/HeatingDeviceStatusCollectionWidget/HeatingDeviceStatusCollection';
import HeatingFloorCollection from '@/widgets/families/heating/HeatingFloorCollectionWidget/HeatingFloorCollection';
import HeatingHistoryCollection from '@/widgets/families/heating/HeatingHistoryCollectionWidget/HeatingHistoryCollection';
import HeatingRoomOverviewCollection from '@/widgets/families/heating/HeatingRoomOverviewCollectionWidget/HeatingRoomOverviewCollection';
import HeatingServiceMessagesCollection from '@/widgets/families/heating/HeatingServiceMessagesCollectionWidget/HeatingServiceMessagesCollection';
import HeatingThermostatCollection from '@/widgets/families/heating/HeatingThermostatCollectionWidget/HeatingThermostatCollection';
import HouseFrontDoorCollection from '@/widgets/families/house/HouseFrontDoorCollectionWidget/HouseFrontDoorCollection';
import HouseGardenCollection from '@/widgets/families/house/HouseGardenCollectionWidget/HouseGardenCollection';
import HouseGoodNightCollection from '@/widgets/families/house/HouseGoodNightCollectionWidget/HouseGoodNightCollection';
import HouseLightTraceCollection from '@/widgets/families/house/HouseLightTraceCollectionWidget/HouseLightTraceCollection';
import HouseOpenItemsCollection from '@/widgets/families/house/HouseOpenItemsCollectionWidget/HouseOpenItemsCollection';
import HouseRoomCollection from '@/widgets/families/house/HouseRoomCollectionWidget/HouseRoomCollection';
import HouseOverviewCollection from '@/widgets/families/house/HouseOverviewCollectionWidget/HouseOverviewCollection';
import InputCollection from '@/widgets/collection/InputCollectionWidget/InputCollection';
import JsonTableCollection from '@/widgets/collection/JsonTableCollectionWidget/JsonTableCollection';
import Light2Collection from '@/widgets/collection/Light2CollectionWidget/Light2Collection';
import RadioGroupCollection from '@/widgets/collection/RadioGroupCollectionWidget/RadioGroupCollection';
import SelectCollection from '@/widgets/collection/SelectCollectionWidget/SelectCollection';
import SliderCollection from '@/widgets/collection/SliderCollectionWidget/SliderCollection';
import StateCollection from '@/widgets/collection/StateCollectionWidget/StateCollection';
import SwitchCollection from '@/widgets/collection/SwitchCollectionWidget/SwitchCollection';

import type { WidgetName } from './aiSeams';

/** What a widget needs to show its content: the reference body and minimal valid data. */
export interface WidgetFixture {
    /** The widget's React body, rendered over the raw data as the reference. */
    body: FC;
    /** Minimal stored data under which the widget shows its content. */
    data: Record<string, unknown>;
    /** The state values the widget subscribes to. */
    values: Record<string, unknown>;
    /** Context entries the widget class adds in `renderWithProvider` (the Dialog's view renderer). */
    extraContext?: Record<string, unknown>;
}

/** What every fixture shows of the common block: a header and a footer the size fields act on. */
export const CHROME = { header: 'Head', footer: 'Foot' };

/**
 * Two authored Zustandszeilen of a number OID, the first active; the OID declares a third state,
 * whose row is filled but beyond `values_count` — it shows only while the states govern.
 */
export const numberRows = (oid: string): Record<string, unknown> => ({
    oid,
    oidObject: { _id: oid, type: 'number', write: true, commonStates: { 0: 'OFF', 1: 'ON', 2: 'AUTO' } },
    ignoreCommonStates: false,
    values_count: 2,
    value1: '1',
    alias1: 'ON',
    value2: '0',
    alias2: 'OFF',
    value3: '2',
    alias3: 'AUTO',
});

/** The two fixed Zustandszeilen of a boolean OID, the first active. */
export const booleanRows = (property: string, oid: string): Record<string, unknown> => ({
    [property]: oid,
    [`${property}Object`]: { _id: oid, type: 'boolean', write: true },
    ignoreCommonStates: false,
    values_count: 2,
    value1: true,
    alias1: 'ON',
    value2: false,
    alias2: 'OFF',
});

export const NUMBER_OID = 'demo.0.level';
export const SWITCH_OID = 'demo.0.power';
export const DIALOG_OID = 'demo.0.dialog';
export const TABLE_OID = 'demo.0.table';
export const CHART_OID = 'demo.0.chart';
export const SETPOINT_OID = 'demo.0.setpoint';
export const ACTUAL_OID = 'demo.0.actual';
export const REACH_OID = 'demo.0.unreach';

/** One entry per placeable widget. */
export const FIXTURES: Partial<Record<WidgetName, WidgetFixture>> = {
    StateCollectionWidget: {
        body: StateCollection,
        data: { ...CHROME, ...numberRows(NUMBER_OID) },
        values: { [`${NUMBER_OID}.val`]: 1 },
    },
    SliderCollectionWidget: {
        body: SliderCollection,
        data: { ...CHROME, ...numberRows(NUMBER_OID), minValue: 0, maxValue: 2, marks: true },
        values: { [`${NUMBER_OID}.val`]: 1 },
    },
    InputCollectionWidget: {
        body: InputCollection,
        data: { ...CHROME, ...numberRows(NUMBER_OID) },
        values: { [`${NUMBER_OID}.val`]: 1 },
    },
    ButtonGroupCollectionWidget: {
        body: ButtonGroupCollection,
        data: { ...CHROME, ...numberRows(NUMBER_OID) },
        values: { [`${NUMBER_OID}.val`]: 1 },
    },
    SwitchCollectionWidget: {
        body: SwitchCollection,
        data: { ...CHROME, ...booleanRows('oid', SWITCH_OID) },
        values: { [`${SWITCH_OID}.val`]: true },
    },
    CheckboxCollectionWidget: {
        body: CheckboxCollection,
        data: { ...CHROME, ...booleanRows('oid', SWITCH_OID) },
        values: { [`${SWITCH_OID}.val`]: true },
    },
    DialogCollectionWidget: {
        body: DialogCollection,
        data: { ...CHROME, dialogId: DIALOG_OID, dialogIdObject: { _id: DIALOG_OID, type: 'boolean', write: true } },
        values: { [`${DIALOG_OID}.val`]: false },
        extraContext: { getWidgetView: (): null => null },
    },
    SelectCollectionWidget: {
        body: SelectCollection,
        data: { ...CHROME, ...numberRows(NUMBER_OID) },
        values: { [`${NUMBER_OID}.val`]: 1 },
    },
    RadioGroupCollectionWidget: {
        body: RadioGroupCollection,
        data: { ...CHROME, ...numberRows(NUMBER_OID) },
        values: { [`${NUMBER_OID}.val`]: 1 },
    },
    GaugeCollectionWidget: {
        body: GaugeCollection,
        // The object range the OID picker stores: an unset gaugeMinValue/gaugeMaxValue falls back to it.
        data: { ...CHROME, ...numberRows(NUMBER_OID), minValue: -10, maxValue: 50 },
        values: { [`${NUMBER_OID}.val`]: 1 },
    },
    Light2CollectionWidget: {
        body: Light2Collection,
        data: { ...CHROME, ...booleanRows('colorLightSwitchOid', SWITCH_OID), colorLightType: 'rgb' },
        values: { [`${SWITCH_OID}.val`]: true },
    },
    JsonTableCollectionWidget: {
        body: JsonTableCollection,
        data: { ...CHROME, oid: TABLE_OID, oidObject: { _id: TABLE_OID, type: 'string' } },
        values: { [`${TABLE_OID}.val`]: '[{"name":"a","value":1}]' },
    },
    EchartsCollectionWidget: {
        body: EchartsCollection,
        // The JSON table family: rows from the payload state, one series bound by the series configuration.
        data: {
            ...CHROME,
            mode: 'json',
            jsonKind: 'table',
            jsonOid: CHART_OID,
            jsonXPath: 'x',
            series_count: 1,
            seriesConfig: encodeBlob(JSON.stringify([{ name: 'A', yPath: 'a' }])),
        },
        values: {
            [`${CHART_OID}.val`]: JSON.stringify([
                { x: 1, a: 2 },
                { x: 2, a: 3 },
            ]),
        },
    },
    HeatingThermostatCollectionWidget: {
        body: HeatingThermostatCollection,
        // The main Bedeutung `soll` with the object its pick stores (a Hilfs-ID: no root fields, real range only).
        data: {
            ...CHROME,
            soll: SETPOINT_OID,
            sollObject: {
                _id: SETPOINT_OID,
                name: SETPOINT_OID,
                type: 'number',
                unit: '°C',
                write: true,
                onlyDisplay: false,
                minValue: 4.5,
                maxValue: 30.5,
            },
        },
        values: { [`${SETPOINT_OID}.val`]: 21.5 },
    },
    HeatingRoomOverviewCollectionWidget: {
        body: HeatingRoomOverviewCollection,
        // One entry: its numbered main Bedeutung `soll1` with the object its pick stores, counted by `eintragAnzahl`.
        data: {
            ...CHROME,
            eintragAnzahl: 1,
            soll1: SETPOINT_OID,
            soll1Object: {
                _id: SETPOINT_OID,
                name: SETPOINT_OID,
                type: 'number',
                unit: '°C',
                write: true,
                onlyDisplay: false,
                minValue: 4.5,
                maxValue: 30.5,
            },
        },
        values: { [`${SETPOINT_OID}.val`]: 21.5 },
    },
    HeatingFloorCollectionWidget: {
        body: HeatingFloorCollection,
        // One zone (its numbered main Bedeutung `soll1` with the object its pick stores, counted by
        // `eintragAnzahl`) and one circuit without a valve id, so the type shows its content.
        data: {
            ...CHROME,
            eintragAnzahl: 1,
            ventilAnzahl: 1,
            ventil1Zone: 1,
            soll1: SETPOINT_OID,
            soll1Object: {
                _id: SETPOINT_OID,
                name: SETPOINT_OID,
                type: 'number',
                unit: '°C',
                write: true,
                onlyDisplay: false,
                minValue: 4.5,
                maxValue: 30.5,
            },
        },
        values: { [`${SETPOINT_OID}.val`]: 21.5 },
    },
    // The scaffolds of stage 3 show their content once their main Bedeutung holds an id (the
    // Servicemeldungen: once their list has a device); their bindings join with their own tickets.
    HeatingBoostHolidayCollectionWidget: {
        body: HeatingBoostHolidayCollection,
        data: { ...CHROME, soll: SETPOINT_OID },
        values: { [`${SETPOINT_OID}.val`]: 21.5 },
    },
    HeatingHistoryCollectionWidget: {
        body: HeatingHistoryCollection,
        data: { ...CHROME, ist: ACTUAL_OID },
        values: { [`${ACTUAL_OID}.val`]: 20.5 },
    },
    HeatingDeviceStatusCollectionWidget: {
        body: HeatingDeviceStatusCollection,
        data: { ...CHROME, erreichbarkeit: REACH_OID },
        values: { [`${REACH_OID}.val`]: false },
    },
    HeatingServiceMessagesCollectionWidget: {
        body: HeatingServiceMessagesCollection,
        data: { ...CHROME, eintragAnzahl: 1, erreichbarkeit1: REACH_OID },
        values: { [`${REACH_OID}.val`]: false },
    },
    DateTimeDayViewCollectionWidget: {
        body: DateTimeDayViewCollection,
        // Its texts follow the language, the widgets' here.
        extraContext: { lang: 'en' },
        data: CHROME,
        values: {},
    },
    DateTimeDayRingCollectionWidget: {
        body: DateTimeDayRingCollection,
        extraContext: { lang: 'en' },
        data: CHROME,
        values: {},
    },
    DateTimePointsCollectionWidget: {
        body: DateTimePointsCollection,
        extraContext: { lang: 'en' },
        data: CHROME,
        values: {},
    },
    DateTimeWorldClockCollectionWidget: {
        body: DateTimeWorldClockCollection,
        extraContext: { lang: 'en' },
        data: CHROME,
        values: {},
    },
    DateTimeCalendarCollectionWidget: {
        body: DateTimeCalendarCollection,
        extraContext: { lang: 'en' },
        data: CHROME,
        values: {},
    },
    DateTimeAlarmCollectionWidget: {
        body: DateTimeAlarmCollection,
        extraContext: { lang: 'en' },
        data: CHROME,
        values: {},
    },
    DateTimePeriodCollectionWidget: {
        body: DateTimePeriodCollection,
        extraContext: { lang: 'en' },
        data: CHROME,
        values: {},
    },
    DateTimeSunMoonCollectionWidget: {
        body: DateTimeSunMoonCollection,
        extraContext: { lang: 'en' },
        data: CHROME,
        values: {},
    },
    HouseOverviewCollectionWidget: {
        body: HouseOverviewCollection,
        extraContext: { lang: 'en' },
        data: CHROME,
        values: {},
    },
    HouseOpenItemsCollectionWidget: {
        body: HouseOpenItemsCollection,
        extraContext: { lang: 'en' },
        data: CHROME,
        values: {},
    },
    HouseLightTraceCollectionWidget: {
        body: HouseLightTraceCollection,
        extraContext: { lang: 'en' },
        data: CHROME,
        values: {},
    },
    HouseGardenCollectionWidget: {
        body: HouseGardenCollection,
        extraContext: { lang: 'en' },
        data: CHROME,
        values: {},
    },
    HouseRoomCollectionWidget: {
        body: HouseRoomCollection,
        extraContext: { lang: 'en' },
        data: CHROME,
        values: {},
    },
    HouseFrontDoorCollectionWidget: {
        body: HouseFrontDoorCollection,
        extraContext: { lang: 'en' },
        data: CHROME,
        values: {},
    },
    HouseGoodNightCollectionWidget: {
        body: HouseGoodNightCollection,
        extraContext: { lang: 'en' },
        data: CHROME,
        values: {},
    },
};
