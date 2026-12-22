/**
 * When each of several things began to be so: when a mower began to mow, when the water of a bed began to run.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/useBeganEach
 * @remarks
 * What moves over a gerechnetes Bild goes on where it was when the next picture comes, and what is tapped goes with it.
 */
import { useState } from 'react';

/**
 * Remembers when each began.
 *
 * @param ids - The things of which it is so now.
 * @returns When it began to be so, by the clock of the page.
 */
export default function useBeganEach(ids: readonly string[]): ReadonlyMap<string, number> {
    const [began, setBegan] = useState<ReadonlyMap<string, number>>(() => new Map(ids.map(id => [id, Date.now()])));
    if (began.size !== new Set(ids).size || ids.some(id => !began.has(id))) {
        setBegan(before => new Map(ids.map(id => [id, before.get(id) ?? Date.now()])));
    }
    return began;
}
