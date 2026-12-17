/**
 * useEchartsEditorLifecycle + useJsonAxisReconcile — the open path over a stored serien-förmig
 * JSON overlay.
 *
 * @module widgets/collection/EchartsCollectionWidget/editor/useEchartsEditorLifecycle.hook.test
 * @remarks
 * Composes the two hooks exactly as the modal does (lifecycle → payload names → reconcile) and
 * drives the open: the payload names arrive AFTER the load (the jsonOid subscription resolves
 * from the loaded state).
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

// editorState's load heal reaches the family profiles' section modules, which pull the
// adapter-react barrel (the editorState.test precedent).
vi.mock('@iobroker/gui-components', () => ({ SelectID: () => null }));

import { act } from 'react';
import type { WidgetData } from '@iobroker/types-vis-2';
import { forgetDraft } from '@/core/util/keptDraft';
import { renderHook, type RenderHookHandle } from '@/testing/testHarness';
import { applyStructureEvent, type StructureEvent } from './structureEvents';
import { DEFAULT_EDITOR_STATE, saveEditorState, type EditorState } from './editorState';
import {
    useEchartsEditorLifecycle,
    useJsonAxisReconcile,
    type EchartsEditorLifecycle,
} from './useEchartsEditorLifecycle';

/** A stored serien-förmig JSON widget, written through the real save path. */
const storedWidget = (patch: Partial<EditorState>): WidgetData =>
    saveEditorState(
        {
            ...DEFAULT_EDITOR_STATE,
            chartType: 'line',
            mode: 'json',
            jsonKind: 'series',
            jsonOid: '0_userdata.0.payload',
            ...patch,
        },
        0,
    );

/** Mount the modal's composition: lifecycle, then the reconcile over the given payload names. */
const mountEditor = (
    data: WidgetData,
): {
    handle: RenderHookHandle<EchartsEditorLifecycle>;
    open: (names: readonly string[]) => void;
} => {
    let names: readonly string[] = [];
    const useModalComposition = (): EchartsEditorLifecycle => {
        const lifecycle = useEchartsEditorLifecycle(true, data);
        useJsonAxisReconcile(lifecycle.state, lifecycle.state.jsonOid ? names : [], lifecycle.set);
        return lifecycle;
    };
    const handle = renderHook(useModalComposition);
    return {
        handle,
        open: next => {
            names = next;
            handle.rerender(useModalComposition);
        },
    };
};

let mounted: RenderHookHandle<EchartsEditorLifecycle> | undefined;
afterEach(() => {
    mounted?.unmount();
    mounted = undefined;
});

/** Commit one structure event through the lifecycle's write path (as a section handler does). */
const fire = (
    handle: RenderHookHandle<EchartsEditorLifecycle>,
    names: readonly string[],
    event: StructureEvent,
): void => {
    const lifecycle = handle.result.current;
    const r = applyStructureEvent({ ...lifecycle.state, payloadNames: names }, event);
    if (r.patch) {
        const patch = r.patch;
        act(() => lifecycle.set(patch));
    }
};

describe('useEchartsEditorLifecycle — opening a stored serien-förmig JSON overlay (Bug B)', () => {
    it('reopens a configurator-made 1:n binding unchanged and clean (two names on axis 0, hand-tuned offset)', () => {
        // Session 1: a fresh payload lands 1:1, B is rebound onto A's axis (1:n), the axis
        // gets a hand-tuned offset (a plain field edit), Apply.
        const first = mountEditor(storedWidget({}));
        first.open(['A', 'B']);
        fire(first.handle, ['A', 'B'], { type: 'rebindSeries', name: 'B', axis: 0 });
        const session = first.handle.result.current;
        act(() => session.set({ yAxes: session.state.yAxes.map(a => ({ ...a, offset: 30 })) }));
        const saved = first.handle.result.current.apply();
        first.handle.unmount();

        // Session 2: the reopen's first payload sight must not touch the stored structure.
        const second = mountEditor(saved);
        mounted = second.handle;
        second.open(['A', 'B']);
        const { state, hasChanges } = second.handle.result.current;
        expect(state.yAxes).toHaveLength(1);
        expect(state.yAxes[0]).toMatchObject({ owner: 'A', position: 'left', offset: 30 });
        expect(state.jsonSeriesStyle.A?.yAxisIndex).toBe(0);
        expect(state.jsonSeriesStyle.B?.yAxisIndex).toBe(0);
        expect(hasChanges).toBe(false);
    });

    it('lands a payload WITHOUT a stored binding 1:1 on the first open — the ADR-0026 fresh rule', () => {
        // A stored widget whose overlay carries no `yAxisIndex` (and no axes) never bound its
        // payload: the runtime draws every series on axis 0 only as the builder's defense, the
        // configurator's first payload sight is the birth (ADR-0026/0069). The materialised
        // bindings differ from the stored blob, so the working copy is honestly dirty — Apply
        // persists them.
        const data = storedWidget({ jsonSeriesStyle: { A: { color: '#f00' }, B: {} } });
        const editor = mountEditor(data);
        mounted = editor.handle;
        editor.open(['A', 'B']);
        const { state, hasChanges } = editor.handle.result.current;
        expect(state.yAxes).toHaveLength(2);
        expect(state.jsonSeriesStyle.A).toMatchObject({ color: '#f00', yAxisIndex: 0 });
        expect(state.jsonSeriesStyle.B?.yAxisIndex).toBe(1);
        expect(hasChanges).toBe(true);
    });
});

