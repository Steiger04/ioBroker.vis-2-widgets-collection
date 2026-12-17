import type { CommonFieldsRxData } from './common-fields';
import type { BaseFieldsRxData } from './base-fields';
import type { ActiveStateFieldsRxData } from './active-state-fields';
import type { CommonObjectFieldsRxData } from './common-object-fields';
import type { StateFieldsRxData } from './state-fields';
import type { DelayFieldsRxData } from './delay-fields';
import type { GaugeFieldsRxData } from './gauge-fields';
import type { SliderFieldsRxData } from './slider-fields';
import type { SwitchFieldsRxData } from './switch-fields';
import type { CheckboxFieldsRxData } from './checkbox-fields';
import type { DialogFieldsRxData } from './dialog-fields';
import type { SelectFieldsRxData } from './select-fields';
import type { RadioGroupFieldsRxData } from './radio-group-fields';
import type { ButtonGroupFieldsRxData } from './button-group-fields';
import type { Light2FieldsRxData } from './light2-fields';
import type { JsonTableFieldsRxData } from './json-table-fields';
import type { InputFieldsRxData } from './input-fields';
import type { EchartsFieldsRxData } from './echarts-fields';
import type { ThemeOrderFieldsRxData } from './theme-order-fields';
import type { HeatingThermostatFieldsRxData } from './heating-thermostat-fields';
import type { HeatingRoomOverviewFieldsRxData } from './heating-room-overview-fields';
import type { HeatingFloorFieldsRxData } from './heating-floor-fields';
import type { HeatingBoostHolidayFieldsRxData } from './heating-boost-holiday-fields';
import type { HeatingHistoryFieldsRxData } from './heating-history-fields';
import type { HeatingDeviceStatusFieldsRxData } from './heating-device-status-fields';
import type { HeatingServiceMessagesFieldsRxData } from './heating-service-messages-fields';
import type { DateTimeDayViewFieldsRxData } from './date-time-day-view-fields';
import type { DateTimeDayRingFieldsRxData } from './date-time-day-ring-fields';
import type { DateTimePointsFieldsRxData } from './date-time-points-fields';
import type { DateTimeWorldClockFieldsRxData } from './date-time-world-clock-fields';
import type { DateTimeCalendarFieldsRxData } from './date-time-calendar-fields';
import type { DateTimeAlarmFieldsRxData } from './date-time-alarm-fields';
import type { DateTimePeriodFieldsRxData } from './date-time-period-fields';
import type { DateTimeSunMoonFieldsRxData } from './date-time-sun-moon-fields';
import type { HouseFrontDoorFieldsRxData } from './house-front-door-fields';
import type { HouseOpenItemsFieldsRxData } from './house-open-items-fields';
import type { HouseLightTraceFieldsRxData } from './house-light-trace-fields';
import type { HouseRoomFieldsRxData } from './house-room-fields';
import type { HouseGardenFieldsRxData } from './house-garden-fields';
import type { HouseGoodNightFieldsRxData } from './house-good-night-fields';
import type { HouseOverviewFieldsRxData } from './house-overview-fields';

/**
 * Registry of all available field definitions for vis-2 Collection widgets.
 * Used for automatic type generation and widget composition.
 *
 * @remarks
 * Maps logical field names to their rxData type definitions. New widget-specific
 * field groups (gauge, slider, switch, etc.) are added here and re-exported for
 * consumers to compose widget data types.
 *
 * Usage:
 * - `FieldDefinitions['common']` → CommonFieldsRxData
 * - `FieldDefinitions['commonObject']` → CommonObjectFieldsRxData
 * @example
 * ```typescript
 * import type { FieldDefinitions } from './field-definitions';
 *
 * // Access field definitions
 * type CommonFields = FieldDefinitions['common'];
 * type ObjectFields = FieldDefinitions['commonObject'];
 *
 * // Use in widget data composition
 * import type { CommonFieldsRxData, CommonObjectFieldsRxData } from './field-definitions';
 *
 * interface MyWidgetData extends CommonFieldsRxData, CommonObjectFieldsRxData {
 *     customProp: string;
 * }
 * ```
 */
export interface FieldDefinitions {
    /**
     * Base field types (static properties without index)
     *
     * @remarks
     * Contains ~30 static properties for global widget configuration.
     * Used in CollectionBase and other base components.
     * Separated from CommonFieldsRxData for better structure.
     * @see {@link BaseFieldsRxData}
     */
    base: BaseFieldsRxData;

    /**
     * Active-State field types (overrides for active state)
     *
     * @remarks
     * Contains 19 properties for styling widgets in active state.
     * Used by SliderCollectionWidget and ButtonGroupCollectionWidget.
     * Generated via commonFields({ groupName: 'Active', allFields: false }).
     * @see {@link ActiveStateFieldsRxData}
     */
    activeState: ActiveStateFieldsRxData;

    /**
     * Common field types (icons, headers, footers, backgrounds, etc.)
     *
     * @remarks
     * Contains ~35 dynamic properties with `${number}` index signatures
     * and 2 static properties for signals.
     * @see {@link CommonFieldsRxData}
     */
    common: CommonFieldsRxData;

    /**
     * Common object field types (OID, unit, values, etc.)
     *
     * @remarks
     * Contains 8 static properties for main configuration and
     * 3 dynamic index signatures for objects, aliases, and values.
     * @see {@link CommonObjectFieldsRxData}
     * @see {@link AllowedType}
     */
    commonObject: CommonObjectFieldsRxData;

    /** State field types (state handling, push button) */
    state: StateFieldsRxData;

    /** Delay field types (sample interval, write delay) */
    delay: DelayFieldsRxData;

