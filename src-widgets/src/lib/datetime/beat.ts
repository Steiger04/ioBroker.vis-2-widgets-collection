/**
 * The Takt of the date-and-time family: one for all of its widgets, on the change of the second
 * (ADR-0129).
 *
 * @module lib/datetime/beat
 * @remarks
 * A beat only says that a second has passed; what time it is, every reader reads anew from the clock —
 * nothing is counted on. So after a pause (a tablet asleep, a throttled tab) or a jump of the clock
 * everything is right again within a second of the page running.
 *
 * It must never become a timer aimed at the next minute, however little changes in between: after a
 * sleep such a timer still waits out the rest of its time and the clock stands wrong up to a minute.
 * A page that becomes visible beats at once; that alone is nothing to rely on, not every kiosk app
 * reports it.
 *
 * Holds state in the module: its tests belong into the vitest project `dom`.
 */
import { SECOND } from './durations';

const listeners = new Set<() => void>();

let timer: ReturnType<typeof setTimeout> | undefined;

/** Tells every widget and waits for the next change of the second. */
function beat(): void {
    clearTimeout(timer);
    timer = setTimeout(beat, SECOND - (Date.now() % SECOND));
    listeners.forEach(listener => listener());
}

const beatWhenVisible = (): void => {
    if (document.visibilityState === 'visible') {
        beat();
    }
};

/**
 * Calls back on every beat. The Takt runs only while somebody listens.
 *
 * @param listener - Called on every beat.
 * @returns Ends it.
 */
export function onBeat(listener: () => void): () => void {
    listeners.add(listener);
    if (listeners.size === 1) {
        timer = setTimeout(beat, SECOND - (Date.now() % SECOND));
        document.addEventListener('visibilitychange', beatWhenVisible);
    }
    return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
            clearTimeout(timer);
            document.removeEventListener('visibilitychange', beatWhenVisible);
        }
    };
}
