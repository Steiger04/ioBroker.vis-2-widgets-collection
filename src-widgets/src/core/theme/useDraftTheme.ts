/**
 * React hook returning the current in-progress theme draft.
 *
 * @module core/theme/useDraftTheme
 * @remarks
 * Thin {@link useSyncExternalStore} wrapper over the
 * {@link module:core/theme/draftThemeStore} singleton. Returns `null` when no
 * draft is active (studio panel closed) so callers fall back to the persisted
 * theme. The store guarantees a tearing-safe snapshot (see draftThemeStore).
 */

import { useSyncExternalStore } from 'react';
import { getDraftTheme, subscribe } from './draftThemeStore';
import type { UserTheme } from './themeTypes';

/**
 * Reads the active theme draft, re-rendering when it changes.
 *
 * @returns The current draft, or `null` when the studio panel is closed.
 */
export function useDraftTheme(): UserTheme | null {
    return useSyncExternalStore(subscribe, getDraftTheme);
}

export default useDraftTheme;
