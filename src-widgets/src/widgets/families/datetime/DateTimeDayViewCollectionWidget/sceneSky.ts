/**
 * The Szenenhimmel of the Horizont: the sky worked out from the sun's height, by single scattering in air, haze and
 * ozone, and the sun disc seen through it (ADR-0145 Nr. 3 and 9).
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/sceneSky
 * @remarks
 * The method of the design board „SonneSzenen“: single scattering by Rayleigh and Mie with ozone absorption and the
 * earth's shadow, values after Bruneton (2017) and Hillaire (2020). The light scattered towards the eye, without the
 * phase functions, is a lookup table over view height and angle to the sun, worked out once per tenth of a degree of
 * sun height and kept; a pixel reads it, adds the phase functions, opens up like an eye through the dusk (exposure,
 * Purkinje shift) and is tone-mapped to sRGB. The sun disc takes the colour of the light that reaches through the
 * air, with limb darkening and the flattening the refraction gives it. Never from the theme. Pure, without the DOM.
 */

/** A colour as red, green and blue, 0 to 255. */
export type Rgb = readonly [number, number, number];

/** A direction in the sky: height over the horizon and compass direction, in degrees. */
export interface SkyDirection {
    readonly height: number;
    readonly azimuth: number;
}

const DEGREE = Math.PI / 180;

/** The atmosphere: radii of the ground and its top, the eye's height, scattering, scale heights, ozone, all in m. */
const ATMOSPHERE = {
    ground: 6360e3,
    top: 6420e3,
    eye: 200,
    rayleigh: [5.802e-6, 13.558e-6, 33.1e-6],
    rayleighHeight: 8000,
    mieScattering: 6.0e-6,
    mieExtinction: 6.7e-6,
    mieHeight: 2400,
    mieG: 0.82,
    // Weighted towards the Chappuis band, which keeps the twilight blue.
    ozone: [2.6e-6, 2.2e-6, 0.1e-6],
} as const;

/** The table: view heights from −3° to 90°, dense at the horizon, by angles to the sun from 0° to 180°. */
const VIEWS = 32;
const ANGLES = 16;
/** The steps along a view ray, and along the ray from a point to the sun. */
const RAY_STEPS = 20;
const SUN_STEPS = 6;

/**
 * Below this height of the sun the sky no longer changes to the eye: the scattered light is gone and the exposure
 * has reached its end, so every darker sun draws this sky.
 */
const DARKEST = -18;

/**
 * The step of the sun's height a sky is worked out for: a tenth of a degree, all suns below {@link DARKEST} in one.
 *
 * @param height - The sun's height, in degrees.
 * @returns The step, in tenths of a degree.
 */
export const skyStepOf = (height: number): number => Math.round(Math.max(DARKEST, height) * 10);

/** Where a ray from a point in a direction meets a sphere round the earth's centre; −1 where it does not. */
function hit(py: number, x: number, y: number, z: number, dx: number, dy: number, dz: number, radius: number): number {
    const b = x * dx + (y + py) * dy + z * dz;
    const c = x * x + (y + py) * (y + py) + z * z - radius * radius;
    const disc = b * b - c;
    if (disc < 0) {
        return -1;
    }
    const s = Math.sqrt(disc);
    const near = -b - s;
    const far = -b + s;
    return near > 0 ? near : far > 0 ? far : -1;
}

/**
 * The light that reaches from the top of the atmosphere to a point, per channel, into `out`.
 *
 * @returns Whether it reaches at all: not where the ground is in the way.
 */
function transmittance(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    steps: number,
    out: number[],
): boolean {
    const A = ATMOSPHERE;
    if (hit(0, x, y, z, dx, dy, dz, A.ground) > 0) {
        return false;
    }
    const length = hit(0, x, y, z, dx, dy, dz, A.top);
    let air = 0;
    let haze = 0;
    let ozone = 0;
    if (length > 0) {
        const dt = length / steps;
        for (let i = 0; i < steps; i++) {
            const t = (i + 0.5) * dt;
            const px = x + dx * t;
            const py = y + dy * t;
            const pz = z + dz * t;
            const h = Math.sqrt(px * px + py * py + pz * pz) - A.ground;
            air += Math.exp(-h / A.rayleighHeight) * dt;
            haze += Math.exp(-h / A.mieHeight) * dt;
            ozone += Math.max(0, 1 - Math.abs(h - 25000) / 15000) * dt;
        }
    }
    for (let c = 0; c < 3; c++) {
        out[c] = Math.exp(-(A.rayleigh[c] * air + A.mieExtinction * haze + A.ozone[c] * ozone));
    }
    return true;
}

