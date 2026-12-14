/**
 * Module singleton holding the in-progress theme draft edited in the studio panel.
 *
 * @module core/theme/draftThemeStore
 * @remarks
 * The studio panel (its own React root under `document.body`, opened from vis-2's
 * `customPalette` button — {@link module:widgets/collection/ThemeConfigWizard/studioHost}) and the
 * per-widget {@link module:core/widget/CollectionProvider.CollectionProvider}s
 * (one per canvas widget) live in DIFFERENT React trees, so there is no shared
 * provider the panel could use to push its in-memory draft to the widgets via
 * React context. This singleton
 * bridges that gap: the panel's Studio session
 * ({@link module:widgets/collection/ThemeConfigWizard/useStudioSession}) writes the draft here; the shared
 * {@link module:core/theme/useCollectionTheme.useCollectionTheme} hook reads it
 * (merged over the persisted ioBroker state) so every canvas widget re-themes
 * live while the panel is open, and snaps back when it is closed/discarded.
 *
 * `useSyncExternalStore` tearing guard: a component may call `getSnapshot()` at
 * any time (e.g. during a concurrent render). If the value it reads is not the
 * one that was current when the store last notified, React throws a tearing
 * warning. To avoid that, writes go to a `pending` slot and are promoted to the
 * `snapshot` slot — and listeners notified — in ONE atomic step inside a
 * `requestAnimationFrame` callback. `getSnapshot` always returns `snapshot`,
 * never `pending`, so the snapshot only changes in the same tick listeners fire.
 *
 * The rAF promotion exists for that atomicity only — it is NOT the rate limit. Writes
 * landing in the same frame do collapse into one notify as a side effect, but throttling
 * the edit stream is the Studio session's job (its single 100 ms leading + trailing
 * throttle, ADR-0020 addendum 2026-11-02); the store adds no second throttle.
 */

import type { UserTheme } from './themeTypes';

/** Last value written (read by nobody directly — only promoted on flush). */
let pending: UserTheme | null = null;

/** The value `getSnapshot` returns; only updated atomically inside a flush. */
let snapshot: UserTheme | null = null;

/**
 * `JSON.stringify(snapshot)`, computed ONCE per flush (ADR-0020): N canvas widgets
 * run the save-handoff compare against the persisted theme — without a centrally
 * computed string, every widget would stringify the whole draft on every flush.
 */
let snapshotString: string | null = null;

/** Whether a rAF flush is already queued (coalescing guard). */
let flushScheduled = false;

const listeners = new Set<() => void>();

/** Promotes `pending` → `snapshot` and notifies every subscriber (atomic). */
function flush(): void {
    flushScheduled = false;
    if (Object.is(snapshot, pending)) {
        return;
    }
    snapshot = pending;
    snapshotString = snapshot === null ? null : JSON.stringify(snapshot);
    for (const listener of listeners) {
        listener();
    }
}

/** Schedules a rAF flush; flushes synchronously when rAF is unavailable (tests). */
function scheduleFlush(): void {
    if (flushScheduled) {
        return;
    }
    flushScheduled = true;
    if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(flush);
    } else {
        // Non-browser (tests/SSR): no rAF, so promote immediately.
        flush();
    }
}

/**
 * Returns the current draft snapshot — the value React reads through
 * `useSyncExternalStore`. Reference-stable between flushes.
 */
export function getDraftTheme(): UserTheme | null {
    return snapshot;
}

/**
 * Returns `JSON.stringify(snapshot)`, computed once per flush (ADR-0020) — the
 * save-handoff in {@link module:core/theme/useCollectionTheme} compares this against
 * the persisted theme string instead of re-stringifying per widget. Only read
 * imperatively (e.g. inside effects); it is NOT a separate `useSyncExternalStore`
 * snapshot — it always flips atomically with {@link getDraftTheme}.
 */
export function getDraftThemeString(): string | null {
    return snapshotString;
}

/**
 * Sets the in-progress draft; promoted atomically with the next frame's notify.
 *
 * @param theme - The draft (or `null` to clear). The store keeps the reference.
 */
export function setDraftTheme(theme: UserTheme | null): void {
    pending = theme;
    scheduleFlush();
}

/**
 * Clears the draft so widgets revert to the persisted theme.
 *
 * @remarks
 * Coalesced like {@link setDraftTheme}. Used both to discard panel edits and by
 * the seamless save-handoff in {@link module:core/theme/useCollectionTheme}.
 */
export function clearDraftTheme(): void {
    setDraftTheme(null);
}

/**
 * Subscribes to draft changes (the `subscribe` half of `useSyncExternalStore`).
 *
 * @returns An unsubscribe function.
 */
export function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return (): void => {
        listeners.delete(listener);
    };
}
