/**
 * The CIEDE2000 colour difference of two sRGB colours — for tests that ask whether two colours look
 * alike (ADR-0126: an accent must not look like the error colour).
 *
 * @module lib/testing/colorDifference
 * @remarks
 * sRGB → CIE XYZ (D65) → CIELAB → ΔE₀₀ after Sharma, Wu and Dalal, "The CIEDE2000 Color-Difference
 * Formula" (2005). Common reading of the scale: below 1 not perceptible, 2–10 perceptible at a
 * glance, above 10 colours read as different ones.
 */

import { channelsOf } from '../helper/colorDerivation';

/** A colour in CIELAB: lightness 0..100 and the opponent axes a and b. */
export type Lab = readonly [number, number, number];

/** D65 reference white. */
const WHITE = [0.95047, 1, 1.08883] as const;

/**
 * The CIELAB coordinates of an opaque colour a colour calculation reads.
 *
 * @param color - Hex, rgb() or hsl().
 */
export function labOf(color: string): Lab {
    const channels = channelsOf(color);
    if (!channels) {
        throw new Error(`no colour: ${color}`);
    }
    const [r, g, b] = [channels.r, channels.g, channels.b].map(channel => {
        const c = channel / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    const xyz = [
        r * 0.4124564 + g * 0.3575761 + b * 0.1804375,
        r * 0.2126729 + g * 0.7151522 + b * 0.072175,
        r * 0.0193339 + g * 0.119192 + b * 0.9503041,
    ];
    const [fx, fy, fz] = xyz.map((value, i) => {
        const t = value / WHITE[i];
        return t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116;
    });
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

const DEG = Math.PI / 180;

/** The hue angle 0..360° of a point on the a/b plane. */
const hueOf = (b: number, a: number): number => {
    if (a === 0 && b === 0) {
        return 0;
    }
    const h = Math.atan2(b, a) / DEG;
    return h < 0 ? h + 360 : h;
};

/**
 * The CIEDE2000 difference of two CIELAB colours.
 *
 * @param first - One colour.
 * @param second - The other.
 * @returns ΔE₀₀ (0 for the same colour).
 */
export function deltaE2000(first: Lab, second: Lab): number {
    const [L1, a1, b1] = first;
    const [L2, a2, b2] = second;
    const meanC = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2;
    const G = 0.5 * (1 - Math.sqrt(meanC ** 7 / (meanC ** 7 + 25 ** 7)));
    const a1p = (1 + G) * a1;
    const a2p = (1 + G) * a2;
    const C1p = Math.hypot(a1p, b1);
    const C2p = Math.hypot(a2p, b2);
    const h1p = hueOf(b1, a1p);
    const h2p = hueOf(b2, a2p);
    const chromatic = C1p * C2p !== 0;

    let dhp = chromatic ? h2p - h1p : 0;
    if (dhp > 180) {
        dhp -= 360;
    } else if (dhp < -180) {
        dhp += 360;
    }
    const dL = L2 - L1;
    const dC = C2p - C1p;
    const dH = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp * DEG) / 2);

    const meanL = (L1 + L2) / 2;
    const meanCp = (C1p + C2p) / 2;
    let meanH = h1p + h2p;
    if (chromatic) {
        meanH = Math.abs(h1p - h2p) <= 180 ? meanH / 2 : (meanH + (meanH < 360 ? 360 : -360)) / 2;
    }
    const T =
        1 -
        0.17 * Math.cos((meanH - 30) * DEG) +
        0.24 * Math.cos(2 * meanH * DEG) +
        0.32 * Math.cos((3 * meanH + 6) * DEG) -
        0.2 * Math.cos((4 * meanH - 63) * DEG);
    const dTheta = 30 * Math.exp(-(((meanH - 275) / 25) ** 2));
    const RC = 2 * Math.sqrt(meanCp ** 7 / (meanCp ** 7 + 25 ** 7));
    const SL = 1 + (0.015 * (meanL - 50) ** 2) / Math.sqrt(20 + (meanL - 50) ** 2);
    const SC = 1 + 0.045 * meanCp;
    const SH = 1 + 0.015 * meanCp * T;
    const RT = -Math.sin(2 * dTheta * DEG) * RC;
    return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH));
}