/** The table of one sun height: the light scattered by air and by haze, per view, angle and channel. */
interface SkyTable {
    readonly air: Float32Array;
    readonly haze: Float32Array;
}

/** The tables worked out so far, by step; the oldest goes beyond {@link KEPT}. */
const TABLES = new Map<number, SkyTable>();
const KEPT = 40;

/** The table of a sun height step. */
function tableOf(step: number): SkyTable {
    const kept = TABLES.get(step);
    if (kept) {
        return kept;
    }
    const A = ATMOSPHERE;
    const sun = (step / 10) * DEGREE;
    const sdy = Math.sin(sun);
    const sdz = Math.cos(sun);
    const eye = A.ground + A.eye;
    const air = new Float32Array(VIEWS * ANGLES * 3);
    const haze = new Float32Array(VIEWS * ANGLES * 3);
    const toSun = [0, 0, 0];
    const sr = [0, 0, 0];
    const sm = [0, 0, 0];
    for (let k = 0; k < VIEWS; k++) {
        const height = (-3 + 93 * (k / (VIEWS - 1)) ** 2) * DEGREE;
        for (let j = 0; j < ANGLES; j++) {
            const angle = (j / (ANGLES - 1)) * Math.PI;
            const dx = Math.cos(height) * Math.sin(angle);
            const dy = Math.sin(height);
            const dz = Math.cos(height) * Math.cos(angle);
            let length = hit(eye, 0, 0, 0, dx, dy, dz, A.top);
            const ground = hit(eye, 0, 0, 0, dx, dy, dz, A.ground);
            if (ground > 0) {
                length = Math.min(length, ground);
            }
            let oR = 0;
            let oM = 0;
            let oO = 0;
            let previous = 0;
            sr.fill(0);
            sm.fill(0);
            for (let i = 0; i < RAY_STEPS; i++) {
                const t1 = length * ((i + 1) / RAY_STEPS) ** 2;
                const dt = t1 - previous;
                const t = previous + dt / 2;
                previous = t1;
                const x = dx * t;
                const y = eye + dy * t;
                const z = dz * t;
                const h = Math.sqrt(x * x + y * y + z * z) - A.ground;
                const dR = Math.exp(-h / A.rayleighHeight);
                const dM = Math.exp(-h / A.mieHeight);
                oR += dR * dt;
                oM += dM * dt;
                oO += Math.max(0, 1 - Math.abs(h - 25000) / 15000) * dt;
                if (!transmittance(x, y, z, 0, sdy, sdz, SUN_STEPS, toSun)) {
                    continue;
                }
                for (let c = 0; c < 3; c++) {
                    const through = Math.exp(-(A.rayleigh[c] * oR + A.mieExtinction * oM + A.ozone[c] * oO)) * toSun[c];
                    sr[c] += through * dR * dt;
                    sm[c] += through * dM * dt;
                }
            }
            const o = (k * ANGLES + j) * 3;
            for (let c = 0; c < 3; c++) {
                air[o + c] = sr[c] * A.rayleigh[c];
                haze[o + c] = sm[c] * A.mieScattering;
            }
        }
    }
    if (TABLES.size >= KEPT) {
        TABLES.delete(TABLES.keys().next().value!);
    }
    const table = { air, haze };
    TABLES.set(step, table);
    return table;
}

/** How far the eye opens with the sun at a height: up through the dusk, so the blue hour shows and the night stays dark. */
function exposureOf(height: number): number {
    const KEYS = [
        [-14, 90],
        [-10, 70],
        [-7, 38],
        [-4, 12],
        [-1, 3.2],
        [3, 1.5],
        [10, 1],
    ] as const;
    if (height <= KEYS[0][0]) {
        return KEYS[0][1] * 1.5;
    }
    for (let i = 1; i < KEYS.length; i++) {
        if (height <= KEYS[i][0]) {
            const [a, va] = KEYS[i - 1];
            const [b, vb] = KEYS[i];
            return Math.exp(Math.log(va) + ((Math.log(vb) - Math.log(va)) * (height - a)) / (b - a)) * 1.5;
        }
    }
    return 1.5;
}

