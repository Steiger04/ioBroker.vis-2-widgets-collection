/**
 * The Takt of the date-and-time family: one for all of its widgets, on the change of the second
 * (ADR-0129), and the finer ones of the same kind a blinking colon goes by ({@link module:widgets/families/datetime/shared/blink}).
 *
 * @module widgets/families/datetime/shared/beat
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

/** Calls back on every beat; returns what ends it. */
export type Beat = (listener: () => void) => () => void;

/**
 * A beat for everybody who listens to it, on every change of its step of the device's clock. Made once per step, in
 * a module: its timer is shared.
 *
 * @param step - The step in ms, a part of a second or a second.
 * @returns The beat. It runs only while somebody listens.
 */
export function createBeat(step: number): Beat {
    const listeners = new Set<() => void>();
    let timer: ReturnType<typeof setTimeout> | undefined;

    const wait = (): void => {
        timer = setTimeout(beat, step - (Date.now() % step));
    };

    /** Tells every listener and waits for the next change of the step. */
    function beat(): void {
        clearTimeout(timer);
        wait();
        listeners.forEach(listener => listener());
    }

    const beatWhenVisible = (): void => {
        if (document.visibilityState === 'visible') {
            beat();
        }
    };

    return listener => {
        listeners.add(listener);
        if (listeners.size === 1) {
            wait();
            document.addEventListener('visibilitychange', beatWhenVisible);
        }
        return () => {
            listeners.delete(listener);
            if (listeners.size === 0) {
                clearTimeout(timer);
                document.removeEventListener('visibilitychange', beatWhenVisible);
            }
        };
    };
}

/** The Takt: calls back on every change of the second. */
export const onBeat: Beat = createBeat(SECOND);
