/**
 * Widget Registry Module
 *
 * Central registry that maps widget IDs to their composed field definitions.
 * This module provides automatic widget data type generation using type-level programming.
 *
 * @module widget-registry
 * @see {@link field-definitions/index.d.ts} for available field definitions
 * @see {@link context-types.d.ts} for React Context integration
 * @remarks
 * Added in Phase 4 of the type system migration.
 * @example
 * ```typescript
 * // Get widget data type automatically
 * import type { WidgetRegistry, WidgetDataFor } from 'vis-2-widgets-collection/types';
 *
 * // Direct registry access
 * type StateWidgetData = WidgetRegistry['tplStateCollectionWidget'];
 * // Result: CommonFieldsRxData & CommonObjectFieldsRxData & StateFieldsRxData & DelayFieldsRxData
 *
 * // Using helper type
 * type SliderWidgetData = WidgetDataFor<'tplSliderCollectionWidget'>;
 * ```
 */

import type { FieldDefinitions } from './field-definitions';
import type { UnionToIntersection } from './widget-builder';

/**
 * Central mapping table defining which field definitions each widget uses.
 *
 * @remarks
 * This is the **single source of truth** for widget composition.
 * Adding a new widget requires only adding one entry here - all types
 * are automatically generated from this mapping.
 *
 * Field Names Reference:
 * - `base`: Base fields (static properties without index) - ~30 properties
 * - `common`: Common fields (alias, style, visibility, etc.) - ~30 properties
 * - `commonObject`: Object-related fields (oid, writeDelay, states) - ~15 properties
 * - `state`: State display fields (onlyStates, showIcon) - ~5 properties
 * - `checkbox`: Checkbox-specific fields (checkedValue, uncheckedValue) - ~3 properties
 * - `switch`: Switch-specific fields (readOnly, switchLabel) - ~4 properties
 * - `slider`: Slider-specific fields (min, max, step, orientation) - ~7 properties
 * - `radioGroup`: Radio group fields (options, orientation) - ~5 properties
 * - `buttonGroup`: Button group fields (buttons, activeButton) - ~6 properties
 * - `select`: Select dropdown fields (options, emptyValue) - ~4 properties
 * - `gauge`: Gauge visualization fields (gaugeType, min, max, thresholds) - ~80 properties
 * - `dialog`: Dialog/modal fields (dialogTitle, dialogContent) - ~5 properties
 * - `light2`: Advanced light control fields (brightness, color, effects) - ~24 properties
 * - `delay`: Delay behavior fields (delay, delayEnabled) - ~2 properties
 * - `themeOrder`: The settings of a Theme-Auftrag, as the assistant wrote them
 * @example
 * ```typescript
 * // Check which fields a widget uses
 * type StateFields = WidgetFieldMappings['tplStateCollectionWidget'];
 * // Result: ['common', 'commonObject', 'state', 'delay']
 * ```
 */
export interface WidgetFieldMappings {
    /**
     * Template Widget - Base widget with minimal fields
     * Fields: base (30) + common (30) + commonObject (15) = ~75 properties
     */
    tplTemplateCollectionWidget: ['base', 'common', 'commonObject'];

    /**
     * State Widget - Display and monitor state values
     * Fields: base (30) + common (30) + commonObject (15) + state (5) + delay (2) = ~82 properties
     */
    tplStateCollectionWidget: ['base', 'common', 'commonObject', 'state', 'delay'];

    /**
     * Checkbox Widget - Boolean state control via checkbox
     * Fields: base (30) + common (30) + commonObject (15) + checkbox (3) + delay (2) = ~80 properties
     */
    tplCheckboxCollectionWidget: ['base', 'common', 'commonObject', 'checkbox', 'delay'];

    /**
     * Switch Widget - Boolean state control via switch/toggle
     * Fields: base (30) + common (30) + commonObject (15) + switch (4) + delay (2) = ~81 properties
     */
    tplSwitchCollectionWidget: ['base', 'common', 'commonObject', 'switch', 'delay'];

    /**
     * Slider Widget - Numeric state control via slider
     * Fields: base (30) + common (30) + commonObject (15) + slider (7) + activeState (19) + delay (2) = ~103 properties
     */
    tplSliderCollectionWidget: ['base', 'common', 'commonObject', 'slider', 'activeState', 'delay'];

