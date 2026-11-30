/**
 * The sRGB channels of a solid colour value, as MUI's colour maths reads it.
 *
 * @module lib/helper/solidChannels
 * @remarks
 * The one reading of a solid colour the derivations (`lib/helper/colorDerivation`) and the
 * Verlaufs-Lesung (`lib/helper/gradientReading`, every gradient stop) share: MUI's `decomposeColor` on the
 * form {@link forCalculation} hands it — hex in every length, `rgb(a)`, `hsl(a)` and `color()`, in
 * any letter case and either syntax. A colour name, `transparent`, `var(…)` and a gradient read as
 * nothing. Never throws.
 */

import { decomposeColor, hslToRgb } from '@mui/material/styles';

/** A colour's sRGB channels: red, green and blue 0..255, alpha 0..1. */
export interface ColorChannels {
    r: number;
    g: number;
    b: number;
    alpha: number;
}

/** `rgb()` / `hsl()` in CSS's space syntax, an alpha after a slash. */
const SPACE_SYNTAX = /^(rgb|hsl)a?\(\s*([^\s,/]+)\s+([^\s,/]+)\s+([^\s,/]+)\s*(?:\/\s*([^\s,/]+)\s*)?\)$/;

/**
 * A solid value as MUI's parser can calculate with it. MUI splits `rgb()` / `hsl()` on commas
 * only, so the space syntax CSS also reads comes out as `rgba(51, , , 0.5)` — hand it over in
 * the comma syntax. Trailing whitespace goes too: in a `#rgba` MUI counts it as a fifth digit.
 * So does the letter case: CSS reads `RGB(…)`, MUI's parser only knows the lower-case names.
 *
 * @param value - A solid colour value.
 * @returns The value in the form MUI's parser reads.
 */
export function forCalculation(value: string): string {
    const solid = value.trimEnd().toLowerCase();
    const match = SPACE_SYNTAX.exec(solid);
    if (!match) {
        return solid;
    }
    const [, name, first, second, third, opacity] = match;
    if (opacity === undefined) {
        return `${name}(${first}, ${second}, ${third})`;
    }
    const fraction = opacity.endsWith('%') ? parseFloat(opacity) / 100 : parseFloat(opacity);
    return `${name}a(${first}, ${second}, ${third}, ${fraction})`;
}

/**
 * Whether a colour calculation reads a solid value: MUI's `decomposeColor` (the parser behind
 * `alpha`/`lighten`) on the form {@link forCalculation} hands it.
 * MUI's parser throws on few malformed values: `#xyz` or `hsl(foo)` pass it with channels that
 * are no colour, and a derivation from them would write CSS the browser drops. Those read as nothing.
 *
 * @param value - A solid colour value.
 */
export function calculationReads(value: string): boolean {
    try {
        const channels: readonly number[] = decomposeColor(forCalculation(value)).values;
        return channels.length >= 3 && channels.length <= 4 && channels.every(channel => Number.isFinite(channel));
    } catch {
        return false;
    }
}

/**
 * The sRGB channels of a solid colour value.
 *
 * @param solid - A solid colour value (no gradient).
 * @returns The channels, or `undefined` when no colour calculation reads the value
 *   ({@link calculationReads}) or it names a colour space other than sRGB (`color(display-p3 …)`).
 */
export function solidChannelsOf(solid: string): ColorChannels | undefined {
    if (!calculationReads(solid)) {
        return undefined;
    }
    try {
        let color = decomposeColor(forCalculation(solid));
        if (color.type === 'hsl' || color.type === 'hsla') {
            color = decomposeColor(hslToRgb(forCalculation(solid)));
        }
        const values: readonly number[] = color.values;
        const scale = color.type === 'color' ? 255 : 1;
        if (color.type === 'color' && color.colorSpace !== 'srgb') {
            return undefined;
        }
        const [r, g, b] = values.map(channel => channel * scale);
        const alphaChannel = values.length > 3 ? values[3] : 1;
        return [r, g, b, alphaChannel].every(Number.isFinite) ? { r, g, b, alpha: alphaChannel } : undefined;
    } catch {
        return undefined;
    }
}
