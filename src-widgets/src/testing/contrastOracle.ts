/**
 * The Kontrastprüfung as a test oracle: what a test measures a colour pair with, so a test and the
 * code under test share the one contrast rule (`core/theme/contrast`).
 *
 * @module testing/contrastOracle
 */

import { contrastRatio, solidLuminance } from '@/core/theme/contrast';

/**
 * The WCAG 2.2 contrast ratio of a colour on a surface, by the Kontrastprüfung.
 *
 * @param foreground - Text or accent colour; a translucent one is drawn over the surface first.
 * @param surface - The opaque surface it stands on.
 * @returns The ratio; throws (failing the test) when the Kontrastprüfung reads either colour as
 *   unreadable — a translucent surface among them.
 */
export function contrastOrThrow(foreground: string, surface: string): number {
    const result = contrastRatio(foreground, surface);
    if (result.kind !== 'ratio') {
        throw new Error(`no contrast for ${foreground} on ${surface}: ${result.value} is unreadable`);
    }
    return result.ratio;
}

/**
 * The WCAG 2.2 relative luminance of an opaque solid colour, by the Kontrastprüfung.
 *
 * @param color - An opaque solid colour.
 * @returns The luminance 0..1; throws (failing the test) for a colour it does not read.
 */
export function luminanceOrThrow(color: string): number {
    const result = solidLuminance(color);
    if (result === undefined) {
        throw new Error(`no luminance for ${color}`);
    }
    return result;
}