    /**
     * Radio Group Widget - Single selection from options
     * Fields: base (30) + common (30) + commonObject (15) + radioGroup (5) + delay (2) = ~82 properties
     */
    tplRadioGroupCollectionWidget: ['base', 'common', 'commonObject', 'radioGroup', 'delay'];

    /**
     * Button Group Widget - Multiple action buttons
     * Fields: base (30) + common (30) + commonObject (15) + buttonGroup (6) + activeState (19) + delay (2) = ~102 properties
     */
    tplButtonGroupCollectionWidget: ['base', 'common', 'commonObject', 'buttonGroup', 'activeState', 'delay'];

    /**
     * Select Widget - Dropdown selection control
     * Fields: base (30) + common (30) + commonObject (15) + select (4) + delay (2) = ~81 properties
     */
    tplSelectCollectionWidget: ['base', 'common', 'commonObject', 'select', 'delay'];

    /**
     * Gauge Widget - Visual value representation with thresholds
     * Fields: base (30) + common (30) + commonObject (15) + gauge (80) = ~155 properties
     */
    tplGaugeCollectionWidget: ['base', 'common', 'commonObject', 'gauge'];

    /**
     * Dialog Widget - Modal/dialog display and interaction
     * Fields: base (30) + common (30) + commonObject (15) + dialog (5) = ~80 properties
     */
    tplDialogCollectionWidget: ['base', 'common', 'commonObject', 'dialog'];

    /**
     * Light2 Widget - Advanced light control (brightness, color, effects)
     * Fields: base (30) + common (30) + commonObject (15) + light2 (24) + delay (2) = ~101 properties
     */
    tplLight2CollectionWidget: ['base', 'common', 'commonObject', 'light2', 'delay'];

    /**
     * JSON Table Widget - Dynamic table display from JSON state values
     * Fields: base (30) + common (30) + commonObject (15) + jsonTable (~25) = ~100 properties
     */
    tplJsonTableCollectionWidget: ['base', 'common', 'commonObject', 'jsonTable'];

    /**
     * Input Widget - Text/number input with optional OK-button commit
     * Fields: base (30) + common (30) + commonObject (15) + input (4) + state (5) + delay (2) = ~86 properties
     */
    tplInputCollectionWidget: ['base', 'common', 'commonObject', 'input', 'state', 'delay'];

    /**
     * Echarts Widget - Apache ECharts line-chart time-series (history / json modes)
     *
     * @remarks
     * The collection's first multi-OID widget. Series OIDs live as indexed `oid1..oidN` fields
     * inside the `echarts` group, plus the base64 `seriesConfig` / `toolboxConfig` blobs.
     *
     * `commonObject` is included for type compatibility only: the shared hooks
     * (useData, useValueState) and CollectionBase are typed against the AllCollectionContextProps
     * union and assume every member carries the common-object fields (oidObject, unit,
     * values_count, …). echarts never edits a single OID — those fields stay optional/undefined
     * at runtime (no visAttrs entry renders them); the modal editor manages series OIDs via the
     * indexed group.
     * Fields: base (30) + common (30) + commonObject (15) + echarts (multi-OID series + modes) ≈ 90
     */
    tplEchartsCollectionWidget: ['base', 'common', 'commonObject', 'echarts'];

    /**
     * Raumthermostat - the first heating type (ADR-0118): one room's thermostat, bound per Thermostat-Bedeutung
     *
     * @remarks
     * `commonObject` for type compatibility only, as with echarts: the main Bedeutung is `soll`, not
     * `oid` (ADR-0123 Nr. 5); its `sollObject` and the other Bedeutungen' objects are typed by the
     * `${string}Object` index of the common-object fields.
     */
    tplHeatingThermostatCollectionWidget: ['base', 'common', 'commonObject', 'heatingThermostat'];

    /**
     * Raumübersicht - the heating house type of every Heizzone (ADR-0118, ADR-0121)
     *
     * @remarks
     * `commonObject` for type compatibility only, as with the Raumthermostat: an entry's main
     * Bedeutung is `soll{n}`, not `oid`; its objects are typed by the `${string}Object` index.
     */
    tplHeatingRoomOverviewCollectionWidget: ['base', 'common', 'commonObject', 'heatingRoomOverview'];

