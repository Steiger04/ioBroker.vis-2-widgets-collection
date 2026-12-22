// Folder rules of src-widgets/src (ADR-0146): `npm run lint` runs them via dependency-cruiser.
// Paths are relative to the repository root. Test files (`*.test.ts(x)`) are no users of the
// production code, so the widget and core direction rules judge production files only;
// testing/ and preview/ may import anything.

const SRC = 'src-widgets/src';
const TEST_FILE = '\\.test\\.tsx?$';
const TESTING = `^${SRC}/(?:testing/|.*/testing/)`;
const PREVIEW = `^${SRC}/preview/`;
// Test scenes that live next to the one widget they mount (place rule): test infrastructure,
// imported only by that widget's tests.
const LOCAL_TEST_SCENES = [
    `^${SRC}/widgets/families/datetime/DateTimeAlarmCollectionWidget/alarmScene\\.tsx$`,
    `^${SRC}/widgets/families/datetime/DateTimeCalendarCollectionWidget/calendarScene\\.tsx$`,
    `^${SRC}/widgets/families/datetime/DateTimeSunMoonCollectionWidget/sunMoonScene\\.tsx$`,
];
const NOT_PRODUCTION = [TEST_FILE, TESTING, PREVIEW, ...LOCAL_TEST_SCENES];
// The widget families below widgets/families/ (besides their common shared/), as a regex
// alternation without a group of its own: the rules wrap it as they need.
const FAMILIES = ['heating', 'datetime', 'house'].join('|');

// A widget folder: a module of the collection's Set or of a family (the families' shared/
// folders are excluded where the rules use this).
const WIDGET = `${SRC}/widgets/(?:collection|families/(?:${FAMILIES}))/[^/]+`;
const FAMILY_SHARED = `^${SRC}/widgets/families/[^/]+/shared/`;

// Where the pictures of the house are rendered (ADR-0148): the only place that knows three.js, and a part of the bundle
// that is loaded only when the first picture is asked for.
const WORKSHOP = `^${SRC}/widgets/families/house/shared/rendering/workshop/`;

// Core areas from bottom to top: an area imports only areas below it. A higher area may reach
// every lower one, so an edge against the order would close a cycle between areas. history has
// no core dependents and sits on top.
const CORE_AREAS = ['util', 'theme', 'state', 'ui', 'fields', 'widget', 'history'];

const coreAreaRules = CORE_AREAS.slice(0, -1).map((area, i) => ({
    name: `core-no-cycle-${area}`,
    comment: `No cycle between core areas: core/${area} imports ${i ? `only ${CORE_AREAS.slice(0, i).join(', ')}` : 'no other area'} (layers ${CORE_AREAS.join(' < ')}).`,
    severity: 'error',
    from: { path: `^${SRC}/core/${area}/`, pathNot: NOT_PRODUCTION },
    to: { path: `^${SRC}/core/(?:${CORE_AREAS.slice(i + 1).join('|')})/` },
}));

// Import form (ADR-0146 rule 5): inside one's own unit relative, across units `@/`. A unit is a
// widget folder, a family's shared/, widgets/families/shared, a core area or one of the folders
// below; the entry files directly in src/ form a unit of their own.
// UNIT is wrapped in a capturing group: dependency-cruiser fills `$1` in a rule's `to` with the
// first group its `from.path` matched, so `^$1/` there means the importer's own unit. That holds
// while UNIT opens the first group of `from.path`.
const UNIT = `(${SRC}/(?:core/[^/]+|widgets/collection/[^/]+|widgets/families/(?:${FAMILIES})/[^/]+|widgets/families/shared|testing|preview|types|i18n))`;
const ENTRY_FILE = `^${SRC}/[^/]+$`;
// translations.js is the module federation helper with a fixed path; its CommonJS requires of
// i18n/ stay relative.
const RELATIVE_BY_DESIGN = `^${SRC}/translations\\.js$`;

