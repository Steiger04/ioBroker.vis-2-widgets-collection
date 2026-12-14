/**
 * The name of an Ort of the Weltzeit whose own name is empty: the city of its zone (ADR-0129, Nachtrag „a zone per
 * Ort“).
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/placeName
 * @remarks
 * The city part of the IANA name, `_` as a space, in English: the browser translates no city. A zone that was
 * renamed goes by its new name (`Asia/Calcutta` → Kolkata). A zone without a city (`UTC`, `Etc/GMT+5`, an offset)
 * is named as the zone. The name is resolved first as given — a name the browser lists, or the new name of a renamed
 * zone — then as the browser resolves it (`US/Eastern`, `europe/berlin`), then by the list of renamed zones; never
 * by the links of the tz database, which lead some old names to another city. A zone the browser does not know keeps
 * the city of its name as written: its line keeps its name without a time.
 *
 * The widget's lines and its list in the panel both name an Ort by it.
 */
import { isZone, namesOfZone, zoneNames } from '@/widgets/families/datetime/shared/zones';

/** The names the browser lists, and the new names of renamed zones it knows by an old one. */
let given: ReadonlySet<string> | undefined;

/**
 * Whether a name stands as given: the browser lists it, or it is the new name of a zone the browser lists.
 *
 * @param zone - A zone the browser knows.
 * @returns Whether it does.
 */
function standsAsGiven(zone: string): boolean {
    given ??= new Set((zoneNames() ?? []).flatMap(namesOfZone));
    return given.has(zone);
}

/**
 * The name a zone goes by now: as given, else as the browser resolves it, then its new name if it was renamed.
 *
 * @param zone - The zone as written; one the browser does not know stays as written.
 * @returns The name.
 */
export function currentZoneName(zone: string): string {
    if (!isZone(zone)) {
        return zone;
    }
    const known = standsAsGiven(zone)
        ? zone
        : new Intl.DateTimeFormat('en', { timeZone: zone }).resolvedOptions().timeZone;
    return namesOfZone(known).at(-1) ?? known;
}

/**
 * The city of a zone, the name of an Ort that has none of its own.
 *
 * @param zone - The zone as written.
 * @returns The city, or the zone's name where it has none.
 */
export function cityOfZone(zone: string): string {
    const name = currentZoneName(zone);
    if (!name.includes('/') || name.startsWith('Etc/')) {
        return name;
    }
    return name.slice(name.lastIndexOf('/') + 1).replaceAll('_', ' ');
}
