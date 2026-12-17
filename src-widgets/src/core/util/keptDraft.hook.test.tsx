/**
 * The draft of a vanished configurator window: kept while it is changed, gone once it is closed on purpose.
 *
 * @module core/util/keptDraft.hook.test
 */
import { act } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { renderHook } from '@/testing/testHarness';
import { forgetDraft, keptDraft, useKeepDraft } from './keptDraft';

const KEY = 'a widget';
afterEach(() => forgetDraft(KEY));

describe('the kept draft', () => {
    it('outlives the window that was taken away', () => {
        const window = renderHook(() => useKeepDraft(KEY, 'changed'));
        window.unmount();

        expect(keptDraft(KEY)).toBe('changed');
        expect(keptDraft('another widget')).toBeUndefined();
    });

    it('is dropped once nothing is changed any more', () => {
        const window = renderHook(() => useKeepDraft(KEY, 'changed'));
        act(() => window.rerender(() => useKeepDraft(KEY, undefined)));
        window.unmount();

        expect(keptDraft(KEY)).toBeUndefined();
    });

    it('waits while the next window is still reading', () => {
        renderHook(() => useKeepDraft(KEY, 'changed')).unmount();
        renderHook(() => useKeepDraft(KEY, undefined)).unmount();

        expect(keptDraft(KEY)).toBe('changed');
    });

    it('is not kept without a key', () => {
        renderHook(() => useKeepDraft(undefined, 'changed')).unmount();

        expect(keptDraft(undefined)).toBeUndefined();
    });
});
