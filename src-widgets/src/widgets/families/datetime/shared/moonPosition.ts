/**
 * Where the moon stands: on the ecliptic, over a place, and how much of it is lit.
 *
 * @module widgets/families/datetime/shared/moonPosition
 * @remarks
 * The lunar theory of Jean Meeus, „Astronomical Algorithms“, chapter 47, with all terms of its tables 47.A and 47.B:
 * good to about ten arc seconds in longitude and to a few kilometres in distance. Over a place the moon stands lower
 * than seen from the centre of the earth (its parallax, up to a degree), and that is where it rises and sets. Its
 * light and its age follow from how far it is ahead of the sun (ADR-0145 no. 8). Pure; ADR-0145 forbids a library.
 */
import {
    azimuthOf,
    centuriesOf,
    cos,
    sin,
    siderealTimeOf,
    sunLongitude,
    type GeoPoint,
} from '@/widgets/families/shared/sun';

const DEGREE = Math.PI / 180;

/**
 * How far Terrestrial Time, which the theory counts in, runs ahead of the clocks: 69 seconds in 2025 and 2026 by the
 * IERS, and it changes by about a second in a few years — far below the minute the times are given to.
 */
export const TERRESTRIAL_AHEAD = 69_000;

/** The time from one new moon to the next on average, in days. */
export const SYNODIC_MONTH = 29.530588861;

/** The equatorial radius of the earth, in km. */
const EARTH_RADIUS = 6378.14;

/** The astronomical unit, in km. */
const ASTRONOMICAL_UNIT = 149_597_870.7;

/** Terms of the longitude and the distance: multiples of D, M, M′ and F; the sine in 1e-6°, the cosine in m. */
const LONGITUDE_AND_DISTANCE: readonly (readonly [number, number, number, number, number, number])[] = [
    [0, 0, 1, 0, 6288774, -20905355],
    [2, 0, -1, 0, 1274027, -3699111],
    [2, 0, 0, 0, 658314, -2955968],
    [0, 0, 2, 0, 213618, -569925],
    [0, 1, 0, 0, -185116, 48888],
    [0, 0, 0, 2, -114332, -3149],
    [2, 0, -2, 0, 58793, 246158],
    [2, -1, -1, 0, 57066, -152138],
    [2, 0, 1, 0, 53322, -170733],
    [2, -1, 0, 0, 45758, -204586],
    [0, 1, -1, 0, -40923, -129620],
    [1, 0, 0, 0, -34720, 108743],
    [0, 1, 1, 0, -30383, 104755],
    [2, 0, 0, -2, 15327, 10321],
    [0, 0, 1, 2, -12528, 0],
    [0, 0, 1, -2, 10980, 79661],
    [4, 0, -1, 0, 10675, -34782],
    [0, 0, 3, 0, 10034, -23210],
    [4, 0, -2, 0, 8548, -21636],
    [2, 1, -1, 0, -7888, 24208],
    [2, 1, 0, 0, -6766, 30824],
    [1, 0, -1, 0, -5163, -8379],
    [1, 1, 0, 0, 4987, -16675],
    [2, -1, 1, 0, 4036, -12831],
    [2, 0, 2, 0, 3994, -10445],
    [4, 0, 0, 0, 3861, -11650],
    [2, 0, -3, 0, 3665, 14403],
    [0, 1, -2, 0, -2689, -7003],
    [2, 0, -1, 2, -2602, 0],
    [2, -1, -2, 0, 2390, 10056],
    [1, 0, 1, 0, -2348, 6322],
    [2, -2, 0, 0, 2236, -9884],
    [0, 1, 2, 0, -2120, 5751],
    [0, 2, 0, 0, -2069, 0],
    [2, -2, -1, 0, 2048, -4950],
    [2, 0, 1, -2, -1773, 4130],
    [2, 0, 0, 2, -1595, 0],
    [4, -1, -1, 0, 1215, -3958],
    [0, 0, 2, 2, -1110, 0],
    [3, 0, -1, 0, -892, 3258],
    [2, 1, 1, 0, -810, 2616],
    [4, -1, -2, 0, 759, -1897],
    [0, 2, -1, 0, -713, -2117],
    [2, 2, -1, 0, -700, 2354],
    [2, 1, -2, 0, 691, 0],
    [2, -1, 0, -2, 596, 0],
    [4, 0, 1, 0, 549, -1423],
    [0, 0, 4, 0, 537, -1117],
    [4, -1, 0, 0, 520, -1571],
    [1, 0, -2, 0, -487, -1739],
    [2, 1, 0, -2, -399, 0],
    [0, 0, 2, -2, -381, -4421],
    [1, 1, 1, 0, 351, 0],
    [3, 0, -2, 0, -340, 0],
    [4, 0, -3, 0, 330, 0],
    [2, -1, 2, 0, 327, 0],
    [0, 2, 1, 0, -323, 1165],
    [1, 1, -1, 0, 299, 0],
    [2, 0, 3, 0, 294, 0],
    [2, 0, -1, -2, 0, 8752],
];