    /** Gauge-specific field types (~80 properties) */
    gauge: GaugeFieldsRxData;

    /** Slider-specific field types (orientation, marks, icons) */
    slider: SliderFieldsRxData;

    /** Switch-specific field types (thumb, track) */
    switch: SwitchFieldsRxData;

    /** Checkbox-specific field types (label placement) */
    checkbox: CheckboxFieldsRxData;

    /** Dialog-specific field types (view, dimensions) */
    dialog: DialogFieldsRxData;

    /** Select-specific field types (arrow color, cid) */
    select: SelectFieldsRxData;

    /** Radio group-specific field types (orientation, colors) */
    radioGroup: RadioGroupFieldsRxData;

    /** Button group-specific field types (variant, orientation) */
    buttonGroup: ButtonGroupFieldsRxData;

    /** Light2-specific field types (RGB/HSV/CCT color control) */
    light2: Light2FieldsRxData;

    /** JSON Table field types (DataGrid layout, pagination, styling) */
    jsonTable: JsonTableFieldsRxData;

    /** Input-specific field types (text/number input behavior, numeric range) */
    input: InputFieldsRxData;

    /** Echarts-specific field types (line-chart time-series, multi-OID series, data modes) */
    echarts: EchartsFieldsRxData;

    /** Theme-Auftrag field types (the settings the assistant filled, unchecked) */
    themeOrder: ThemeOrderFieldsRxData;

    /** Raumthermostat field types (binding per Thermostat-Bedeutung, valve list, widget values) */
    heatingThermostat: HeatingThermostatFieldsRxData;

    /** Raumübersicht field types (numbered list entries, widget values) */
    heatingRoomOverview: HeatingRoomOverviewFieldsRxData;

    /** Fußbodenheizung field types (numbered zones, circuits, widget values) */
    heatingFloor: HeatingFloorFieldsRxData;

    /** Boost und Urlaub field types (scaffold: Kartenkopf texts, widget values) */
    heatingBoostHoliday: HeatingBoostHolidayFieldsRxData;

    /** Verlauf field types (scaffold: Kartenkopf texts, widget values) */
    heatingHistory: HeatingHistoryFieldsRxData;

    /** Gerätestatus field types (scaffold: Kartenkopf texts, widget values) */
    heatingDeviceStatus: HeatingDeviceStatusFieldsRxData;

    /** Servicemeldungen field types (scaffold: Kartenkopf texts, widget values) */
    heatingServiceMessages: HeatingServiceMessagesFieldsRxData;

    /** Uhr und Tagesblick field types (clock, date, sun, appointments, holiday) */
    dateTimeDayView: DateTimeDayViewFieldsRxData;

    /** Tagesring field types (ring or clock face, clock and date, sun, appointments) */
    dateTimeDayRing: DateTimeDayRingFieldsRxData;

    /** Zeitpunkte field types (the widget's own, its numbered entries, the time) */
    dateTimePoints: DateTimePointsFieldsRxData;
    /** Weltzeit field types (places, clock) */
    dateTimeWorldClock: DateTimeWorldClockFieldsRxData;
    /** Kalender field types (the bound date, the month, appointments and holidays, clock) */
    dateTimeCalendar: DateTimeCalendarFieldsRxData;

    /** Wecker field types (Stellwerte, options, clock) */
    dateTimeAlarm: DateTimeAlarmFieldsRxData;
    /** Zeitraum field types (Art, Von, Bis, Wochentage, Aktiv, operating options, clock) */
    dateTimePeriod: DateTimePeriodFieldsRxData;
    /** Sonne & Mond field types (Darstellung, clock, Standort) */
    dateTimeSunMoon: DateTimeSunMoonFieldsRxData;

    /** Haus field types (the widget's own; its devices stand in the installation's device list) */
    houseOverview: HouseOverviewFieldsRxData;
    /** Noch offen field types (the widget's own; its devices stand in the installation's device list) */
    houseOpenItems: HouseOpenItemsFieldsRxData;

    /** Lichtspur field types (the widget's own; its devices stand in the installation's device list) */
    houseLightTrace: HouseLightTraceFieldsRxData;
    houseRoom: HouseRoomFieldsRxData;

    /** Garten field types (the widget's own; its devices stand in the installation's device list) */
    houseGarden: HouseGardenFieldsRxData;

    /** Haustür field types (the widget's own; its devices stand in the installation's device list) */
    houseFrontDoor: HouseFrontDoorFieldsRxData;

    /** Gute Nacht field types (the widget's own; its devices stand in the installation's device list) */
    houseGoodNight: HouseGoodNightFieldsRxData;
}

/**
 * Re-export all types from common-fields for convenience.
 */
export type * from './common-fields';

/**
 * Re-export all types from base-fields for convenience.
 */
export type * from './base-fields';

/**
 * Re-export active-state field types.
 */
export type * from './active-state-fields';

/**
 * Re-export all types from common-object-fields for convenience.
 */
export type * from './common-object-fields';

/**
 * Re-export all widget-specific field types (Phase 3).
 */
export type * from './state-fields';
export type * from './delay-fields';
export type * from './gauge-fields';
export type * from './slider-fields';
export type * from './switch-fields';
export type * from './checkbox-fields';
export type * from './dialog-fields';
export type * from './select-fields';
export type * from './radio-group-fields';
export type * from './button-group-fields';
export type * from './light2-fields';
export type * from './json-table-fields';
export type * from './input-fields';
export type * from './echarts-fields';
export type * from './theme-order-fields';
export type * from './heating-thermostat-fields';

/**
 * Re-export ExtendedField type for custom field definitions.
 */
export type * from './extended-field';
