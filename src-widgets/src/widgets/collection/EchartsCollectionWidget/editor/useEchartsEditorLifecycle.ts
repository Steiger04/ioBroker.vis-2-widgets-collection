/**
 * The echarts configurator's editor lifecycle (ADR-0048) — the state machine over the working
 * copy, lifted out of the modal's chrome.
 *
 * @module widgets/collection/EchartsCollectionWidget/editor/useEchartsEditorLifecycle
 * @remarks
 * Owns the load/rebase pass (with the dirty-snapshot baseline and the load-derived oid count),
 * three of the four guard effects, the patch-write path with coalescing, apply/reset, the
 * hasChanges comparison and the keyboard undo/redo binding. IO-free by design: the
 * socket-resolved JSON payload names are INJECTED via {@link useJsonAxisReconcile} (a sibling
 * here — the names depend on this hook's own state, so they cannot be a call-time argument;
 * see the ADR's implementation correction), and `useJsonSeriesNames` stays with the modal.
 *
 * What is changed is kept for the next opening in case vis-2 takes the window away
 * (`core/util/keptDraft`); the load takes it up again where the widget data is still the same.
 *
 * The FIRING conditions are the invariant (ADR-0048 "move, don't merge"): the guards must not
 * run after an unrelated edit, or the reconcile would re-impose its canonical axis layout over
 * a manual axis edit — the stringify guards in `lifecycleGuards` only prevent no-ops, the
 * narrow dependency arrays below are the actual clobber protection.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';

import { keptDraft, useKeepDraft } from '@/core/util/keptDraft';
import { useEditorHistory, useEditorHistoryKeys } from '@/core/util/useEditorHistory';
import { syncSlotMemory, dispatchStructureEvent, type StructureAdvisory } from './structureEvents';
import {
    DEFAULT_EDITOR_STATE,
    loadEditorState,
    saveEditorState,
    type EditorPatch,
    type EditorState,
} from './editorState';
import { healStableIds, loadedOidCount } from './lifecycleGuards';
import type { WidgetData } from '@iobroker/types-vis-2';

/** The editor lifecycle's public surface — the modal's state machine minus its chrome. */
export interface EchartsEditorLifecycle {
    /** The current working copy. */
    state: EditorState;
    /** Commits a patch (consecutive same-key-set edits coalesce — one slider drag = one step). */
    set: (patch: EditorPatch) => void;
    /** Maps the working copy to the persisted widget data (incl. the load-derived oid count). */
    apply: () => WidgetData;
    /** Reverts to the loaded baseline as ONE undoable step (rail expansion + scroll survive). */
    reset: () => void;
    /** Deep-divergence from the loaded baseline (drives the dirty dot, Apply, discard guard). */
    hasChanges: boolean;
    /** Whether the working copy holds changes an earlier window was taken away with. */
    restored: boolean;
    /** Increments on every load pass — the modal resets its session chrome (focus, maximize) on it. */
    loadToken: number;
    canUndo: boolean;
    canRedo: boolean;
    undo: () => void;
    redo: () => void;
}

/** A working copy an earlier window was taken away with. */
interface EditorDraft {
    /** The widget data it was based on, as JSON: vis-2 hands equal content in new objects. */
    source: string;
    state: EditorState;
}

/** The last load: its inputs, its count, and the baseline `hasChanges`, Apply and Reset use. */
interface LoadedBaseline {
    open: boolean;
    data: WidgetData | undefined;
    token: number;
    state: EditorState;
    snapshot: string;
    oidCount: number;
    /** The widget data as JSON, what a kept draft is matched by. */
    source: string;
    restored: boolean;
}

/** Before the first open: closed, nothing loaded. */
const NOTHING_LOADED: LoadedBaseline = {
    open: false,
    data: undefined,
    token: 0,
    state: DEFAULT_EDITOR_STATE,
    snapshot: '',
    oidCount: 0,
    source: '',
    restored: false,
};