/** Terms of the latitude: multiples of D, M, M′ and F, the sine in 1e-6°. */
const LATITUDE: readonly (readonly [number, number, number, number, number])[] = [
    [0, 0, 0, 1, 5128122],
    [0, 0, 1, 1, 280602],
    [0, 0, 1, -1, 277693],
    [2, 0, 0, -1, 173237],
    [2, 0, -1, 1, 55413],
    [2, 0, -1, -1, 46271],
    [2, 0, 0, 1, 32573],
    [0, 0, 2, 1, 17198],
    [2, 0, 1, -1, 9266],
    [0, 0, 2, -1, 8822],
    [2, -1, 0, -1, 8216],
    [2, 0, -2, -1, 4324],
    [2, 0, 1, 1, 4200],
    [2, 1, 0, -1, -3359],
    [2, -1, -1, 1, 2463],
    [2, -1, 0, 1, 2211],
    [2, -1, -1, -1, 2065],
    [0, 1, -1, -1, -1870],
    [4, 0, -1, -1, 1828],
    [0, 1, 0, 1, -1794],
    [0, 0, 0, 3, -1749],
    [0, 1, -1, 1, -1565],
    [1, 0, 0, 1, -1491],
    [0, 1, 1, 1, -1475],
    [0, 1, 1, -1, -1410],
    [0, 1, 0, -1, -1344],
    [1, 0, 0, -1, -1335],
    [0, 0, 3, 1, 1107],
    [4, 0, 0, -1, 1021],
    [4, 0, -1, 1, 833],
    [0, 0, 1, -3, 777],
    [4, 0, -2, 1, 671],
    [2, 0, 0, -3, 607],
    [2, 0, 2, -1, 596],
    [2, -1, 1, -1, 491],
    [2, 0, -2, 1, -451],
    [0, 0, 3, -1, 439],
    [2, 0, 2, 1, 422],
    [2, 0, -3, -1, 421],
    [2, 1, -1, 1, -366],
    [2, 1, 0, 1, -351],
    [4, 0, 0, 1, 331],
    [2, -1, 1, 1, 315],
    [2, -2, 0, -1, 302],
    [0, 0, 1, 3, -283],
    [2, 1, 1, -1, -229],
    [1, 1, 0, -1, 223],
    [1, 1, 0, 1, 223],
    [0, 1, -2, -1, -220],
    [2, 1, -1, -1, -220],
    [1, 0, 1, 1, -185],
    [2, -1, -2, -1, 181],
    [0, 1, 2, 1, -177],
    [4, 0, -2, -1, 176],
    [4, -1, -1, -1, 166],
    [1, 0, 1, -1, -164],
    [4, 0, 1, -1, 132],
    [1, 0, -1, -1, -119],
    [4, -1, 0, -1, 115],
    [2, -2, 0, 1, 107],
];