    /**
     * Fußbodenheizung - the heating house type of a floor distributor's circuits and zones (ADR-0118,
     * ADR-0121)
     *
     * @remarks
     * `commonObject` for type compatibility only, as with the Raumübersicht.
     */
    tplHeatingFloorCollectionWidget: ['base', 'common', 'commonObject', 'heatingFloor'];

    /**
     * Boost und Urlaub - a Heizzone's Boost and Urlaub, planned and started (ADR-0118 Nachtrag 2026-11-29)
     *
     * @remarks
     * `commonObject` for type compatibility only, as with the Raumthermostat: the main Bedeutung is
     * `soll`, not `oid`.
     */
    tplHeatingBoostHolidayCollectionWidget: ['base', 'common', 'commonObject', 'heatingBoostHoliday'];

    /**
     * Verlauf - a Heizzone's Ist, Soll and valve from the Aufzeichnung (ADR-0118 Nachtrag 2026-11-29)
     *
     * @remarks
     * `commonObject` for type compatibility only: the main Bedeutung is `ist`, not `oid`.
     */
    tplHeatingHistoryCollectionWidget: ['base', 'common', 'commonObject', 'heatingHistory'];

    /**
     * Gerätestatus - one device with its condition (ADR-0118 Nachtrag 2026-11-29)
     *
     * @remarks
     * `commonObject` for type compatibility only: the main Bedeutung is `erreichbarkeit`, not `oid`.
     */
    tplHeatingDeviceStatusCollectionWidget: ['base', 'common', 'commonObject', 'heatingDeviceStatus'];

    /**
     * Servicemeldungen - the active Meldungen of a list of devices (ADR-0118 Nachtrag 2026-11-29, ADR-0121)
     *
     * @remarks
     * `commonObject` for type compatibility only, as with the Raumübersicht: an entry's main
     * Bedeutung is `erreichbarkeit{n}`, not `oid`.
     */
    tplHeatingServiceMessagesCollectionWidget: ['base', 'common', 'commonObject', 'heatingServiceMessages'];

    /**
     * Uhr und Tagesblick - the time of day and what belongs to the day (ADR-0127)
     *
     * @remarks
     * `commonObject` for type compatibility only: it shows the time without any OID.
     */
    tplDateTimeDayViewCollectionWidget: ['base', 'common', 'commonObject', 'dateTimeDayView'];

    /**
     * Tagesring - the day as a 24-hour ring or as an analogue clock face (ADR-0127)
     *
     * @remarks
     * `commonObject` for type compatibility only: it shows the time without any OID.
     */
    tplDateTimeDayRingCollectionWidget: ['base', 'common', 'commonObject', 'dateTimeDayRing'];

    /**
     * Zeitpunkte - a list of entries, each showing how long a point in time is ahead or ago (ADR-0131)
     *
     * @remarks
     * `commonObject` for type compatibility only: its entries' data points are numbered id fields of its own.
     */
    tplDateTimePointsCollectionWidget: ['base', 'common', 'commonObject', 'dateTimePoints'];

    /**
     * Weltzeit - the time of day at several Orte of the world (ADR-0127)
     *
     * @remarks
     * `commonObject` for type compatibility only: it shows the time without any OID.
     */
    tplDateTimeWorldClockCollectionWidget: ['base', 'common', 'commonObject', 'dateTimeWorldClock'];

    /**
     * Kalender - a Monatsblatt with the Termine of its days and the Tagesdetails of a Blicktag (ADR-0139)
     *
     * @remarks
     * `commonObject` for type compatibility only: its date is an id field of its own (a Stellwert).
     */
    tplDateTimeCalendarCollectionWidget: ['base', 'common', 'commonObject', 'dateTimeCalendar'];

    /**
     * Wecker - sets one Tageszeit with Wochentage and Aktiv (ADR-0127, ADR-0136)
     *
     * @remarks
     * `commonObject` for type compatibility only: its Stellwerte are id fields of their own (Hilfs-OIDs).
     */
    tplDateTimeAlarmCollectionWidget: ['base', 'common', 'commonObject', 'dateTimeAlarm'];

    /**
     * Zeitraum - Von and Bis as Kalendertage, Tageszeiten or Zeitpunkte, its Lage and Aktiv (ADR-0137, ADR-0138)
     *
     * @remarks
     * `commonObject` for type compatibility only: its Stellwerte are id fields of their own.
     */
    tplDateTimePeriodCollectionWidget: ['base', 'common', 'commonObject', 'dateTimePeriod'];

