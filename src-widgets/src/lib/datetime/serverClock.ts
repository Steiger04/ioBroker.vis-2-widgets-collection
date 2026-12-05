/**
 * The clock of the web server vis-2 comes from, as its difference from the device's: asked once for all
 * widgets that go by it (ADR-0129).
 *
 * @module lib/datetime/serverClock
 * @remarks
 * Asked for when the first of them appears, after a pause (a tablet asleep, a clock that was set) and every
 * hour. Without an answer the last known difference holds, and the next question follows within a minute.
 *
 * The server writes whole seconds, and an answer is under way for a while. So its clock is known to about a
 * second only, and a difference is kept until an answer contradicts it: the clocks would jump to and fro
 * otherwise, also those of a device that goes right.
 *
 * Holds state in the module: its tests belong into the vitest project `dom`.
 */
import { useSyncExternalStore } from 'react';

import { onBeat } from './beat';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

/** An answer that took longer, in ms, tells nothing: the device may have slept meanwhile. */
const TOO_LATE = 10 * SECOND;

/** Between two beats of an open page passes less, in ms. */
const PAUSE = 3 * SECOND;

const listeners = new Set<() => void>();

/** How far the server's clock is ahead of the device's, in whole seconds (ms). */
let difference: number | undefined;

/** When the server was asked last, by the device's clock, and how long that will do (ms). */
let lastAsked = -Infinity;
let pace = MINUTE;

/** When the open page last looked, by the device's clock. */
let seen = -Infinity;

/** Asks the server for its time. */
async function ask(): Promise<void> {
    const asked = Date.now();
    lastAsked = asked;
    pace = MINUTE;
    // Not `location.href`: `fetch` refuses an address with a password in it.
    const { headers } = await fetch(location.origin + location.pathname, { method: 'HEAD', cache: 'no-store' });
    const took = Date.now() - asked;
    const date = Date.parse(headers.get('Date') ?? '');
    if (isNaN(date) || Number(headers.get('Age')) > 0 || took < 0 || took > TOO_LATE) {
        return;
    }
    if (took < SECOND) {
        pace = HOUR;
    }
    const measured = date + SECOND / 2 - (asked + took / 2);
    const known = difference ?? 0;
    const next = Math.abs(measured - known) > SECOND + took / 2 ? Math.round(measured / SECOND) * SECOND : known;
    if (next !== difference) {
        difference = next;
        listeners.forEach(listener => listener());
    }
}

/** Asks the server if it is time to. */
function look(): void {
    const now = Date.now();
    const paused = !document.hidden && Math.abs(now - seen) > PAUSE;
    if (!document.hidden) {
        seen = now;
    }
    if (paused || Math.abs(now - lastAsked) >= pace) {
        // A silent server: what is known holds.
        ask().catch(() => undefined);
    }
}

let stop: (() => void) | undefined;

/**
 * Calls back when the difference changes. The server is asked only while somebody listens.
 *
 * @param listener - Called on every change.
 * @returns Ends it.
 */
function onDifference(listener: () => void): () => void {
    listeners.add(listener);
    if (listeners.size === 1) {
        stop = onBeat(look);
        look();
    }
    return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
            stop?.();
        }
    };
}

const never = () => (): void => undefined;

/**
 * How far the clock a widget goes by is ahead of the device's.
 *
 * @param server - Whether it goes by the server's clock.
 * @returns The difference in ms, whole seconds; `undefined` while the server has not answered yet.
 */
export function useClockDifference(server: boolean): number | undefined {
    return useSyncExternalStore(server ? onDifference : never, () => (server ? difference : 0));
}