/** The moon as seen from the centre of the earth. */
export interface MoonOnTheEcliptic {
    /** Its apparent longitude on the ecliptic of the date, in degrees, 0 to less than 360. */
    readonly longitude: number;
    /** Its latitude, in degrees. */
    readonly latitude: number;
    /** How far its centre is from the centre of the earth, in km. */
    readonly distance: number;
}

/** The parts of the theory a moment shares: the moon, and the nutation and tilt of the earth's axis. */
interface Moment {
    readonly moon: MoonOnTheEcliptic;
    /** In Terrestrial Time. */
    readonly centuries: number;
    /** The nutation in longitude, in degrees. */
    readonly nutation: number;
    /** The true tilt of the earth's axis against the ecliptic, in degrees. */
    readonly tilt: number;
}

/** The moon, and what turning it into a place in the sky needs, at a time. */
function momentOf(at: number): Moment {
    const t = centuriesOf(at + TERRESTRIAL_AHEAD);
    const t2 = t * t;
    const t3 = t2 * t;
    const t4 = t3 * t;
    const mean = 218.3164477 + 481267.88123421 * t - 0.0015786 * t2 + t3 / 538841 - t4 / 65194000;
    const d = 297.8501921 + 445267.1114034 * t - 0.0018819 * t2 + t3 / 545868 - t4 / 113065000;
    const m = 357.5291092 + 35999.0502909 * t - 0.0001536 * t2 + t3 / 24490000;
    const mm = 134.9633964 + 477198.8675055 * t + 0.0087414 * t2 + t3 / 69699 - t4 / 14712000;
    const f = 93.272095 + 483202.0175233 * t - 0.0036539 * t2 - t3 / 3526000 + t4 / 863310000;
    const a1 = 119.75 + 131.849 * t;
    const a2 = 53.09 + 479264.29 * t;
    const a3 = 313.45 + 481266.484 * t;
    // The eccentricity of the earth's orbit shrinks: terms with the sun's anomaly lose by it.
    const e = 1 - 0.002516 * t - 0.0000074 * t2;
    const eccentric = (multiple: number): number => (multiple === 0 ? 1 : Math.abs(multiple) === 1 ? e : e * e);

    let longitude = 3958 * sin(a1) + 1962 * sin(mean - f) + 318 * sin(a2);
    let distance = 0;
    for (const [dk, mk, mmk, fk, sine, cosine] of LONGITUDE_AND_DISTANCE) {
        const argument = dk * d + mk * m + mmk * mm + fk * f;
        longitude += sine * eccentric(mk) * sin(argument);
        distance += cosine * eccentric(mk) * cos(argument);
    }
    let latitude =
        -2235 * sin(mean) +
        382 * sin(a3) +
        175 * sin(a1 - f) +
        175 * sin(a1 + f) +
        127 * sin(mean - mm) -
        115 * sin(mean + mm);
    for (const [dk, mk, mmk, fk, sine] of LATITUDE) {
        latitude += sine * eccentric(mk) * sin(dk * d + mk * m + mmk * mm + fk * f);
    }

    // Nutation and tilt (Meeus chapter 22, to a tenth of an arc second).
    const node = 125.04452 - 1934.136261 * t;
    const sunMean = 280.4665 + 36000.7698 * t;
    const nutation = (-17.2 * sin(node) - 1.32 * sin(2 * sunMean) - 0.23 * sin(2 * mean) + 0.21 * sin(2 * node)) / 3600;
    const tiltNutation =
        (9.2 * cos(node) + 0.57 * cos(2 * sunMean) + 0.1 * cos(2 * mean) - 0.09 * cos(2 * node)) / 3600;
    const tilt = 23.43929111 - (46.815 * t + 0.00059 * t2 - 0.001813 * t3) / 3600 + tiltNutation;

    const apparent = mean + longitude / 1e6 + nutation;
    return {
        moon: {
            longitude: ((apparent % 360) + 360) % 360,
            latitude: latitude / 1e6,
            distance: 385000.56 + distance / 1000,
        },
        centuries: t,
        nutation,
        tilt,
    };
}

