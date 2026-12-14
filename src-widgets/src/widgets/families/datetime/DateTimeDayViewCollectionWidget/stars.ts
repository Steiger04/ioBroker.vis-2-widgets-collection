/**
 * The brightest stars over a place: where they stand and which of them the dusk lets through (ADR-0145 Nr. 3).
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/stars
 * @remarks
 * The catalogue holds the stars of the navigational star table and those that complete the figures one knows
 * (Orion, the Plough, Cassiopeia), J2000, precessed to the date by the rigorous angles of Meeus, „Astronomical
 * Algorithms“, chapter 21, which is good to far below the size a star is drawn. Pure.
 */
import {
    azimuthOf,
    centuriesOf,
    cos,
    siderealTimeOf,
    sin,
    type GeoPoint,
} from '@/widgets/families/datetime/shared/sun';

/** A star of the catalogue. */
export interface Star {
    /** Its right ascension, J2000, in degrees. */
    readonly ascension: number;
    /** Its declination, J2000, in degrees. */
    readonly declination: number;
    /** Its visual magnitude: the smaller, the brighter. */
    readonly magnitude: number;
    /** The colour it shines in, by its spectral class. */
    readonly color: string;
}

/** The colours of the spectral classes, as the eye sees them at night. */
const SPECTRAL = {
    O: '#cfdcff',
    B: '#d6e2ff',
    A: '#f2f5ff',
    F: '#fff9ef',
    G: '#fff1dc',
    K: '#ffd9ae',
    M: '#ffc08e',
} as const;

/** Right ascension and declination J2000 in degrees, magnitude, spectral class. */
const CATALOGUE: readonly (readonly [number, number, number, keyof typeof SPECTRAL])[] = [
    [101.29, -16.72, -1.46, 'A'],
    [95.99, -52.7, -0.74, 'A'],
    [219.9, -60.83, -0.27, 'G'],
    [213.92, 19.18, -0.05, 'K'],
    [279.23, 38.78, 0.03, 'A'],
    [79.17, 45.99, 0.08, 'G'],
    [78.63, -8.2, 0.13, 'B'],
    [114.83, 5.22, 0.34, 'F'],
    [24.43, -57.24, 0.46, 'B'],
    [88.79, 7.41, 0.5, 'M'],
    [210.96, -60.37, 0.61, 'B'],
    [297.7, 8.87, 0.76, 'A'],
    [186.65, -63.1, 0.76, 'B'],
    [68.98, 16.51, 0.86, 'K'],
    [247.35, -26.43, 0.96, 'M'],
    [201.3, -11.16, 0.97, 'B'],
    [116.33, 28.03, 1.14, 'K'],
    [344.41, -29.62, 1.16, 'A'],
    [310.36, 45.28, 1.25, 'A'],
    [191.93, -59.69, 1.25, 'B'],
    [152.09, 11.97, 1.39, 'B'],
    [104.66, -28.97, 1.5, 'B'],
    [113.65, 31.89, 1.58, 'A'],
    [263.4, -37.1, 1.63, 'B'],
    [187.79, -57.11, 1.64, 'M'],
    [81.28, 6.35, 1.64, 'B'],
    [81.57, 28.61, 1.65, 'B'],
    [84.05, -1.2, 1.69, 'B'],
    [85.19, -1.94, 1.77, 'O'],
    [193.51, 55.96, 1.77, 'A'],
    [165.93, 61.75, 1.79, 'K'],
    [51.08, 49.86, 1.82, 'F'],
    [107.1, -26.39, 1.82, 'F'],
    [264.33, -43.0, 1.84, 'F'],
    [276.04, -34.38, 1.85, 'B'],
    [206.89, 49.31, 1.86, 'B'],
    [89.88, 44.95, 1.9, 'A'],
    [99.43, 16.4, 1.92, 'A'],
    [306.41, -56.73, 1.94, 'B'],
    [95.67, -17.96, 1.98, 'B'],
    [37.95, 89.26, 1.98, 'F'],
    [141.9, -8.66, 2.0, 'K'],
    [31.79, 23.46, 2.0, 'K'],
    [56.87, 24.11, 1.6, 'B'],
    [83.0, -0.3, 2.23, 'O'],
    [86.94, -9.67, 2.06, 'B'],
    [165.46, 56.38, 2.37, 'A'],
    [178.46, 53.69, 2.44, 'A'],
    [183.86, 57.03, 3.31, 'A'],
    [200.98, 54.93, 2.23, 'A'],
    [10.13, 56.54, 2.24, 'K'],
    [2.29, 59.15, 2.28, 'F'],
    [14.18, 60.72, 2.15, 'B'],
    [21.45, 60.24, 2.68, 'A'],
    [28.6, 63.67, 3.37, 'B'],
    [47.04, 40.96, 2.12, 'B'],
    [2.1, 29.09, 2.06, 'B'],
    [346.19, 15.21, 2.49, 'B'],
    [345.94, 28.08, 2.42, 'M'],
    [3.31, 15.18, 2.83, 'B'],
    [177.26, 14.57, 2.14, 'A'],
    [154.99, 19.84, 2.08, 'K'],
    [222.68, 74.16, 2.08, 'K'],
    [233.67, 26.71, 2.24, 'A'],
    [263.73, 12.56, 2.1, 'A'],
    [283.82, -26.3, 2.06, 'B'],
    [240.08, -22.62, 2.29, 'B'],
    [183.79, -58.75, 2.79, 'B'],
    [332.06, -46.96, 1.74, 'B'],
    [138.3, -69.72, 1.69, 'A'],
    [125.63, -59.51, 1.86, 'K'],
    [122.38, -47.34, 1.83, 'O'],
];

