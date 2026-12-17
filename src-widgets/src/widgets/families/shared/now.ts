/**
 * The one “now” of a widget: its time and its zone, which everything in it reads — time of day,
 * date, sun, moon and appointments (ADR-0129).
 *
 * @module widgets/families/shared/now
 * @remarks
 * A widget whose user may choose the clock or the zone settles both in {@link ClockDifferenceContext} and
 * {@link ZoneContext}, around all it shows; any other goes by the clock and the zone of the device.
 */
import { createContext, useContext, useRef, useSyncExternalStore } from 'react';

import { onBeat } from './beat';
import { MINUTE, SECOND } from './durations';
import type { Reported } from './missing';
import { deviceZone } from './deviceZone';

/** How finely a part of the widget shows the time, in ms. */
const STEPS = { second: SECOND, minute: MINUTE } as const;

/** What a part of the widget draws at least as finely as. */
export type ClockStep = keyof typeof STEPS;

/** The time and the zone a widget shows. */
export interface Now {
    /** The time in ms, at the start of its second or minute. */
    readonly at: number;
    /** The IANA name of the zone. */
    readonly zone: string;
}

/** Stands for the zone of the device, whichever it is at the time. */
export const DEVICE_ZONE = '';

/**
 * How far the clock the widget goes by is ahead of the device's, in whole seconds (ms): one for all zones of the
 * widget. There is none while the server has not answered, so no time at all.
 */
export const ClockDifferenceContext = createContext<Reported<number>>(0);

/** The zone of the widget, or of the Ort a line of the widget shows. */
export const ZoneContext = createContext<Reported<string>>(DEVICE_ZONE);

/** The device's zone and the second it was read in: it may change while the page is open. */
let device: { readonly zone: string; readonly second: number } | undefined;

/** The zone of the device, read at most once a second: every part of every widget asks on each beat. */
function currentDeviceZone(): string {
    const second = Math.floor(Date.now() / SECOND);
    if (device?.second !== second) {
        device = { zone: deviceZone(), second };
    }
    return device.zone;
}

/**
 * What a part reads, read anew on every beat from the widget's zone and clock difference: the part draws again only
 * when what it reads changes.
 *
 * @param read - What the part makes of the zone and the clock difference.
 * @param same - Whether two readings are the same, so the earlier one stays.
 * @returns What it read.
 */
function useBeatReading<T>(
    read: (chosen: Reported<string>, difference: Reported<number>) => T,
    same: (a: T, b: T) => boolean,
): T {
    const chosen = useContext(ZoneContext);
    const difference = useContext(ClockDifferenceContext);
    const last = useRef<{ readonly value: T }>(undefined);
    return useSyncExternalStore(onBeat, () => {
        const value = read(chosen, difference);
        // The earlier reading where it is the same: the store compares by identity.
        if (last.current && same(last.current.value, value)) {
            return last.current.value;
        }
        last.current = { value };
        return value;
    });
}

/** The time in ms at the start of its second, by the clock the widget goes by. */
const secondOf = (difference: number): number => Math.floor((Date.now() + difference) / SECOND) * SECOND;

/**
 * What a part reads from the widget's time and zone, read anew on every beat: the part draws again only when what it
 * reads changes, so a value that shows seconds only for a while hears the second only then (ADR-0129).
 *
 * @param read - What the part makes of the time, at the start of its second, and the zone; `undefined` while the
 *   widget has no time yet, `null` once it has none.
 * @param same - Whether two readings are the same, so the earlier one stays; `Object.is` by default.
 * @returns What it read.
 */
export function useNowReading<T>(read: (now: Reported<Now>) => T, same: (a: T, b: T) => boolean = Object.is): T {
    return useBeatReading((chosen, difference) => {
        if (difference === null || chosen === null) {
            return read(null);
        }
        const zone = chosen === DEVICE_ZONE ? currentDeviceZone() : chosen;
        return difference === undefined || !zone ? read(undefined) : read({ at: secondOf(difference), zone });
    }, same);
}

/** The widget's time where its zone may be missing: what a part can still tell without the zone. */
export interface Moment {
    /** The time in ms, at the start of its second. */
    readonly at: number;
    /** The IANA name of the zone; `undefined` while it is awaited, `null` once it is unknown. */
    readonly zone: Reported<string>;
}

/**
 * What a part reads from the widget's time, with its zone where there is one, read anew on every beat: for a part
 * that shows what needs no zone even where the zone is missing — an Abstand between two moments is right in every
 * zone (ADR-0129, Nachtrag „the Zeitpunkte, too“). A {@link Now} is such a moment.
 *
 * @param read - What the part makes of the time, at the start of its second, and the zone; `undefined` while the
 *   widget has no time yet, `null` once it has none (the server has not answered).
 * @param same - Whether two readings are the same, so the earlier one stays; `Object.is` by default.
 * @returns What it read.
 */
export function useMomentReading<T>(
    read: (moment: Reported<Moment>) => T,
    same: (a: T, b: T) => boolean = Object.is,
): T {
    return useBeatReading((chosen, difference) => {
        if (difference === null || difference === undefined) {
            return read(difference);
        }
        const zone = chosen === DEVICE_ZONE ? currentDeviceZone() : chosen;
        return read({ at: secondOf(difference), zone: zone === null ? null : zone || undefined });
    }, same);
}

/**
 * The widget's zone alone, whether or not it has a time: for what needs only the zone — a Kalendertag in the form
 * `tag`, a Zeitpunkt — and stays while the server has not answered (ADR-0143 no. 6). Read anew on every beat, as the
 * device's zone may change.
 *
 * @returns The IANA name of the zone; `undefined` while it is awaited, `null` once it is unknown.
 */
export function useWidgetZone(): Reported<string> {
    const chosen = useContext(ZoneContext);
    return useSyncExternalStore(onBeat, () => {
        if (chosen === null) {
            return null;
        }
        const zone = chosen === DEVICE_ZONE ? currentDeviceZone() : chosen;
        return zone || undefined;
    });
}

/**
 * The widget's time and zone. A component draws again only when its step has passed or the zone
 * changes, so whatever does not show seconds asks for minutes.
 *
 * @param step - How finely the component shows the time.
 * @returns The time and the zone. Without a time whatever belongs to the day stays empty, in its room;
 *   only the clock says so once it is missing (`null`).
 */
export function useNow(step: ClockStep): Reported<Now> {
    const ms = STEPS[step];
    const chosen = useContext(ZoneContext);
    const difference = useContext(ClockDifferenceContext);
    const at = useSyncExternalStore(onBeat, () => Math.floor((Date.now() + (difference ?? 0)) / ms) * ms);
    const zone = useSyncExternalStore(onBeat, () => (chosen === DEVICE_ZONE ? currentDeviceZone() : chosen));
    if (difference === null || zone === null) {
        return null;
    }
    return difference === undefined || !zone ? undefined : { at, zone };
}
