/**
 * The time zones the browser knows.
 *
 * @module widgets/families/datetime/shared/zones
 */

/**
 * The zone of the device.
 *
 * @returns Its IANA name.
 */
export const deviceZone = (): string => new Intl.DateTimeFormat().resolvedOptions().timeZone;

/** What the browser said of each name it was asked about: making a formatter costs far more than asking twice. */
const known = new Map<string, boolean>();

/**
 * Whether the browser knows a zone.
 *
 * @param name - What should be its name; a binding may deliver anything.
 * @returns Whether a time can be shown in it.
 */
export function isZone(name: unknown): name is string {
    // Without a name it would be the device's.
    if (typeof name !== 'string') {
        return false;
    }
    let isKnown = known.get(name);
    if (isKnown === undefined) {
        try {
            isKnown = !!new Intl.DateTimeFormat('en', { timeZone: name });
        } catch {
            isKnown = false;
        }
        known.set(name, isKnown);
    }
    return isKnown;
}

/**
 * The names of all zones.
 *
 * @returns The names, `UTC` first; `undefined` in a browser that cannot list them.
 */
export const zoneNames = (): string[] | undefined =>
    // Not every browser lists UTC.
    Intl.supportedValuesOf && [...new Set(['UTC', ...Intl.supportedValuesOf('timeZone')])];

/** Zones that have another name by now: browsers list them by the old one. */
const RENAMED = [
    'Africa/Asmara',
    'America/Argentina/Buenos_Aires',
    'America/Argentina/Catamarca',
    'America/Argentina/Cordoba',
    'America/Argentina/Jujuy',
    'America/Argentina/Mendoza',
    'America/Atikokan',
    'America/Indiana/Indianapolis',
    'America/Kentucky/Louisville',
    'America/Nuuk',
    'Asia/Ho_Chi_Minh',
    'Asia/Kathmandu',
    'Asia/Kolkata',
    'Asia/Yangon',
    'Atlantic/Faroe',
    'Europe/Kyiv',
    'Pacific/Chuuk',
    'Pacific/Kanton',
    'Pacific/Pohnpei',
];

/** The new names by the ones this browser uses. */
let newNames: ReadonlyMap<string, string> | undefined;

/**
 * The names one may know a zone by.
 *
 * @param zone - The name the browser lists.
 * @returns It, and the new name of a zone that was renamed.
 */
export function namesOfZone(zone: string): string[] {
    newNames ??= new Map(
        RENAMED.filter(isZone).map(name => [
            new Intl.DateTimeFormat('en', { timeZone: name }).resolvedOptions().timeZone,
            name,
        ]),
    );
    const newName = newNames.get(zone);
    return newName ? [zone, newName] : [zone];
}