/**
 * Where the moon stands on the ecliptic, seen from the centre of the earth.
 *
 * @param at - The time in ms.
 * @returns Its longitude, latitude and distance.
 */
export const moonEclipticOf = (at: number): MoonOnTheEcliptic => momentOf(at).moon;

/** The moon over a place. */
export interface MoonOverAPlace {
    /** How high its centre stands, in degrees, below the horizon negative; without the lift of the air. */
    readonly height: number;
    /** Its compass direction, in degrees clockwise from north, 0 to less than 360. */
    readonly azimuth: number;
    /** How far its centre is from the place, in km. */
    readonly distance: number;
}

/**
 * Where the moon stands over a place, with its parallax: lower than seen from the centre of the earth.
 *
 * @param at - The time in ms.
 * @param place - The place, at sea level.
 * @returns Its height, direction and distance.
 */
export function moonPosition(at: number, place: GeoPoint): MoonOverAPlace {
    const { moon, nutation, tilt } = momentOf(at);
    const { longitude, latitude, distance } = moon;
    const ascension =
        Math.atan2(sin(longitude) * cos(tilt) - Math.tan(latitude * DEGREE) * sin(tilt), cos(longitude)) / DEGREE;
    const declination = Math.asin(sin(latitude) * cos(tilt) + cos(latitude) * sin(tilt) * sin(longitude)) / DEGREE;
    const hourAngle = siderealTimeOf(centuriesOf(at)) + nutation * cos(tilt) + place.longitude - ascension;

    // From the centre of the earth to the place and to the moon, in earth radii: x towards the meridian, z north.
    const flattened = Math.atan(0.99664719 * Math.tan(place.latitude * DEGREE));
    const r = distance / EARTH_RADIUS;
    const x = r * cos(declination) * cos(hourAngle) - Math.cos(flattened);
    const y = r * cos(declination) * sin(hourAngle);
    const z = r * sin(declination) - 0.99664719 * Math.sin(flattened);
    const seenHourAngle = Math.atan2(y, x) / DEGREE;
    const seenDeclination = Math.atan2(z, Math.hypot(x, y)) / DEGREE;

    const height =
        Math.asin(
            sin(place.latitude) * sin(seenDeclination) +
                cos(place.latitude) * cos(seenDeclination) * cos(seenHourAngle),
        ) / DEGREE;
    return {
        height,
        azimuth: azimuthOf(seenHourAngle, seenDeclination, place.latitude),
        distance: Math.hypot(x, y, z) * EARTH_RADIUS,
    };
}

/** The light of the moon. */
export interface MoonLight {
    /** How far it is ahead of the sun on the ecliptic: from 0, the new moon, over 0.5, the full moon, always less than 1. */
    readonly phase: number;
    /** How much of the face it shows is lit, 0 to 1. */
    readonly lit: number;
    /** Its age in days, 0 to less than {@link SYNODIC_MONTH}: its phase in mean days. */
    readonly age: number;
}

/**
 * The light of the moon. It needs no place: a few seconds of arc of parallax change the lit share by far less than a
 * percent.
 *
 * @param at - The time in ms.
 * @returns Its phase, lit share and age.
 */
export function moonLightOf(at: number): MoonLight {
    const { moon, centuries } = momentOf(at);
    const sun = sunLongitude(centuries);
    const ahead = (moon.longitude - sun) / 360;
    const phase = ahead - Math.floor(ahead);
    // Meeus chapter 48: the angle sun–moon–earth from the elongation and both distances.
    const anomaly = 357.52911 + 35999.05029 * centuries;
    const sunDistance = (1.00014 - 0.01671 * cos(anomaly) - 0.00014 * cos(2 * anomaly)) * ASTRONOMICAL_UNIT;
    const elongation = Math.acos(cos(moon.latitude) * cos(moon.longitude - sun));
    const angle = Math.atan2(sunDistance * Math.sin(elongation), moon.distance - sunDistance * Math.cos(elongation));
    return { phase, lit: (1 + Math.cos(angle)) / 2, age: phase * SYNODIC_MONTH };
}
