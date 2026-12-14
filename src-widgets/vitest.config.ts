import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

// Vitest uses this file in preference to vite.config.ts, so the Module Federation
// plugin (build-time only, it crashes the node test env) never loads. Only the plugins tests actually need are wired here.
//
// Isolation split (measured 2026-10-10, i5-2500K/4 cores): the pure .ts logic
// tests share a worker's module cache (threads + isolate:false — warm full run
// 289 s → ~170 s), while the DOM-dependent tests keep per-file isolation: they
// rely on a fresh document.body, MUI theme context and the vi.mock module
// registry per file (sharing them measurably breaks the .tsx section tests).
//
// .ts test files with real document/window/localStorage usage; keep in sync
// when a test starts touching the DOM (it fails loudly under node — then move
// it here, or give it a happy-dom docblock if it joins the dom project).
const DOM_TS_TESTS = [
    'src/core/ui/SectionTabs.test.ts',
    'src/widgets/collection/DialogCollectionWidget/useDialogSession.hook.test.ts',
    'src/core/history/EChart.legendSelect.test.ts',
    'src/widgets/collection/EchartsCollectionWidget/editor/sections/series/SeriesDataFields.test.ts',
    'src/widgets/collection/EchartsCollectionWidget/timeFormat.test.ts',
    'src/widgets/collection/EchartsCollectionWidget/editor/useSplitPane.test.ts',
    'src/widgets/collection/EchartsCollectionWidget/optionBuilder.test.ts',
    'src/widgets/collection/EchartsCollectionWidget/useChartPipeline.hook.test.ts',
    'src/widgets/collection/EchartsCollectionWidget/useHistory.test.ts',
    'src/core/theme/useCollectionTheme.hook.test.ts',
    'src/core/state/useData/useData.hook.test.ts',
    'src/core/state/useDebounce.hook.test.ts',
    'src/widgets/collection/ThemeConfigWizard/useFloatingPanel.test.ts',
    'src/core/state/useValueState.hook.test.ts',
    'src/widgets/collection/InputCollectionWidget/useInlineEdit.hook.test.ts',
    'src/widgets/collection/JsonTableCollectionWidget/useViewState.hook.test.ts',
    'src/widgets/collection/Light2CollectionWidget/useLampSync.hook.test.ts',
    'src/core/state/allowedOidTypes.parity.test.ts',
    'src/core/fields/commonObjectFields.parity.test.ts',
    'src/testing/visRxWidgetStub.test.ts',
    'src/core/util/useEditorHistory.hook.test.ts',
    'src/widgets/collection/StateCollectionWidget/useStateTrigger.hook.test.ts',
    'src/widgets/collection/ThemeConfigWizard/useStudioSession.hook.test.ts',
    // Mocks Generic and every widget body (vi.mock / vi.doMock) to introspect getWidgetInfo():
    // it needs its own module registry, which the shared node cache (isolate: false) lacks.
    'src/core/fields/colorFieldTerminals.parity.test.ts',
    // Same introspection for the Zustandseditor's „Werte" group of the 11 state widgets.
    'src/core/fields/stateEditorFields.parity.test.ts',
    // Same introspection for the delay block of the widgets using delayFields.
    'src/core/fields/delayFields.parity.test.ts',
    // Same introspection: what the vis-2 assistant reads from each getWidgetInfo() (KI-Integration Naht 1).
    'src/core/fields/aiCatalogView.parity.test.ts',
    // Since ADR-0083 these load the editorial record (rail slots/summaries/heal read the
    // family profiles, which import the section modules) — DOM territory now. The chain
    // reaches them via editorState's heal dispatch and summaries' slot dispatch.
    'src/widgets/collection/EchartsCollectionWidget/families/editorial.test.ts',
    'src/widgets/collection/EchartsCollectionWidget/editor/editorState.test.ts',
    'src/widgets/collection/EchartsCollectionWidget/editor/summaries.test.ts',
    'src/widgets/collection/EchartsCollectionWidget/editor/lifecycleGuards.test.ts',
    'src/widgets/collection/EchartsCollectionWidget/editor/rawLevels.test.ts',
    'src/widgets/collection/EchartsCollectionWidget/editor/validation.test.ts',
    // The structure-event characterisation and the ticket-10 stack reproduction reach
    // editorState's heal dispatch — same chain.
    'src/widgets/collection/EchartsCollectionWidget/editor/structureEvents.characterization.test.ts',
    'src/widgets/collection/EchartsCollectionWidget/stackModeAcrossModes.test.ts',
    // Calls the moment-header tooltip with a hovered axisValue — the time header reads `window`.
    'src/widgets/collection/EchartsCollectionWidget/tooltipPercentGap.test.ts',
    // Loads the heating widget modules to tie each type's visSet to its io-package entry (Generic
    // extends window.visRxWidget, the dom project's stub).
    'src/widgetsRegistry.test.ts',
    // Runs the host's translation steps against the real I18n, which keeps its dictionary on `window`.
    'src/translations.test.ts',
    // The Heizzonen-Lesung translates a neutral value's display text (`translate` reads `window`).
    'src/widgets/families/heating/shared/zoneReading.test.ts',
    // The status rule of a Heizzone reads through the Heizzonen-Lesung and translates (same reason).
    'src/widgets/families/heating/shared/zoneStatus.test.ts',
    // The Gerätelesung and the Meldungs-Regel read through the same one-field reading (same reason).
    'src/widgets/families/heating/shared/deviceMessages.test.ts',
    // The Gerätebefund reads its devices through the same reading and the Meldungs-Regel (same reason).
    'src/widgets/families/heating/shared/deviceFinding.test.ts',
    // The Raumthermostat's actions read through the Heizzonen-Lesung (same reason).
    'src/widgets/families/heating/shared/thermostatActions.test.ts',
    // The steps of the Boost and the Urlaub surface read through the Heizzonen-Lesung (same reason).
    'src/widgets/families/heating/HeatingBoostHolidayCollectionWidget/surfaceSteps.test.ts',
];

