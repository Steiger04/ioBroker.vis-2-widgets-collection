/**
 * The principal place of a zone: the city its sun rises and sets over, for day and night of a Ort.
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/principalPlaces
 * @remarks
 * Not a Standort: no field sets it, nothing reports it missing. In a wide zone it is hours off at its
 * edges (Kashgar keeps Shanghai's time and sun, about 3 hours apart). `UTC`, `Etc/*`, an offset and a
 * zone newer than the table have none.
 */
import type { GeoPoint } from '@/widgets/families/datetime/shared/sun';
import { isZone } from '@/widgets/families/datetime/shared/zones';
import { PRINCIPAL_PLACES } from './principalPlaceTable';

/** The places looked up so far, by name; `null` = none. */
const lookedUp = new Map<string, GeoPoint | null>();

/**
 * The place the table gives a name.
 *
 * @param name - A zone name.
 * @returns The place, or `null`.
 */
function placeOf(name: string): GeoPoint | null {
    if (!Object.hasOwn(PRINCIPAL_PLACES, name)) {
        return null;
    }
    const [latitude, longitude] = PRINCIPAL_PLACES[name];
    return { latitude, longitude };
}

/**
 * The principal place of a zone: by its name as given, else by the name the browser resolves it to
 * (`US/Eastern` → `America/New_York`). Never by the links of tzdb's `backward`, which put a few old
 * names in another city.
 *
 * @param zone - Its name, as stored or as the browser lists it.
 * @returns The place, the same object for the same name; `undefined` if the zone has none.
 */
export function principalPlaceOf(zone: string): GeoPoint | undefined {
    let place = lookedUp.get(zone);
    if (place === undefined) {
        place =
            placeOf(zone) ??
            (isZone(zone)
                ? placeOf(new Intl.DateTimeFormat('en', { timeZone: zone }).resolvedOptions().timeZone)
                : null);
        lookedUp.set(zone, place);
    }
    return place ?? undefined;
}