/** The brightest stars, J2000. */
export const BRIGHT_STARS: readonly Star[] = CATALOGUE.map(([ascension, declination, magnitude, spectral]) => ({
    ascension,
    declination,
    magnitude,
    color: SPECTRAL[spectral],
}));

const DEGREE = Math.PI / 180;

/** A direction in the sky of a place. */
export interface SkyPlace {
    /** The height over the horizon in degrees, below it negative; without the lift of the air. */
    readonly height: number;
    /** The compass direction, in degrees clockwise from north, 0 to less than 360. */
    readonly azimuth: number;
}

/**
 * The ascension and declination of a J2000 star on a date (Meeus 21.3 and 21.4).
 *
 * @param star - The star.
 * @param centuries - The Julian centuries since J2000.
 * @returns Its ascension and declination of the date, in degrees.
 */
function precessed(star: Star, centuries: number): { ascension: number; declination: number } {
    const arc = (seconds: number): number => seconds / 3600;
    const t = centuries;
    const zeta = arc(2306.2181 * t + 0.30188 * t * t + 0.017998 * t ** 3);
    const z = arc(2306.2181 * t + 1.09468 * t * t + 0.018203 * t ** 3);
    const theta = arc(2004.3109 * t - 0.42665 * t * t - 0.041833 * t ** 3);
    const a = star.ascension + zeta;
    const d = star.declination;
    const A = cos(d) * sin(a);
    const B = cos(theta) * cos(d) * cos(a) - sin(theta) * sin(d);
    const C = sin(theta) * cos(d) * cos(a) + cos(theta) * sin(d);
    return { ascension: Math.atan2(A, B) / DEGREE + z, declination: Math.asin(C) / DEGREE };
}

/**
 * Where a star stands over a place.
 *
 * @param star - The star.
 * @param at - The time in ms.
 * @param place - The place.
 * @returns Its height and direction.
 */
export function starPlace(star: Star, at: number, place: GeoPoint): SkyPlace {
    const centuries = centuriesOf(at);
    const { ascension, declination } = precessed(star, centuries);
    const hourAngle = siderealTimeOf(centuries) + place.longitude - ascension;
    const height =
        Math.asin(sin(place.latitude) * sin(declination) + cos(place.latitude) * cos(declination) * cos(hourAngle)) /
        DEGREE;
    return { height, azimuth: azimuthOf(hourAngle, declination, place.latitude) };
}

/** A star as it shows. */
export interface ShownStar extends SkyPlace {
    /** Its place in {@link BRIGHT_STARS}. */
    readonly index: number;
    readonly magnitude: number;
    readonly color: string;
    /** How clearly it shows, 0 to 1: fainter near the limit the dusk sets and low over the horizon. */
    readonly light: number;
}

/** Under this height a star is lost in the haze of the horizon, in degrees. */
const LOWEST = 0.5;

/**
 * The faintest magnitude the dusk lets through: none while the sun is less than about 4° down, the brightest in
 * the blue hour, the whole catalogue in the night.
 *
 * @param sunHeight - How high the sun stands, in degrees.
 * @returns The magnitude.
 */
const faintestOf = (sunHeight: number): number => Math.min(3.4, ((-sunHeight - 4) / 10) * 4.2 - 1.4);

/**
 * The stars that show over a place.
 *
 * @param at - The time in ms.
 * @param place - The place.
 * @param sunHeight - How high the sun stands, in degrees.
 * @returns The stars over the horizon the dusk lets through.
 */
export function starsOver(at: number, place: GeoPoint, sunHeight: number): ShownStar[] {
    const faintest = faintestOf(sunHeight);
    const shown: ShownStar[] = [];
    BRIGHT_STARS.forEach((star, index) => {
        if (star.magnitude > faintest) {
            return;
        }
        const seen = starPlace(star, at, place);
        if (seen.height < LOWEST) {
            return;
        }
        const light = Math.min(1, (faintest - star.magnitude) / 1.2) * Math.min(1, Math.max(0.3, seen.height / 6));
        shown.push({ ...seen, index, magnitude: star.magnitude, color: star.color, light });
    });
    return shown;
}