/**
 * Manages the echarts configurator's working copy: load/rebase, the guard effects, the write
 * path, apply/reset and the undo/redo keyboard binding.
 *
 * ⚠ The RESULT OBJECT has a new identity every render (only its callbacks are stable) — never
 * put it into a dependency array (same contract as `useEditorHistory`).
 *
 * @param open - Whether the owning modal is open (loads on open; keyboard binds while open).
 * @param data - The widget data to load the working copy from.
 * @param draftKey - What is edited, for changes that outlive a vanished window; without it none do.
 */
export function useEchartsEditorLifecycle(open: boolean, data: WidgetData, draftKey?: string): EchartsEditorLifecycle {
    // The working copy lives in an editor history (ADR-0038): every edit is an undoable step
    // (rapid same-key edits coalesce — one slider drag / one typed field = one step).
    const history = useEditorHistory<EditorState>(DEFAULT_EDITOR_STATE);
    const state = history.present;
    // The stable commit callback, destructured so the memoized helpers below can depend on it
    // (the history result object itself has a new identity every render).
    const { set: commit, rebase } = history;
    // The loaded baseline: the string snapshot drives `hasChanges`, the object drives Reset.
    const [loaded, setLoaded] = useState<LoadedBaseline>(NOTHING_LOADED);
    const loadToken = loaded.token;

    // Patches coalesce by their key set: consecutive edits touching the same keys within the
    // window replace the present snapshot (typing a field / dragging a slider = one undo step).
    // A patch carrying `yAxes` also syncs the Platz-Gedächtnis (ADR-0079 place-memory addendum):
    // the live place values overlay the remembered ones in the SAME snapshot/undo step, so a
    // vacated place keeps its last value for the next arrival. (The self-heal effect commits
    // its id-only yAxes patches via `history.set` directly — ids never move offsets, so the
    // sync would be a no-op there and the bypass is deliberate.)
    const set = useCallback(
        (patch: EditorPatch) => {
            commit(s => {
                const next = { ...s, ...patch };
                if (patch.yAxes) {
                    next.axisSlotMemory = syncSlotMemory(next.yAxes, s.axisSlotMemory);
                }
                return next;
            }, Object.keys(patch).sort().join(','));
        },
        [commit],
    );

    // (Re)load the editor state from widget data each time the dialog opens, and on new widget
    // data while it is open — while rendering, so the first open render already shows the load.
    // While closed only the inputs are recorded: the working copy stays as it is.
    if (loaded.open !== open || loaded.data !== data) {
        if (open) {
            // First-open onboarding is the empty-state CTA, not an injected skeleton (ADR-0013
            // reversed the ADR-0010 skeleton): an empty config lands on the CTA, Apply stays
            // disabled until the user adds a real series.
            const next = loadEditorState(data);
            rebase(next);
            const source = JSON.stringify(data);
            const kept = keptDraft<EditorDraft>(draftKey);
            const draft = kept?.source === source ? kept : undefined;
            if (draft) {
                commit(draft.state);
            }
            setLoaded({
                open,
                data,
                token: loaded.token + 1,
                state: next,
                snapshot: JSON.stringify(next),
                // The number of indexed `oidN` fields to clear on save.
                oidCount: loadedOidCount(next),
                source,
                restored: draft !== undefined,
            });
        } else {
            setLoaded({ ...loaded, open, data });
        }
    }

    // Self-heal stable ids (the HMR guard) — the policy lives in the pure step; this effect owns
    // only the firing condition: after every state change, guarded by the step's own no-op
    // answer so it cannot loop or push an empty history entry.
    useEffect(() => {
        const patch = healStableIds(state);
        if (patch) {
            // history.set (not set(patch)): the fixed 'self-heal' coalesce key keeps repeated
            // back-to-back heals ONE undo step — a patch key would re-key on the healed fields.
            history.set(s => ({ ...s, ...patch }), 'self-heal');
        }
        // history.set is a stable callback; the history result object itself has a new identity
        // every render, so listing it would re-run this effect after every edit.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state]);

    // No mode-switch orphan-prune: an axis no binder holds cannot enter the working copy in the
    // first place — the structural-event handlers drop it with its last binder (ADR-0069), and the
    // load path enforces the invariant in `loadEditorState`. The only deliberate bulk wipes are
    // the user's boundary crossings (ADR-0067 — the JSON-mode toggle and the chart-family toggle):
    // each deletes the whole data path in its toggle handler — one explicit, undoable patch, never
    // an effect-side prune.

    const hasChanges = useMemo(() => JSON.stringify(state) !== loaded.snapshot, [state, loaded.snapshot]);

    const draft = useMemo(
        () => (open && hasChanges ? { source: loaded.source, state } : undefined),
        [open, hasChanges, loaded.source, state],
    );
    useKeepDraft<EditorDraft>(draftKey, draft);

    const apply = useCallback(() => saveEditorState(state, loaded.oidCount) as WidgetData, [state, loaded.oidCount]);

    const reset = useCallback((): void => {
        // One undoable step back to the loaded baseline — section expansion and scroll
        // position survive (the editor state is swapped, the rail is not reloaded).
        commit(loaded.state);
    }, [commit, loaded.state]);

    // The shared configurator undo/redo binding (Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y, ADR-0038) —
    // native undo wins inside inputs. One holder of the stack: the keyboard lives here too.
    useEditorHistoryKeys(history, open);

    return {
        state,
        set,
        apply,
        reset,
        hasChanges,
        restored: loaded.restored && hasChanges,
        loadToken,
        undo: history.undo,
        redo: history.redo,
        canUndo: history.canUndo,
        canRedo: history.canRedo,
    };
}

/**
 * The JSON-mode axis reconcile effect (ADR-0026 — JSON 1:n), split from the main lifecycle as
 * the SEAM for the socket-resolved names: they depend on the lifecycle's own state
 * (`jsonOid`, mode/family), so the modal composes them between `useJsonSeriesNames` and this
 * hook instead of passing them at lifecycle call time. The policy lives in the pure
 * `payloadChanged` structure event (`editor/structureEvents`, ADR-0099); the
 * firing condition here: keyed on the VISIBLE names content (not the array ref) + mode/type →
 * re-syncs only on real change, so manual axis edits + bindings are preserved while
 * names/mode/type are stable (the narrow deps ARE the clobber protection — ADR-0048).
 *
 * @param state - The lifecycle's current working copy.
 * @param jsonNames - The live payload series names (unfiltered — `jsonHidden` applies here).
 * @param set - The lifecycle's patch write path.
 * @param onAdvisory - The modal's notice host (ADR-0067 addendum 2026-11-03): receives the pass's
 * advisory — an ADR-0069 axis death (a payload name vanished), `undoable: false` by design:
 * undoing a vanish death is futile, the next reconcile tick re-kills the restored axis.
 * @returns The visible names (jsonHidden applied) — the SINGLE derivation site; the modal's
 * preview meta reuses them instead of re-filtering.
 */
export function useJsonAxisReconcile(
    state: EditorState,
    jsonNames: readonly string[],
    set: (patch: EditorPatch) => void,
    onAdvisory?: (advisory: StructureAdvisory) => void,
): readonly string[] {
    const visibleJsonNames = jsonNames.filter(n => !state.jsonHidden.includes(n));
    const jsonNamesKey = visibleJsonNames.join('\n');
    useEffect(() => {
        // The payloadChanged structure event (ADR-0099) — the reconcile policy lives in the module.
        dispatchStructureEvent({ ...state, payloadNames: jsonNames }, { type: 'payloadChanged' }, set, onAdvisory);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [jsonNamesKey, state.mode, state.chartType]);
    return visibleJsonNames;
}
