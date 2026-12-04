/**
 * The one „jetzt“ of a widget: its time and its zone, which everything in it reads — time of day,
 * date, sun, moon and appointments (ADR-0129).
 *
 * @module lib/datetime/now
 */
import { useSyncExternalStore } from 'react';

import { onBeat } from './beat';

const SECOND = 1000;

/** How finely a part of the widget shows the time, in ms. */
const STEPS = { second: SECOND, minute: 60 * SECOND } as const;

/** What a part of the widget draws at least as finely as. */
export type ClockStep = keyof typeof STEPS;

/** The time and the zone a widget shows. */
export interface Now {
    /** The time in ms, at the start of its second or minute. */
    readonly at: number;
    /** The IANA name of the zone. */
    readonly zone: string;
}

/** The device's zone and the second it was read in: it may change while the page is open. */
let device: { readonly zone: string; readonly second: number } | undefined;

/** The zone of the device, read at most once a second: every part of every widget asks on each beat. */
function deviceZone(): string {
    const second = Math.floor(Date.now() / SECOND);
    if (device?.second !== second) {
        device = { zone: new Intl.DateTimeFormat().resolvedOptions().timeZone, second };
    }
    return device.zone;
}

/**
 * The widget's time and zone. A component draws again only when its step has passed or the zone
 * changes, so whatever does not show seconds asks for minutes.
 *
 * @param step - How finely the component shows the time.
 * @returns The time and the zone.
 */
export function useNow(step: ClockStep): Now {
    const ms = STEPS[step];
    const at = useSyncExternalStore(onBeat, () => Math.floor(Date.now() / ms) * ms);
    const zone = useSyncExternalStore(onBeat, deviceZone);
    return { at, zone };
}
