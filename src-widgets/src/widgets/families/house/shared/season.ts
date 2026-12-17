/**
 * The season outside the house, from the date and the hemisphere of ioBroker's location.
 *
 * @module widgets/families/house/shared/season
 * @remarks
 * Seasons begin on the first of March, June, September and December, as the weather services count them: snow and
 * leaves keep to those rather than to the sun. South of the equator they are turned. Without a location there is
 * none: the hemisphere is not guessed. Read in the zone of the device, like the garden's day. Pure.
 */

/** A season. */
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

/** The seasons of the north by quarter, from December on. */
const NORTHERN: readonly Season[] = ['winter', 'spring', 'summer', 'autumn'];

/**
 * The season at a place.
 *
 * @param at - The time, ms.
 * @param location - Where ioBroker says the house stands; `null` or `undefined` while that is not known.
 * @returns The season; `undefined` without a location.
 */
export function seasonAt(at: number, location: { readonly latitude: number } | null | undefined): Season | undefined {
    if (!location) {
        return undefined;
    }
    const quarter = Math.floor(((new Date(at).getMonth() + 1) % 12) / 3);
    return NORTHERN[(quarter + (location.latitude < 0 ? 2 : 0)) % 4];
}

/**
 * Whether the Christmas tree stands in the living room: from the first of December to Epiphany, on either hemisphere.
 *
 * @param at - The time, ms.
 * @returns Whether it does.
 */
export function isChristmas(at: number): boolean {
    const day = new Date(at);
    return day.getMonth() === 11 || (day.getMonth() === 0 && day.getDate() <= 6);
}