/** What paints a sky of one sun. */
interface Painter {
    readonly table: SkyTable;
    readonly exposure: number;
    readonly sunAzimuth: number;
    readonly sx: number;
    readonly sy: number;
    readonly sz: number;
    readonly mie: number;
    /** How much light of the dusk there is, and how strong and how high its pink belt stands. */
    readonly dusk: number;
    readonly belt: number;
    readonly beltHeight: number;
}

function painterOf(sun: SkyDirection): Painter {
    const step = skyStepOf(sun.height);
    const height = (step / 10) * DEGREE;
    const azimuth = sun.azimuth * DEGREE;
    const g = ATMOSPHERE.mieG;
    return {
        table: tableOf(step),
        exposure: 22 * exposureOf(step / 10),
        sunAzimuth: sun.azimuth,
        sx: Math.cos(height) * Math.sin(azimuth),
        sy: Math.sin(height),
        sz: Math.cos(height) * Math.cos(azimuth),
        mie: ((3 / (8 * Math.PI)) * (1 - g * g)) / (2 + g * g),
        dusk: duskOf(step / 10),
        belt: Math.max(0, 1 - Math.abs(step / 10 + 2) / 4),
        beltHeight: 7 - 1.6 * (step / 10),
    };
}

/** The faint light of the night sky, and how the eye shifts to blue in the dark. */
const NIGHT = [0.0035, 0.0055, 0.0125] as const;
const PURKINJE = [0.55, 0.85, 1.75] as const;

/**
 * The light of the dusk that has been scattered more than once, which the single scattering of the table misses: by
 * the sun's height how much of it there is, its blue all over the sky, and opposite the sun the pink of the belt of
 * Venus, which climbs while the sun sinks. As the opened eye sees it.
 */
const DUSK = {
    blue: [0.052, 0.088, 0.21],
    belt: [0.17, 0.062, 0.085],
    strength: [
        [-15, 0],
        [-12, 0.06],
        [-9, 0.28],
        [-6, 0.72],
        [-3.5, 1],
        [-1, 0.75],
        [2, 0.25],
        [5, 0],
    ],
} as const;

/** How much light of the dusk there is with the sun at a height, 0 to 1. */
function duskOf(height: number): number {
    const { strength } = DUSK;
    const next = strength.findIndex(([at]) => at >= height);
    if (next <= 0) {
        return 0;
    }
    const [[low, from], [high, to]] = [strength[next - 1], strength[next]];
    return from + ((height - low) / (high - low)) * (to - from);
}

const aces = (v: number): number => {
    const x = Math.max(0, v);
    return Math.min(1, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14));
};

