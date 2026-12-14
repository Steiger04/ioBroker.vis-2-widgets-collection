/**
 * Kontrastprüfung — the one contrast rule of the theme (ADR-0126 no. 3, 4, 6).
 *
 * @module core/theme/contrast
 * @remarks
 * Pure and component-free. The AA gate over the Vorlagen, the studio's contrast hints, the mark
 * on the glass opacity slider and the heating tones all measure with it, never on their own:
 * - {@link contrastRatio}: the WCAG 2.2 contrast ratio of a text (or accent) colour on a surface —
 *   on a Theme-Verlauf the weakest over every stop;
 * - {@link glassMix} / {@link glassMixes} / {@link glassContrast}: a glass tint at an opacity drawn
 *   over pure black and pure white — darkened where the glass darkens what lies behind (a brightness
 *   factor, applied to the channels as the browser's backdrop filter does) —, and the weakest
 *   contrast over both;
 * - {@link minGlassOpacity}: the lowest opacity (whole percent) at which every given text colour
 *   holds a threshold over both;
 * - {@link isMeasurable}: whether it measures a colour at all, as a text (or accent) colour or as a
 *   surface — the answer to „lesbar?“, never a probe measurement;
 * - {@link solidRatio}, {@link solidLuminance} and {@link solidMix}: ratio, luminance and mix of
 *   opaque solid colours, and {@link translucentMix}, two translucent tints as one, for a calculation
 *   that builds its own colours step by step (the Neutralstufe, `widgets/families/shared/colorStepping`) — the same
 *   formulas, no second one.
 *
 * Colours are read as the colour helpers read them: a solid by its Repräsentative Vollfarbe
 * (`channelsOf`), a gradient — linear or radial, by the Regeln für Farbeingaben — by every stop
 * (the measurable points of the Verlaufs-Lesung, `core/util/gradientReading`). A value no colour
 * calculation reads (a colour name, `var(…)`, `transparent`, a conic gradient, a gradient with
 * such a stop) and a translucent surface or stop (what lies beneath is unknown) are reported as
 * `unreadable`, never measured. Every mixed colour is rounded to the 8-bit channels the browser
 * paints.
 */

import { channelsOf, type ColorChannels } from '@/core/util/colorDerivation';
import { readStoredColor } from '@/core/util/colorInputRules';
import { isGradientColor } from '@/core/util/colorValidation';
import { readGradient } from '@/core/util/gradientReading';

/** WCAG 2.2 AA minimum for text (1.4.3). */
export const AA_TEXT = 4.5;

/** WCAG 2.2 AA minimum for graphical objects and UI components (1.4.11). */
export const AA_GRAPHIC = 3;

/**
 * The minimum for text on glass at its worst (ADR-0126 addendum 2026-12-01 "glass look"): WCAG's
 * threshold for large text — less than {@link AA_TEXT}, the price of a see-through glass.
 */
export const TEXT_ON_GLASS = 3;

/** What a contrast check found: the ratio, or the value no colour calculation reads. */
export type Contrast = { kind: 'ratio'; ratio: number } | { kind: 'unreadable'; value: string };

/** An opaque colour as sRGB channels 0..255. */
type Rgb = readonly [number, number, number];

/**
 * The one mixing formula: `top` (its alpha times `opacity`) over `under` (its own alpha), composed
 * source-over, unrounded — the colour and alpha the two give together.
 */
const sourceOver = (top: ColorChannels, under: ColorChannels, opacity = 1): ColorChannels => {
    const a = top.alpha * opacity;
    const alpha = a + under.alpha * (1 - a);
    const channel = (upper: number, lower: number): number =>
        alpha <= 0 ? 0 : (upper * a + lower * under.alpha * (1 - a)) / alpha;
    return { r: channel(top.r, under.r), g: channel(top.g, under.g), b: channel(top.b, under.b), alpha };
};

/** `top` (with its alpha) over the opaque `under`, rounded to 8-bit channels as painted. */
const composite = (top: ColorChannels, under: Rgb, opacity = 1): Rgb => {
    const { r, g, b } = sourceOver(top, { r: under[0], g: under[1], b: under[2], alpha: 1 }, opacity);
    return [Math.round(r), Math.round(g), Math.round(b)];
};

/**
 * The channels of an opaque solid colour — no gradient, alpha 1 — or undefined: what a surface point
 * and every `solid…` calculation take.
 */
const opaqueSolid = (value: string): ColorChannels | undefined => {
    if (isGradientColor(value)) {
        return undefined;
    }
    const solid = channelsOf(value);
    return solid && solid.alpha === 1 ? solid : undefined;
};