describe('useEchartsEditorLifecycle — the load on open', () => {
    /** A plain stored line chart titled `title`. */
    const titled = (title: string): WidgetData =>
        saveEditorState({ ...DEFAULT_EDITOR_STATE, chartType: 'line', titleText: title }, 0);
    // Built once: the widget data keeps its identity across renders, as the vis-2 host hands it.
    const chartA = titled('A');
    const chartB = titled('B');

    const mountLifecycle = (open: boolean, data: WidgetData): RenderHookHandle<EchartsEditorLifecycle> => {
        const handle = renderHook(() => useEchartsEditorLifecycle(open, data));
        mounted = handle;
        return handle;
    };

    it('loads the widget data clean when it opens, and counts the load', () => {
        const handle = mountLifecycle(false, chartA);
        const before = handle.result.current.loadToken;
        act(() => handle.rerender(() => useEchartsEditorLifecycle(true, chartA)));
        const { state, hasChanges, loadToken } = handle.result.current;
        expect(state.titleText).toBe('A');
        expect(hasChanges).toBe(false);
        expect(loadToken).toBe(before + 1);
    });

    it('drops an abandoned edit when it opens again', () => {
        const data = chartA;
        const handle = mountLifecycle(true, data);
        act(() => handle.result.current.set({ titleText: 'edited' }));
        expect(handle.result.current.hasChanges).toBe(true);

        act(() => handle.rerender(() => useEchartsEditorLifecycle(false, data)));
        act(() => handle.rerender(() => useEchartsEditorLifecycle(true, data)));
        expect(handle.result.current.state.titleText).toBe('A');
        expect(handle.result.current.hasChanges).toBe(false);
    });

    it('reloads new widget data while open; Reset returns to that load', () => {
        const handle = mountLifecycle(true, chartA);
        const next = chartB;
        act(() => handle.rerender(() => useEchartsEditorLifecycle(true, next)));
        expect(handle.result.current.state.titleText).toBe('B');

        act(() => handle.result.current.set({ titleText: 'edited' }));
        act(() => handle.result.current.reset());
        expect(handle.result.current.state.titleText).toBe('B');
        expect(handle.result.current.hasChanges).toBe(false);
    });

    it('leaves the working copy alone while closed', () => {
        const handle = mountLifecycle(true, chartA);
        const token = handle.result.current.loadToken;
        act(() => handle.rerender(() => useEchartsEditorLifecycle(false, chartB)));
        expect(handle.result.current.state.titleText).toBe('A');
        expect(handle.result.current.loadToken).toBe(token);
    });

    describe('after the window was taken away', () => {
        const KEY = 'project/view/w1';
        afterEach(() => forgetDraft(KEY));
        const openOn = (data: WidgetData): RenderHookHandle<EchartsEditorLifecycle> => {
            const handle = renderHook(() => useEchartsEditorLifecycle(true, data, KEY));
            mounted = handle;
            return handle;
        };
        const editAndVanish = (): void => {
            const handle = openOn(chartA);
            act(() => handle.result.current.set({ titleText: 'edited' }));
            handle.unmount();
        };

        it('has the edit again, as a step on top of the stored chart', () => {
            editAndVanish();
            // vis-2 hands the same content in another object once the attributes are back.
            const handle = openOn({ ...chartA });
            expect(handle.result.current.state.titleText).toBe('edited');
            expect(handle.result.current.hasChanges).toBe(true);
            expect(handle.result.current.restored).toBe(true);

            act(() => handle.result.current.undo());
            expect(handle.result.current.state.titleText).toBe('A');
            expect(handle.result.current.hasChanges).toBe(false);
        });

        it('leaves the edit out where the chart is another one by now', () => {
            editAndVanish();
            const handle = openOn(chartB);
            expect(handle.result.current.state.titleText).toBe('B');
            expect(handle.result.current.restored).toBe(false);
        });

        it('has nothing left once the window was closed', () => {
            const handle = openOn(chartA);
            act(() => handle.result.current.set({ titleText: 'edited' }));
            act(() => handle.rerender(() => useEchartsEditorLifecycle(false, chartA, KEY)));
            handle.unmount();

            expect(openOn(chartA).result.current.hasChanges).toBe(false);
        });
    });
});