    /**
     * Sonne & Mond - the moon as a picture, its cycle, or the sun over the house (ADR-0145)
     *
     * @remarks
     * `commonObject` for type compatibility only: it shows what it computes without any OID.
     */
    tplDateTimeSunMoonCollectionWidget: ['base', 'common', 'commonObject', 'dateTimeSunMoon'];

    /**
     * Haus - what is open, on or not locked in the house, and smoke (ADR-0147)
     *
     * @remarks
     * `commonObject` for type compatibility only: its devices stand in the device list of the installation.
     */
    tplHouseOverviewCollectionWidget: ['base', 'common', 'commonObject', 'houseOverview'];

    /**
     * Noch offen - the list of what is open, on or not locked, with since when (ADR-0147)
     *
     * @remarks
     * `commonObject` for type compatibility only: its devices stand in the device list of the installation.
     */
    tplHouseOpenItemsCollectionWidget: ['base', 'common', 'commonObject', 'houseOpenItems'];

    /**
     * Lichtspur - the last 24 hours of light, windows and front door (ADR-0147)
     *
     * @remarks
     * `commonObject` for type compatibility only: its devices stand in the device list of the installation.
     */
    tplHouseLightTraceCollectionWidget: ['base', 'common', 'commonObject', 'houseLightTrace'];
    tplHouseRoomCollectionWidget: ['base', 'common', 'commonObject', 'houseRoom'];

    /**
     * Garten - the beds with the moisture of their soil, and the light outside (ADR-0147)
     *
     * @remarks
     * `commonObject` for type compatibility only: its devices stand in the device list of the installation.
     */
    tplHouseGardenCollectionWidget: ['base', 'common', 'commonObject', 'houseGarden'];

    /**
     * Haustür - the front door and whether one can go: what is still open, the lamps and the lock (ADR-0147)
     *
     * @remarks
     * `commonObject` for type compatibility only: its devices stand in the device list of the installation.
     */
    tplHouseFrontDoorCollectionWidget: ['base', 'common', 'commonObject', 'houseFrontDoor'];

    /**
     * Gute Nacht - a moon that gets fuller the less is open, and turns everything off (ADR-0147)
     *
     * @remarks
     * `commonObject` for type compatibility only: its devices stand in the device list of the installation.
     */
    tplHouseGoodNightCollectionWidget: ['base', 'common', 'commonObject', 'houseGoodNight'];

    /**
     * Theme-Auftrag - a placed Theme Studio type: a one-time order to change the stored theme
     *
     * @remarks
     * No collection widget: it has no body, no collection context and none of the shared field
     * groups — only the settings the assistant filled.
     */
    tplCollectionThemeWizard: ['themeOrder'];
}

/**
 * Auto-generated widget registry mapping widget IDs to their composed data types.
 *
 * @remarks
 * This type is automatically computed from {@link WidgetFieldMappings} using
 * type-level programming. Each widget's data type is an intersection of all
 * its specified field definitions.
 *
 * Type Generation Process:
 * 1. Iterate over each widget ID in WidgetFieldMappings
 * 2. Get the array of field names for that widget
 * 3. Map each field name to its corresponding type in FieldDefinitions
 * 4. Combine all field types using UnionToIntersection
 * @example
 * ```typescript
 * // Access widget data types
 * import type { WidgetRegistry } from 'vis-2-widgets-collection/types';
 *
 * // State widget combines 4 field definition types
 * type StateData = WidgetRegistry['tplStateCollectionWidget'];
 * // Expands to: CommonFieldsRxData & CommonObjectFieldsRxData & StateFieldsRxData & DelayFieldsRxData
 *
 * // Use in widget class
 * class StateWidget extends Generic<StateData> {
 *     // TypeScript knows about all properties:
 *     // - alias1...alias20 (common)
 *     // - oid1...oid20 (commonObject)
 *     // - onlyStates, showIcon (state)
 *     // - delay, delayEnabled (delay)
 * }
 * ```
 * @example
 * ```typescript
 * // Check widget data at compile time
 * import { expectType } from 'tsd';
 * import type { CommonFieldsRxData, StateFieldsRxData } from './field-definitions';
 *
 * type StateData = WidgetRegistry['tplStateCollectionWidget'];
 *
 * // Verify composition
 * expectAssignable<CommonFieldsRxData>(null as any as StateData);
 * expectAssignable<StateFieldsRxData>(null as any as StateData);
 *
 * // Access dynamic properties
 * declare const data: StateData;
 * expectType<string | undefined>(data.alias1);
 * expectType<string | undefined>(data.oid1);
 * expectType<boolean | undefined>(data.onlyStates);
 * ```
 */