/** The sRGB channels of a colour as `[r, g, b]`. */
const rgbOf = ({ r, g, b }: ColorChannels): Rgb => [r, g, b];

/** WCAG 2.2 relative luminance of an sRGB colour. */
const luminance = (rgb: Rgb): number => {
    const [r, g, b] = rgb.map(channel => {
        const c = channel / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** WCAG 2.2 contrast ratio of two opaque colours. */
const ratioOf = (a: Rgb, b: Rgb): number => {
    const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (light + 0.05) / (dark + 0.05);
};

/**
 * The opaque points a surface shows, or the value that stands in the way.
 *
 * @param surface - A solid or a gradient.
 */
const surfacePoints = (surface: string): Rgb[] | { unreadable: string } => {
    const points = measurablePoints(surface);
    return points ? points.map(({ r, g, b }) => [r, g, b] as const) : { unreadable: surface };
};

/**
 * The opaque colours a surface shows: a linear or radial gradient the Regeln für Farbeingaben
 * accept by the measurable points of its reading, a solid by its own channels.
 *
 * @param surface - A solid or a gradient.
 * @returns The colours, or undefined when one is unreadable or translucent.
 */
function measurablePoints(surface: string): readonly ColorChannels[] | undefined {
    if (isGradientColor(surface)) {
        return readStoredColor(surface) === null ? undefined : readGradient(surface)?.points;
    }
    const solid = opaqueSolid(surface);
    return solid ? [solid] : undefined;
}

/** The backdrops a glass tint is checked over: pure black and pure white (ADR-0126 no. 3). */
export const GLASS_BACKDROPS = ['#000000', '#ffffff'] as const;

/** Pure black and pure white as channels. */
const BACKDROP_RGB: readonly Rgb[] = [
    [0, 0, 0],
    [255, 255, 255],
];

/**
 * The opaque mixes a glass tint shows at an opacity over black and white — both at the brightness the
 * glass leaves them (its backdrop filter scales the channels: white × 0.6 = 153) —, stop by stop.
 */
const glassPoints = (tint: readonly Rgb[], opacity: number, brightness: number): Rgb[] => {
    const dimmed = (channel: number): number => Math.round(channel * brightness);
    const backdrops = BACKDROP_RGB.map(([r, g, b]): Rgb => [dimmed(r), dimmed(g), dimmed(b)]);
    return tint.flatMap(([r, g, b]) =>
        backdrops.map(backdrop => composite({ r, g, b, alpha: 1 }, backdrop, Math.min(1, Math.max(0, opacity)))),
    );
};

/** The weakest ratio of a text colour over opaque points. */
const weakest = (text: ColorChannels, points: readonly Rgb[]): number =>
    Math.min(...points.map(point => ratioOf(composite(text, point), point)));

/** `#rrggbb` of opaque channels. */
const toHex = (rgb: Rgb): string => `#${rgb.map(channel => channel.toString(16).padStart(2, '0')).join('')}`;

/**
 * A solid glass tint at an opacity, drawn over a backdrop.
 *
 * @param tint - The tint (the Widget-Fläche), a solid colour.
 * @param opacity - Glass opacity 0..1.
 * @param backdrop - What lies behind, a solid colour ({@link GLASS_BACKDROPS} for the check).
 * @returns The mixed colour as `#rrggbb`, or undefined when tint or backdrop is no opaque solid a
 *   colour calculation reads (a gradient tint is mixed stop by stop in {@link glassContrast}).
 * @example
 * glassMix('#2c2c2e', 0.78, '#ffffff') // → '#5a5a5c'
 */
export function glassMix(tint: string, opacity: number, backdrop: string): string | undefined {
    if (isGradientColor(tint) || isGradientColor(backdrop)) {
        return undefined;
    }
    const tintPoints = surfacePoints(tint);
    const backdropPoints = surfacePoints(backdrop);
    if (!Array.isArray(tintPoints) || !Array.isArray(backdropPoints)) {
        return undefined;
    }
    const [r, g, b] = tintPoints[0];
    return toHex(composite({ r, g, b, alpha: 1 }, backdropPoints[0], Math.min(1, Math.max(0, opacity))));
}

/**
 * Every opaque colour a glass tint shows at an opacity over pure black and pure white — stop by stop
 * on a Theme-Verlauf: the backdrops {@link glassContrast} measures a text on, for a calculation that
 * steps its own colours over them (the Neutralstufe under Glas, `widgets/families/shared/colorStepping`).
 *
 * @param tint - The glass tint (the Widget-Fläche): a solid or a gradient.
 * @param opacity - Glass opacity 0..1.
 * @param brightness - What the glass leaves of the brightness behind it (1: none darkened).
 * @returns `rgb()` per stop, over black and then over white; undefined when no colour calculation
 *   reads the tint or it is translucent.
 * @example
 * glassMixes('#2c2c2e', 0.78) // → ['rgb(34, 34, 36)', 'rgb(90, 90, 92)']
 */
export function glassMixes(tint: string, opacity: number, brightness = 1): string[] | undefined {
    const points = surfacePoints(tint);
    return Array.isArray(points)
        ? glassPoints(points, opacity, brightness).map(([r, g, b]) => `rgb(${r}, ${g}, ${b})`)
        : undefined;
}

/**
 * The weakest contrast of a colour on a glass tint at an opacity, over pure black and pure white —
 * on a tinting Theme-Verlauf over every stop as well.
 *
 * @param foreground - Text or accent colour.
 * @param tint - The glass tint (the Widget-Fläche): a solid or a gradient.
 * @param opacity - Glass opacity 0..1.
 * @param brightness - What the glass leaves of the brightness behind it (1: none darkened).
 * @returns The weakest ratio, or the value no colour calculation reads.
 */
export function glassContrast(foreground: string, tint: string, opacity: number, brightness = 1): Contrast {
    const text = channelsOf(foreground);
    if (!text) {
        return { kind: 'unreadable', value: foreground };
    }
    const points = surfacePoints(tint);
    if (!Array.isArray(points)) {
        return { kind: 'unreadable', value: points.unreadable };
    }
    return { kind: 'ratio', ratio: weakest(text, glassPoints(points, opacity, brightness)) };
}

/** The lowest safe glass opacity, or why there is none. */
export type GlassOpacity =
    { kind: 'opacity'; opacity: number } | { kind: 'unreachable' } | { kind: 'unreadable'; value: string };

/**
 * The lowest glass opacity, in whole percent, at which every text colour holds a threshold on the
 * tint over pure black and pure white — the contrast-safe lower bound of the opacity slider.
 *
 * @param tint - The glass tint (the Widget-Fläche): a solid or a gradient.
 * @param foregrounds - The text colours that must stay readable (text primary and secondary).
 * @param threshold - Minimum ratio, default {@link AA_TEXT}.
 * @param brightness - What the glass leaves of the brightness behind it (1: none darkened).
 * @returns The opacity 0..1, `unreachable` when even the opaque tint misses the threshold, or the
 *   value no colour calculation reads.
 * @example
 * minGlassOpacity('#ffffff', ['#1d1d1f', '#3d3d41']) // → { kind: 'opacity', opacity: 0.66 }
 */
export function minGlassOpacity(
    tint: string,
    foregrounds: readonly string[],
    threshold = AA_TEXT,
    brightness = 1,
): GlassOpacity {
    const points = surfacePoints(tint);
    if (!Array.isArray(points)) {
        return { kind: 'unreadable', value: points.unreadable };
    }
    const texts: ColorChannels[] = [];
    for (const foreground of foregrounds) {
        const text = channelsOf(foreground);
        if (!text) {
            return { kind: 'unreadable', value: foreground };
        }
        texts.push(text);
    }
    for (let percent = 0; percent <= 100; percent++) {
        const mixes = glassPoints(points, percent / 100, brightness);
        if (texts.every(text => weakest(text, mixes) >= threshold)) {
            return { kind: 'opacity', opacity: percent / 100 };
        }
    }
    return { kind: 'unreachable' };
}

/**
 * The WCAG 2.2 contrast ratio of two opaque solid colours, unrounded.
 *
 * @param a - An opaque solid colour.
 * @param b - Another opaque solid colour; the order does not matter.
 * @returns The ratio, or undefined when either is translucent, a gradient or no colour a
 *   calculation reads.
 * @example
 * solidRatio('#767676', '#ffffff') // → 4.54…
 */
export function solidRatio(a: string, b: string): number | undefined {
    const first = opaqueSolid(a);
    const second = opaqueSolid(b);
    return first && second ? ratioOf(rgbOf(first), rgbOf(second)) : undefined;
}

/**
 * The WCAG 2.2 relative luminance of an opaque solid colour, unrounded: which of two colours lies
 * lighter.
 *
 * @param color - An opaque solid colour.
 * @returns The luminance 0..1, or undefined when the colour is translucent, a gradient or no colour
 *   a calculation reads.
 * @example
 * solidLuminance('#ffffff') // → 1
 */
export function solidLuminance(color: string): number | undefined {
    const solid = opaqueSolid(color);
    return solid ? luminance(rgbOf(solid)) : undefined;
}

/**
 * A solid colour — with its own alpha, times an opacity — drawn over an opaque solid, rounded to the
 * 8-bit channels the browser paints.
 *
 * @param top - A solid colour, translucent or opaque; an alpha past 0..1 is clamped, as CSS paints it.
 * @param under - The opaque solid colour beneath.
 * @param opacity - Opacity 0..1 the top colour is drawn at, on top of its own alpha; default 1.
 * @returns The opaque mix as `rgb(r, g, b)`, or undefined when `top` is a gradient or no colour a
 *   calculation reads, or `under` is no opaque solid.
 * @example
 * solidMix('#E5534B', '#121A26', 0.16) // → 'rgb(52, 35, 44)'
 * solidMix('rgba(0, 0, 0, 0.6)', '#ffffff') // → 'rgb(102, 102, 102)'
 */
export function solidMix(top: string, under: string, opacity = 1): string | undefined {
    const color = isGradientColor(top) ? undefined : channelsOf(top);
    const ground = opaqueSolid(under);
    if (!color || !ground) {
        return undefined;
    }
    const alpha = Math.min(1, Math.max(0, color.alpha));
    const [r, g, b] = composite({ ...color, alpha }, rgbOf(ground), Math.min(1, Math.max(0, opacity)));
    return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Two solid colours laid one over the other, as one colour: drawn over any surface it gives what
 * `top` over `under` over that surface gives (source-over composes) — for two translucent tints that
 * paint as one (a tint on a translucent level, `widgets/families/heating/shared/tones`). The mixing formula of
 * {@link solidMix}, without an opaque ground.
 *
 * @param top - A solid colour, translucent or opaque; an alpha past 0..1 is clamped, as CSS paints it.
 * @param under - The solid colour beneath, translucent or opaque; its alpha clamped alike.
 * @returns The mix as `rgba(r, g, b, a)`, channels rounded to 8 bits and the alpha to four places
 *   (`rgba(0, 0, 0, 0)` where both are fully transparent), or undefined when either is a gradient or
 *   no colour a calculation reads.
 * @example
 * translucentMix('rgba(255, 255, 255, 0.5)', 'rgba(0, 0, 0, 0.5)') // → 'rgba(170, 170, 170, 0.75)'
 */
export function translucentMix(top: string, under: string): string | undefined {
    const upper = isGradientColor(top) ? undefined : channelsOf(top);
    const lower = isGradientColor(under) ? undefined : channelsOf(under);
    if (!upper || !lower) {
        return undefined;
    }
    const clamp = (alpha: number): number => Math.min(1, Math.max(0, alpha));
    const { r, g, b, alpha } = sourceOver(
        { ...upper, alpha: clamp(upper.alpha) },
        { ...lower, alpha: clamp(lower.alpha) },
    );
    if (alpha <= 0) {
        return 'rgba(0, 0, 0, 0)';
    }
    return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${Math.round(alpha * 10000) / 10000})`;
}

/** The two roles a colour takes in a contrast check. */
export type ContrastRole = 'foreground' | 'surface';

/**
 * Whether the Kontrastprüfung measures a colour at all in a role: a text (or accent) colour when a
 * colour calculation reads it — a translucent one too, it is drawn over the surface first; a surface
 * when every point it shows is an opaque colour a calculation reads (a solid, or a linear or radial
 * gradient of such stops). A colour name, `var(…)`, `transparent` and, for a surface, a translucent
 * colour or stop (what lies beneath is unknown) are not measurable.
 *
 * @param value - The colour.
 * @param role - Text or accent colour (`foreground`), or the surface it stands on.
 * @example
 * isMeasurable('rgba(0, 0, 0, 0.6)', 'foreground') // → true
 * isMeasurable('rgba(0, 0, 0, 0.6)', 'surface') // → false
 * isMeasurable('var(--my-text)', 'foreground') // → false
 */
export function isMeasurable(value: string, role: ContrastRole): boolean {
    return role === 'foreground' ? channelsOf(value) !== undefined : measurablePoints(value) !== undefined;
}

/**
 * The WCAG 2.2 contrast ratio of a colour on a surface.
 *
 * @param foreground - Text or accent colour; a translucent one is drawn over the surface first.
 * @param surface - The surface it stands on.
 * @returns The ratio, or the value no colour calculation reads.
 * @example
 * contrastRatio('#ffffff', '#000000') // → { kind: 'ratio', ratio: 21 }
 * contrastRatio('red', '#ffffff') // → { kind: 'unreadable', value: 'red' }
 */
export function contrastRatio(foreground: string, surface: string): Contrast {
    const text = channelsOf(foreground);
    if (!text) {
        return { kind: 'unreadable', value: foreground };
    }
    const points = surfacePoints(surface);
    if (!Array.isArray(points)) {
        return { kind: 'unreadable', value: points.unreadable };
    }
    return { kind: 'ratio', ratio: weakest(text, points) };
}
