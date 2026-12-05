/**
 * The clock of the device in a test: its time and its zone, independent of the machine the test runs on.
 *
 * @module lib/testing/deviceClock
 * @remarks
 * The time is vitest's fake clock; it moves with `vi.advanceTimersByTime` (a page that runs) or jumps
 * with `vi.setSystemTime` (a page that slept, a clock that was set). The zone is what `Intl` reads
 * without a `timeZone`; the local fields of a `Date` keep the machine's, so code that reads them
 * shows up as soon as the two differ.
 */
import { afterEach, vi } from 'vitest';

/** The Prüfmoment: Friday, 4 September 2026, 14:05:00 in Berlin. */
export const PRUEFMOMENT = Date.parse('2026-09-04T12:05:00Z');

/** Puts `Intl.DateTimeFormat` back. */
let restoreZone: (() => void) | undefined;

/**
 * Sets the zone of the device.
 *
 * @param zone - The IANA name of the zone.
 */
export function setDeviceZone(zone: string): void {
    restoreZone?.();
    const Formatter = Intl.DateTimeFormat;
    const spy = vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(function inZone(
        locales?: Intl.LocalesArgument,
        options?: Intl.DateTimeFormatOptions,
    ) {
        return new Formatter(locales, { timeZone: zone, ...options });
    });
    restoreZone = () => void spy.mockRestore();
}

/**
 * Sets the device's clock for the rest of the test; from here on only the test moves the time.
 *
 * @param at - The time in ms.
 * @param zone - The zone of the device.
 */
export function setDeviceClock(at: number = PRUEFMOMENT, zone = 'Europe/Berlin'): void {
    vi.useFakeTimers({ now: at });
    setDeviceZone(zone);
}

afterEach(() => {
    restoreZone?.();
    restoreZone = undefined;
    vi.useRealTimers();
});
