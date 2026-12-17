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
 * of an entry keyed by the family's set id (`widgets/families/heating/shared/heatingSet`, `widgets/families/datetime/shared/datetimeSet`,
 * `widgets/families/house/shared/houseSet`),
 * with the same remote `name` and URL. All rosters are exposed alike.
 *
 * Membership note: this is the *module* roster, not the `tpl…` type-id roster in
 * types/widget-registry.d.ts — those are different sets (e.g. Template is a tpl
 * type but not shipped; ThemeConfigWizard ships but is not a tpl widget) and are
 * deliberately kept separate.
 */

// Modules exposed as vis-2 components of the collection set. Each lives in its set's folder
// (see widgetFolder). Order mirrors io-package.json.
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

// Modules exposed as vis-2 components of the heating set.
export const heatingWidgets = [
    'HeatingThermostatCollectionWidget',
    'HeatingRoomOverviewCollectionWidget',
    'HeatingFloorCollectionWidget',
    'HeatingBoostHolidayCollectionWidget',
    'HeatingHistoryCollectionWidget',
    'HeatingDeviceStatusCollectionWidget',
    'HeatingServiceMessagesCollectionWidget',
] as const;

// Modules exposed as vis-2 components of the date-and-time set.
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

// Modules exposed as vis-2 components of the house set.
export const houseWidgets = [
    'HouseOverviewCollectionWidget',
    'HouseOpenItemsCollectionWidget',
    'HouseLightTraceCollectionWidget',
    'HouseRoomCollectionWidget',
    'HouseFrontDoorCollectionWidget',
    'HouseGoodNightCollectionWidget',
    'HouseGardenCollectionWidget',
] as const;

// Modules of every widget family (ADR-0122): each family is a palette set of its own beside the
// collection set. The tests that hold for every family read their types here, so a new family's
// roster joins this one.
export const familyWidgets = [...heatingWidgets, ...datetimeWidgets, ...houseWidgets] as const;

// Every module exposed as a vis-2 component: the collection set, then the families.
export const widgets = [...collectionWidgets, ...familyWidgets] as const;

// Modules exposed via MF but NOT registered as vis-2 components. These don't
// follow the widget path convention, so each carries an explicit path.
export const helpers = [{ name: 'translations', path: './src/translations' }] as const;

// The template widget: a tpl type that is not shipped (no module of {@link widgets}, no expose),
// whose folder sits with the collection set's. Tests that cover every widget type load it too.
export const templateWidget = 'TemplateCollectionWidget';

// The folder below src/ that holds the module folders of each set (ADR-0146): the collection set
// in widgets/collection, each family in widgets/families/<family>. A module folder keeps the
// module's name, so the expose key stays `./<name>` wherever the folder sits.
const setFolders = [
    { folder: 'widgets/collection', roster: [...collectionWidgets, templateWidget] },
    { folder: 'widgets/families/heating', roster: heatingWidgets },
    { folder: 'widgets/families/datetime', roster: datetimeWidgets },
    { folder: 'widgets/families/house', roster: houseWidgets },
] as const;

/**
 * The folder of a module below src/, behind its set's folder.
 *
 * @param name - A module of {@link widgets}, or the {@link templateWidget}.
 * @returns For example `widgets/families/heating/HeatingThermostatCollectionWidget`.
 */
export const widgetFolder = (name: string): string => {
    const set = setFolders.find(({ roster }) => (roster as readonly string[]).includes(name));
    if (!set) {
        throw new Error(`${name} is no module of the roster`);
    }
    return `${set.folder}/${name}`;
};

const widgetPath = (name: string): string => `./src/${widgetFolder(name)}/${name}`;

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