const importFormRules = [
    {
        name: 'alias-across-units',
        comment: 'An import that leaves its unit uses the @/ alias, not a relative path.',
        severity: 'error',
        from: { path: `^${UNIT}/` },
        to: { path: `^${SRC}/`, pathNot: `^$1/`, dependencyTypesNot: ['aliased'] },
    },
    {
        name: 'alias-from-entry-files',
        comment: 'An entry file in src/ imports from a folder below it with the @/ alias.',
        severity: 'error',
        from: { path: ENTRY_FILE, pathNot: RELATIVE_BY_DESIGN },
        to: { path: `^${SRC}/[^/]+/`, dependencyTypesNot: ['aliased'] },
    },
    {
        name: 'relative-inside-unit',
        comment: 'An import inside its own unit is relative, not @/.',
        severity: 'error',
        from: { path: `^${UNIT}/` },
        to: { path: `^$1/`, dependencyTypes: ['aliased'] },
    },
    {
        name: 'relative-between-entry-files',
        comment: 'The entry files in src/ import each other relatively, not with @/.',
        severity: 'error',
        from: { path: ENTRY_FILE },
        to: { path: ENTRY_FILE, dependencyTypes: ['aliased'] },
    },
];

/** @type {import('dependency-cruiser').IConfiguration} */
export default {
    forbidden: [
        {
            name: 'no-widget-to-other-widget',
            comment:
                'A widget never imports another widget: code two widgets need moves to the shared/ of their family or to core/.',
            severity: 'error',
            from: { path: `^(${WIDGET})/`, pathNot: [FAMILY_SHARED, ...NOT_PRODUCTION] },
            // `$1` is the importer's widget folder, the group around WIDGET in `from.path`.
            to: { path: `^${WIDGET}/`, pathNot: [`^$1/`, FAMILY_SHARED] },
        },
        {
            name: 'core-not-to-widgets',
            comment: 'core/ never imports from widgets/: the widgets build on the core, not the other way round.',
            severity: 'error',
            from: { path: `^${SRC}/core/`, pathNot: NOT_PRODUCTION },
            to: { path: `^${SRC}/widgets/` },
        },
        {
            name: 'families-shared-not-to-family',
            comment: 'widgets/families/shared/ serves every family and never imports from one of them.',
            severity: 'error',
            from: { path: `^${SRC}/widgets/families/shared/` },
            to: { path: `^${SRC}/widgets/families/(?:${FAMILIES})/` },
        },
        {
            name: 'no-family-to-other-family',
            comment:
                'The widget families never import each other: what two of them need lives in widgets/families/shared/.',
            severity: 'error',
            // `$1` is the importer's family, the group around FAMILIES in `from.path`.
            from: { path: `^${SRC}/widgets/families/(${FAMILIES})/` },
            to: { path: `^${SRC}/widgets/families/(?:${FAMILIES})/`, pathNot: `^${SRC}/widgets/families/$1/` },
        },
        {
            name: 'production-not-to-testing',
            comment:
                'Production code never imports test infrastructure (testing/ folders, a widget folder’s local test scenes).',
            severity: 'error',
            from: { pathNot: NOT_PRODUCTION },
            to: { path: [TESTING, ...LOCAL_TEST_SCENES] },
        },
        {
            name: 'three-only-in-the-workshop',
            comment: 'three.js is loaded only when a picture is rendered: nothing outside the workshop imports it.',
            severity: 'error',
            from: { pathNot: [WORKSHOP, ...NOT_PRODUCTION] },
            to: { path: '(?:^|/)node_modules/(?:@types/)?three/' },
        },
        {
            name: 'workshop-only-on-demand',
            comment: 'The workshop is loaded with import() only, or its code would come with every house widget.',
            severity: 'error',
            from: { pathNot: [WORKSHOP, ...NOT_PRODUCTION] },
            to: { path: WORKSHOP, dynamic: false },
        },
        ...coreAreaRules,
        ...importFormRules,
        {
            name: 'not-to-unresolvable',
            comment: 'Every import resolves (including the @/ alias): a rule cannot judge an edge it cannot see.',
            severity: 'error',
            from: {},
            to: { couldNotResolve: true },
        },
    ],
    options: {
        doNotFollow: { path: 'node_modules' },
        // type-only imports are dependencies too
        tsPreCompilationDeps: true,
        tsConfig: { fileName: 'src-widgets/tsconfig.json' },
    },
};