/** One pixel of the sky, into `out` as sRGB 0 to 255. */
function paintPixel(P: Painter, viewHeight: number, viewAzimuth: number, out: number[]): void {
    const { air, haze } = P.table;
    const g = ATMOSPHERE.mieG;
    const h = viewHeight * DEGREE;
    const a = viewAzimuth * DEGREE;
    const mu = Math.cos(h) * Math.sin(a) * P.sx + Math.sin(h) * P.sy + Math.cos(h) * Math.cos(a) * P.sz;
    const apart = Math.abs(((((viewAzimuth - P.sunAzimuth) % 360) + 540) % 360) - 180);
    const u = Math.sqrt(Math.max(0, Math.min(1, (viewHeight + 3) / 93))) * (VIEWS - 1);
    const w = (apart / 180) * (ANGLES - 1);
    const k0 = Math.min(VIEWS - 2, Math.floor(u));
    const j0 = Math.min(ANGLES - 2, Math.floor(w));
    const fu = u - k0;
    const fw = w - j0;
    const i00 = (k0 * ANGLES + j0) * 3;
    const i01 = i00 + 3;
    const i10 = i00 + ANGLES * 3;
    const i11 = i10 + 3;
    const phaseAir = (3 / (16 * Math.PI)) * (1 + mu * mu);
    const phaseHaze = (P.mie * (1 + mu * mu)) / (1 + g * g - 2 * g * mu) ** 1.5;
    const low = Math.max(0, Math.min(1, 1 - viewHeight / 25));
    const blue = P.dusk * (0.5 + 0.35 * low + 0.3 * (1 - apart / 180));
    const belt = P.belt * (apart / 180) ** 2 * Math.exp(-(((viewHeight - P.beltHeight) / 8) ** 2));
    let L0 = 0;
    let L1 = 0;
    let L2 = 0;
    for (let c = 0; c < 3; c++) {
        const r =
            (air[i00 + c] * (1 - fw) + air[i01 + c] * fw) * (1 - fu) +
            (air[i10 + c] * (1 - fw) + air[i11 + c] * fw) * fu;
        const m =
            (haze[i00 + c] * (1 - fw) + haze[i01 + c] * fw) * (1 - fu) +
            (haze[i10 + c] * (1 - fw) + haze[i11 + c] * fw) * fu;
        const L =
            P.exposure * (r * phaseAir + m * phaseHaze) +
            NIGHT[c] * (0.55 + 0.45 * low) +
            DUSK.blue[c] * blue +
            DUSK.belt[c] * belt;
        if (c === 0) {
            L0 = L;
        } else if (c === 1) {
            L1 = L;
        } else {
            L2 = L;
        }
    }
    const lum = 0.2126 * L0 + 0.7152 * L1 + 0.0722 * L2;
    const pk = Math.max(0, Math.min(1, 1 - lum / 0.12)) * 0.6;
    let M0 = L0 * (1 - pk) + lum * PURKINJE[0] * pk;
    let M1 = L1 * (1 - pk) + lum * PURKINJE[1] * pk;
    let M2 = L2 * (1 - pk) + lum * PURKINJE[2] * pk;
    const m0 = 0.2126 * M0 + 0.7152 * M1 + 0.0722 * M2;
    // Richer colours, but none so rich that a channel runs dry: the glow of a low sun stays golden, not a bare yellow.
    const least = Math.min(M0, M1, M2);
    const rich = Math.max(0.5, Math.min(1.35, (0.82 * m0) / Math.max(1e-9, m0 - least)));
    M0 = Math.max(0, m0 + (M0 - m0) * rich);
    M1 = Math.max(0, m0 + (M1 - m0) * rich);
    M2 = Math.max(0, m0 + (M2 - m0) * rich);
    const ml = 0.2126 * M0 + 0.7152 * M1 + 0.0722 * M2 + 1e-9;
    const scale = aces(ml) / ml;
    out[0] = (Math.min(1, M0 * scale) * 0.75 + aces(M0) * 0.25) ** (1 / 2.2) * 255;
    out[1] = (Math.min(1, M1 * scale) * 0.75 + aces(M1) * 0.25) ** (1 / 2.2) * 255;
    out[2] = (Math.min(1, M2 * scale) * 0.75 + aces(M2) * 0.25) ** (1 / 2.2) * 255;
}

/**
 * The colour of the sky of a sun in a direction.
 *
 * @param sun - Where the sun stands; its height counts by the tenth of a degree.
 * @param view - Where one looks.
 * @returns The colour, sRGB 0 to 255, not rounded.
 */
export function sceneSkyColor(sun: SkyDirection, view: SkyDirection): Rgb {
    const out = [0, 0, 0];
    paintPixel(painterOf(sun), view.height, view.azimuth, out);
    return [out[0], out[1], out[2]];
}

/**
 * The sky of a sun as pixels, with a faint dither against banding.
 *
 * @param sun - Where the sun stands.
 * @param width - The width in pixels.
 * @param height - The height in pixels.
 * @param directionOf - The direction of a pixel's centre, from its place as parts of the width and the height.
 * @returns RGBA, row by row, opaque.
 */
export function sceneSkyPixels(
    sun: SkyDirection,
    width: number,
    height: number,
    directionOf: (x: number, y: number) => SkyDirection,
): Uint8ClampedArray<ArrayBuffer> {
    const P = painterOf(sun);
    const px = new Uint8ClampedArray(width * height * 4);
    const out = [0, 0, 0];
    let seed = 12345;
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const view = directionOf((x + 0.5) / width, (y + 0.5) / height);
            paintPixel(P, view.height, view.azimuth, out);
            const o = (y * width + x) * 4;
            for (let c = 0; c < 3; c++) {
                seed = (seed * 1664525 + 1013904223) >>> 0;
                px[o + c] = out[c] + (seed / 4294967296 - 0.5);
            }
            px[o + 3] = 255;
        }
    }
    return px;
}