// How long a test or a hook may take, in ms. The limit only ends what hangs; it measures nothing. A loaded CI runner
// needs up to ten times as long as a desktop, and the same commit takes 630 s on one runner and 1100 s on the next
// (36 s for the slowest test), so the limit stands far above all of them.
const TIMEOUT = 120_000;

// `@/…` names a module by its path under src/ (ADR-0146), as in tsconfig.json and vite.config.ts. Inline projects
// do not inherit the root config, so each project carries it.
const resolve = {
    alias: [{ find: /^@\//, replacement: fileURLToPath(new URL('./src/', import.meta.url)) }],
};

export default defineConfig({
    test: {
        globals: true,
        projects: [
            {
                plugins: [react()],
                resolve,
                test: {
                    name: 'node',
                    environment: 'node',
                    globals: true,
                    testTimeout: TIMEOUT,
                    hookTimeout: TIMEOUT,
                    // The wiki pages live outside src/; their structure tests run here too (ADR-0146).
                    include: ['src/**/*.test.ts', 'documentation/**/*.test.ts'],
                    exclude: DOM_TS_TESTS,
                    pool: 'threads',
                    isolate: false,
                },
            },
            {
                plugins: [react()],
                resolve,
                test: {
                    name: 'dom',
                    environment: 'happy-dom',
                    globals: true,
                    testTimeout: TIMEOUT,
                    hookTimeout: TIMEOUT,
                    include: ['src/**/*.test.tsx', ...DOM_TS_TESTS],
                    setupFiles: ['src/testing/visRxWidgetStub.ts', 'src/testing/emotionSheetReset.ts'],
                    pool: 'threads',
                    isolate: true,
                },
            },
        ],
    },
});
