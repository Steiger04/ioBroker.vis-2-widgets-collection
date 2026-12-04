/**
 * The user's `prefers-reduced-motion` in a DOM test.
 *
 * @module lib/testing/reducedMotion
 */
import { vi } from 'vitest';

/**
 * Answers `prefers-reduced-motion: reduce` as given; `vi.restoreAllMocks` takes it back.
 *
 * @param reduce - Whether the user asked for less motion.
 */
export function mockReducedMotion(reduce: boolean): void {
    vi.spyOn(window, 'matchMedia').mockImplementation(
        query =>
            ({
                matches: reduce && query.includes('prefers-reduced-motion: reduce'),
                media: query,
                onchange: null,
                addListener: () => {},
                removeListener: () => {},
                addEventListener: () => {},
                removeEventListener: () => {},
                dispatchEvent: () => false,
            }) as MediaQueryList,
    );
}
