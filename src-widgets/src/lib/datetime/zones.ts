/**
 * The time zones the browser knows.
 *
 * @module lib/datetime/zones
 */

/**
 * The zone of the device.
 *
 * @returns Its IANA name.
 */
export const deviceZone = (): string => new Intl.DateTimeFormat().resolvedOptions().timeZone;

/**
 * Whether the browser knows a zone.
 *
 * @param name - What should be its name; a binding may deliver anything.
 * @returns Whether a time can be shown in it.
 */
export function isZone(name: unknown): name is string {
    try {
        // Without a name it would be the device's.
        return typeof name === 'string' && !!new Intl.DateTimeFormat('en', { timeZone: name });
    } catch {
        return false;
    }
}

/**
 * The names of all zones.
 *
 * @returns The names, `UTC` first; `undefined` in a browser that cannot list them.
 */
export const zoneNames = (): string[] | undefined =>
    // Not every browser lists UTC.
    Intl.supportedValuesOf && [...new Set(['UTC', ...Intl.supportedValuesOf('timeZone')])];