export type WidgetRegistry = {
    [K in keyof WidgetFieldMappings]: WidgetFieldMappings[K][number] extends keyof FieldDefinitions
        ? UnionToIntersection<FieldDefinitions[WidgetFieldMappings[K][number]]>
        : never;
};

/**
 * Extract widget data type for a specific widget ID.
 *
 * @template T - Widget ID (must be a key in WidgetRegistry)
 * @example
 * ```typescript
 * import type { WidgetDataFor } from 'vis-2-widgets-collection/types';
 *
 * // Equivalent to WidgetRegistry['tplSliderCollectionWidget']
 * type SliderData = WidgetDataFor<'tplSliderCollectionWidget'>;
 *
 * // Use in generic functions
 * function createWidgetConfig<T extends keyof WidgetRegistry>(
 *     widgetId: T,
 *     data: Partial<WidgetDataFor<T>>
 * ) {
 *     // TypeScript knows exact properties for each widget
 * }
 * ```
 */
export type WidgetDataFor<T extends keyof WidgetRegistry> = WidgetRegistry[T];

/**
 * Extract field names used by a specific widget.
 *
 * @template T - Widget ID (must be a key in WidgetFieldMappings)
 * @example
 * ```typescript
 * import type { WidgetFieldsFor } from 'vis-2-widgets-collection/types';
 *
 * // Get field names for state widget
 * type StateFields = WidgetFieldsFor<'tplStateCollectionWidget'>;
 * // Result: 'common' | 'commonObject' | 'state' | 'delay'
 *
 * // Use for validation
 * function validateWidgetFields<T extends keyof WidgetRegistry>(
 *     widgetId: T,
 *     field: WidgetFieldsFor<T>
 * ): boolean {
 *     // Compile-time check that field belongs to widget
 *     return true;
 * }
 * ```
 */
export type WidgetFieldsFor<T extends keyof WidgetRegistry> = WidgetFieldMappings[T][number];

/**
 * Union of all widget IDs in the registry.
 *
 * @example
 * ```typescript
 * import type { WidgetId } from 'vis-2-widgets-collection/types';
 *
 * // Type-safe widget ID handling
 * function getWidgetInfo(widgetId: WidgetId): string {
 *     // widgetId is guaranteed to be a valid widget ID
 *     return `Widget: ${widgetId}`;
 * }
 * ```
 */
export type WidgetId = keyof WidgetRegistry;

/**
 * Union of all widget data types in the registry.
 *
 * @example
 * ```typescript
 * import type { AnyWidgetData } from 'vis-2-widgets-collection/types';
 *
 * // Accept any widget data
 * function processWidgetData(data: AnyWidgetData): void {
 *     // data can be any widget's data type
 *     if ('onlyStates' in data) {
 *         // Type narrowing works
 *         console.log('State widget detected');
 *     }
 * }
 * ```
 */
export type AnyWidgetData = WidgetRegistry[keyof WidgetRegistry];

/**
 * Type guard to check if a widget ID is valid.
 *
 * @example
 * ```typescript
 * import type { IsValidWidgetId } from 'vis-2-widgets-collection/types';
 *
 * // Compile-time validation
 * type Valid = IsValidWidgetId<'tplStateCollectionWidget'>; // true
 * type Invalid = IsValidWidgetId<'tplInvalidWidget'>; // false
 * ```
 */
export type IsValidWidgetId<T extends string> = T extends keyof WidgetRegistry ? true : false;

/**
 * Get widget ID from widget data type (reverse lookup).
 *
 * @template T - Widget data type
 * @example
 * ```typescript
 * import type { WidgetIdFromData, WidgetRegistry } from 'vis-2-widgets-collection/types';
 *
 * // Get widget ID from data type
 * type StateWidgetId = WidgetIdFromData<WidgetRegistry['tplStateCollectionWidget']>;
 * // Result: 'tplStateCollectionWidget'
 * ```
 */
export type WidgetIdFromData<T> = {
    [K in keyof WidgetRegistry]: T extends WidgetRegistry[K] ? K : never;
}[keyof WidgetRegistry];
