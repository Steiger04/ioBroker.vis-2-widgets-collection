/**
 * Keeps the unsaved working copy of a configurator whose window vanished without being closed.
 *
 * @module core/util/keptDraft
 * @remarks
 * A configurator window hangs in the attribute panel of vis-2. The host takes the panel away when it switches to
 * its narrow layout (the browser window gets smaller, a tablet is turned), and the window goes with it: no close
 * path runs, so nobody is asked. What was changed is therefore put here while it is changed, and the next opening
 * finds it. It lives in memory until the page is loaded anew; nothing is stored.
 *
 * A window that is closed on purpose leaves nothing behind: {@link useKeepDraft} drops the draft once there is none
 * to keep. A window that is unmounted by its own closing calls {@link forgetDraft} with it.
 */
import { useEffect, useRef } from 'react';

const drafts = new Map<string, unknown>();

/**
 * The draft a vanished window left behind.
 *
 * @param key - What the window edits; `undefined` finds nothing.
 * @returns The draft, as {@link useKeepDraft} was given it.
 */
export function keptDraft<T>(key: string | undefined): T | undefined {
    return key === undefined ? undefined : (drafts.get(key) as T | undefined);
}

/**
 * Drops the draft: its window is closed on purpose.
 *
 * @param key - What the window edits.
 */
export function forgetDraft(key: string): void {
    drafts.delete(key);
}

/**
 * Keeps the draft of an open window for as long as there is one.
 *
 * @param key - What the window edits; `undefined` keeps nothing.
 * @param draft - The changed working copy with what it is based on; `undefined` while nothing is changed or the
 *   window is closed. Its identity says whether it is another one, so it is to be memoised.
 */
export function useKeepDraft<T>(key: string | undefined, draft: T | undefined): void {
    // A window that has not kept anything yet leaves alone what an earlier one left: it may still be reading.
    const keeping = useRef(false);
    useEffect(() => {
        if (key === undefined) {
            return;
        }
        if (draft !== undefined) {
            drafts.set(key, draft);
            keeping.current = true;
        } else if (keeping.current) {
            drafts.delete(key);
            keeping.current = false;
        }
    }, [key, draft]);
}
