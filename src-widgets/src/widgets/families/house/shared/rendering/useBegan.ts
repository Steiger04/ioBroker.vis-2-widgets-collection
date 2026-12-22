import { useState } from 'react';

/**
 * Since when something is so.
 *
 * @param isSo - Whether it is so.
 * @returns The time by the clock of the page; while it is not so, since when it is not.
 */
export default function useBegan(isSo: boolean): number {
    const [began, setBegan] = useState(() => ({ isSo, at: Date.now() }));
    if (began.isSo !== isSo) {
        setBegan(() => ({ isSo, at: Date.now() }));
    }
    return began.at;
}
