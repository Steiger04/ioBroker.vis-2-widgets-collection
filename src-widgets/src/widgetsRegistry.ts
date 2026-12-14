/**
 * Single source of truth for the Module-Federation widget roster.
 *
 * Two consumers read this module:
 *  - vite.config.ts imports {@link buildExposes} to derive the MF `exposes` map.
 *  - widgetsRegistry.test.ts asserts io-package.json `components` stays in sync.
 *
 * io-package.json cannot `require` TypeScript, so it remains hand-written and is
 * validated against the rosters by the test (the one unavoidable manual copy).
 *
 * One remote bundle, a palette set per roster (ADR-0118 addendum): the collection widgets
 * are the components of the `vis2CollectionWidget` entry, those of each family the components
 * of an entry keyed by the family's set id (`widgets/families/heating/shared/heatingSet`, `widgets/families/datetime/shared/datetimeSet`),
 * with the same remote `name` and URL. All rosters are exposed alike.
 *
 * Membership note: this is the *module* roster, not the `tpl…` type-id roster in
 * types/widget-registry.d.ts — those are different sets (e.g. Template is a tpl
 * type but not shipped; ThemeConfigWizard ships but is not a tpl widget) and are
 * deliberately kept separate.
 */

// Modules exposed as vis-2 components of the collection set. Each follows the path
// convention `./src/${name}/${name}` (see widgetPath). Order mirrors io-package.json.
export const collectionWidgets = [
    'StateCollectionWidget',
    'SliderCollectionWidget',
    'InputCollectionWidget',
    'ButtonGroupCollectionWidget',
    'SwitchCollectionWidget',
    'CheckboxCollectionWidget',
    'DialogCollectionWidget',
    'SelectCollectionWidget',
    'RadioGroupCollectionWidget',
    'GaugeCollectionWidget',
    'Light2CollectionWidget',
    'JsonTableCollectionWidget',
    'EchartsCollectionWidget',
    'ThemeConfigWizard',
] as const;

// Modules exposed as vis-2 components of the heating set, same path convention.
export const heatingWidgets = [
    'HeatingThermostatCollectionWidget',
    'HeatingRoomOverviewCollectionWidget',
    'HeatingFloorCollectionWidget',
    'HeatingBoostHolidayCollectionWidget',
    'HeatingHistoryCollectionWidget',
    'HeatingDeviceStatusCollectionWidget',
    'HeatingServiceMessagesCollectionWidget',
] as const;

// Modules exposed as vis-2 components of the date-and-time set, same path convention.
export const datetimeWidgets = [
    'DateTimeDayViewCollectionWidget',
    'DateTimeDayRingCollectionWidget',
    'DateTimePointsCollectionWidget',
    'DateTimeWorldClockCollectionWidget',
    'DateTimeCalendarCollectionWidget',
    'DateTimeAlarmCollectionWidget',
    'DateTimePeriodCollectionWidget',
    'DateTimeSunMoonCollectionWidget',
] as const;

// Modules of every widget family (ADR-0122): each family is a palette set of its own beside the
// collection set. The tests that hold for every family read their types here, so a new family's
// roster joins this one.
export const familyWidgets = [...heatingWidgets, ...datetimeWidgets] as const;

// Every module exposed as a vis-2 component: the collection set, then the families.
export const widgets = [...collectionWidgets, ...familyWidgets] as const;

// Modules exposed via MF but NOT registered as vis-2 components. These don't
// follow the widget path convention, so each carries an explicit path.
export const helpers = [{ name: 'translations', path: './src/translations' }] as const;

const widgetPath = (name: string): string => `./src/${name}/${name}`;

// Builds the Module-Federation `exposes` map from the roster. Lives here (not in
// vite.config.ts) so the test can exercise it without importing vite.config,
// which pulls in the federation plugin and crashes the node test env.
export const buildExposes = (): Record<string, string> => {
    const exposes: Record<string, string> = {};
    for (const name of widgets) {
        exposes[`./${name}`] = widgetPath(name);
    }
    for (const helper of helpers) {
        exposes[`./${helper.name}`] = helper.path;
    }
    return exposes;
};
