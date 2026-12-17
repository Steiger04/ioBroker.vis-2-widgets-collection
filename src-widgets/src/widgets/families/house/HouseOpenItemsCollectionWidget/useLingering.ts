/**
 * The devices that keep their row for a moment after they are no longer open.
 *
 * @module widgets/families/house/HouseOpenItemsCollectionWidget/useLingering
 * @remarks
 * Somebody who works through the list must not find another row under the finger: what was turned off keeps its place,
 * and all that rest leave the list together, {@link LINGER_MS} after the last of them came to rest.
 */
import { useEffect, useState } from 'react';

/** How long the last one that came to rest keeps its row (ms). */
export const LINGER_MS = 4_000;

/** What was open last, and what keeps its row. */
interface Seen {
    readonly open: readonly string[];
    readonly lingering: ReadonlySet<string>;
}

const same = (a: readonly string[], b: readonly string[]): boolean =>
    a.length === b.length && a.every((id, index) => id === b[index]);

/**
 * The devices that keep their row.
 *
 * @param open - The ids of the devices that are open now.
 * @returns The ids of those that were open a moment ago.
 */
export function useLingering(open: readonly string[]): ReadonlySet<string> {
    const [seen, setSeen] = useState<Seen>({ open, lingering: new Set() });
    let { lingering } = seen;
    // While drawing, not in an effect: the row is never gone in between.
    if (!same(seen.open, open)) {
        const rest = new Set([...seen.lingering, ...seen.open].filter(id => !open.includes(id)));
        lingering = rest.size || seen.lingering.size ? rest : seen.lingering;
        setSeen({ open, lingering });
    }
    useEffect(() => {
        if (!lingering.size) {
            return undefined;
        }
        const timer = setTimeout(() => setSeen(last => ({ ...last, lingering: new Set() })), LINGER_MS);
        return () => clearTimeout(timer);
    }, [lingering]);
    return lingering;
}