/**
 * How much the air lifts a body near the horizon (Sæmundsson), in degrees.
 *
 * @param height - Its true height, in degrees.
 * @returns The lift.
 */
export function refractionOf(height: number): number {
    const h = Math.max(-1.9, height);
    return 1.02 / Math.tan((h + 10.3 / (h + 5.11)) * DEGREE) / 60;
}

/** The sun disc as it shows through the air. */
export interface SunDisc {
    /** Whether it shows: not once the air lets nearly nothing through, nor well below the horizon. */
    readonly shown: boolean;
    /** Its colour at the centre, sRGB 0 to 255. */
    readonly color: Rgb;
    /** How much each channel darkens towards the edge: limb darkening, gone in the glare of a high sun. */
    readonly limb: Rgb;
    /** Its height against its width: the refraction flattens it at the horizon. */
    readonly flat: number;
    /** How strong its glow is, 0 to 1. */
    readonly glow: number;
}

/** Limb darkening per channel: the edge of the sun is darker and redder. */
const LIMB = [0.3, 0.4, 0.55] as const;

/**
 * The sun disc of a sun height.
 *
 * @param height - The sun's true height, in degrees.
 * @returns The disc.
 */
export function sunDiscOf(height: number): SunDisc {
    const seen = height + refractionOf(height);
    const through = [0, 0, 0];
    if (
        !transmittance(
            0,
            ATMOSPHERE.ground + ATMOSPHERE.eye,
            0,
            0,
            Math.sin(seen * DEGREE),
            Math.cos(seen * DEGREE),
            24,
            through,
        )
    ) {
        through.fill(0);
    }
    const most = Math.max(through[0], through[1], through[2], 1e-6);
    // A high sun glares white; low in the sky its own reddening shows.
    const hot = Math.max(0, Math.min(1, (through[1] / Math.max(through[0], 1e-6) - 0.35) / 0.4));
    const channel = (c: number): number => 255 * ((through[c] / most) ** (1 / 2.2) * (1 - hot) + hot);
    const radius = 0.2665;
    return {
        shown: most > 0.002 && seen > -1.5,
        color: [channel(0), channel(1), channel(2)],
        limb: [LIMB[0] * (1 - hot), LIMB[1] * (1 - hot), LIMB[2] * (1 - hot)],
        flat: 1 - (refractionOf(height - radius) - refractionOf(height + radius)) / (2 * radius),
        glow: Math.min(1, most * 3) * 0.77,
    };
}

/** The hills of the Horizont, far to near, each as colours across it. */
export interface HillTones {
    readonly far: readonly Rgb[];
    readonly mid: readonly Rgb[];
    readonly near: readonly Rgb[];
}

/** The green of the land in full daylight. */
const LAND = [30, 52, 36] as const;

/**
 * The colours of the hills: the farther a ridge, the more it takes the colour of the horizon sky in its direction
 * (aerial perspective); by day the green of the land shows through.
 *
 * @param sun - Where the sun stands.
 * @param azimuths - The directions across the hills, left to right.
 * @param ahead - The direction one looks in, for the colour high up.
 * @returns The colours at each direction.
 */
export function hillTonesOf(sun: SkyDirection, azimuths: readonly number[], ahead: number): HillTones {
    const P = painterOf(sun);
    const high = [0, 0, 0];
    paintPixel(P, 70, ahead, high);
    const day = Math.max(0, Math.min(1, (sun.height + 2) / 14)) ** 1.5;
    const horizon = azimuths.map(azimuth => {
        const out = [0, 0, 0];
        paintPixel(P, 1.5, azimuth, out);
        return out;
    });
    const tones = (highK: number, horizonK: number, landK: number): Rgb[] =>
        horizon.map(
            low =>
                [0, 1, 2].map(c => (high[c] * highK + LAND[c] * day * landK) * (1 - horizonK) + low[c] * horizonK) as [
                    number,
                    number,
                    number,
                ],
        );
    return { far: tones(0.36, 0.3, 0.35), mid: tones(0.2, 0.13, 0.6), near: tones(0.1, 0.04, 0.7) };
}
