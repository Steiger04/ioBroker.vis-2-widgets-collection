/**
 * The light of a scene: the sun or the moon, the sky and what the ground throws back, by the Tagesphase and the clouds.
 *
 * @module widgets/families/house/shared/rendering/workshop/look/light
 * @remarks
 * Fixed, as the colours of the drawing are (ADR-0147). The colours of the sky are what the drawing has there. All are as
 * bright as lets a lit room, which is reckoned for itself, look the same in each.
 */
import { phaseColors, type DayPhase, type PhaseColor } from '../../../drawing/dayPhase';
import { sunTop, type Clouds } from '../../../drawing/outside';
import type { OutsideDescription } from '../../../drawing/pictureDescription';
import type { Three } from '../kit/Kit';

/** What a window shows of the light outside. */
export interface Glass {
    /** What it throws back of the sky, above and below, and the bright band across it. */
    readonly above: string;
    readonly below: string;
    readonly band: string;
    /** What falls into a room without a lamp, and how much of it. */
    readonly indoors: string;
    readonly dim: number;
}

/** The colours the sky is painted in. */
type SkyColor = Extract<PhaseColor, 'skyTop' | 'skyMiddle' | 'skyLow' | 'cloud' | 'cloudFar'>;

/** How a scene is lit. */
export interface Light {
    /** The sun, by night the moon. */
    readonly sun: {
        readonly color: string;
        readonly power: number;
        /** Where it shines from. */
        readonly from: Three;
        /** How wide it is: how soft the edges of its shadows are. */
        readonly wide: number;
    };
    /** The dome of the sky, whose light comes from everywhere above. */
    readonly dome: { readonly zenith: string; readonly horizon: string; readonly power: number };
    /** What reaches every corner: from above, and from the ground. */
    readonly bounce: { readonly above: string; readonly below: string; readonly power: number };
    /** The sky as it is seen. */
    readonly sky: {
        readonly colors: Readonly<Record<SkyColor, string>>;
        /** Where the sun is seen, in shares of the picture from the top; none where it is not. */
        readonly sunFromTop?: number;
        /** Whether the stars are there. */
        readonly isNight: boolean;
        /** Whether the moon is; not where something else hangs in its place. */
        readonly hasMoon: boolean;
        readonly clouds: Clouds;
    };
    /** The haze far away: its colour, where it begins behind the front wall and where it closes. */
    readonly haze: { readonly color: string; readonly from: number; readonly to: number };
    /** How bright the lamps are outside their windows. */
    readonly lamps: number;
    readonly exposure: number;
    /** How much what shines glows beyond its edge. */
    readonly glow: number;
}

type Phase = Omit<Light, 'sky'> & { readonly glass: Glass };

const PHASES: Readonly<Record<DayPhase, Phase>> = {
    day: {
        sun: { color: '#fff2de', power: 3.9, from: [-0.62, 0.72, 0.82], wide: 0.035 },
        dome: { zenith: '#9cc4f0', horizon: '#e6f0fb', power: 2.7 },
        bounce: { above: '#e8effa', below: '#d6cfa6', power: 0.95 },
        haze: { color: '#cfe4ef', from: 60, to: 6400 },
        glass: { above: '#a9cde8', below: '#5f8aac', band: '#f0fbff', indoors: '#8fb2d6', dim: 1 },
        lamps: 0,
        exposure: 0.98,
        glow: 0.05,
    },
    // The last of the sun from the side; what it does not reach is cool, so the wall stays plaster and does not turn brown.
    evening: {
        sun: { color: '#ffb478', power: 3.7, from: [-0.98, 0.36, 0.66], wide: 0.05 },
        dome: { zenith: '#8ea6e2', horizon: '#f0cdc2', power: 1.9 },
        bounce: { above: '#b4bbe4', below: '#a3917f', power: 0.85 },
        haze: { color: '#d9a9a8', from: 60, to: 5200 },
        glass: { above: '#d79aa2', below: '#4a5f8c', band: '#ffd9c4', indoors: '#6f7fb0', dim: 0.6 },
        lamps: 8,
        exposure: 1,
        glow: 0.12,
    },
    night: {
        sun: { color: '#a9c8ff', power: 1.7, from: [-0.66, 0.72, 0.78], wide: 0.06 },
        dome: { zenith: '#4672c4', horizon: '#6f9ae0', power: 1.35 },
        bounce: { above: '#5f8bd4', below: '#3a5c92', power: 0.75 },
        haze: { color: '#2d5a8c', from: 60, to: 5200 },
        glass: { above: '#33588c', below: '#122a4e', band: '#5f86b8', indoors: '#3f66a4', dim: 0.32 },
        lamps: 8.5,
        exposure: 1,
        glow: 0.3,
    },
};

/** What closed clouds make of a phase: no sun, no shadows, everything a little greyer. */
const OVERCAST: Readonly<Record<DayPhase, Pick<Phase, 'dome' | 'bounce' | 'haze'> & { readonly sun: number }>> = {
    day: {
        sun: 0.35,
        dome: { zenith: '#d3dbe4', horizon: '#dde2e8', power: 3.4 },
        bounce: { above: '#dfe5ec', below: '#b9b9ac', power: 1 },
        haze: { color: '#c3ccd4', from: 60, to: 4200 },
    },
    evening: {
        sun: 0.12,
        dome: { zenith: '#a4b2e0', horizon: '#cfc6d2', power: 2.9 },
        bounce: { above: '#adb4da', below: '#98949a', power: 1.15 },
        haze: { color: '#a8929e', from: 60, to: 3800 },
    },
    night: {
        sun: 0.45,
        dome: { zenith: '#6a8cc2', horizon: '#8aabd8', power: 2.35 },
        bounce: { above: '#7292c4', below: '#4a6690', power: 1.15 },
        haze: { color: '#2f4a68', from: 60, to: 3800 },
    },
};

/** How many times as much light the ground throws back under snow. */
const SNOW_BOUNCE = 1.35;

/** Between which heights the sun of the day lights the house: lower it would dazzle, higher nothing had a shadow. */
const HEIGHTS = [17, 46] as const;

/** Where the sun of the day shines from at its height in degrees: always from the left, as it is seen there. */
function fromHeight([x, , z]: Three, height: number): Three {
    const [least, most] = HEIGHTS;
    const slope = Math.tan((Math.min(most, Math.max(least, height)) * Math.PI) / 180);
    return [x, slope * Math.hypot(x, z), z];
}

/**
 * What the windows show of the light outside.
 *
 * @param outside - What it is like outside.
 * @param outside.phase - The phase of the day.
 * @returns It.
 */
export const glassOf = ({ phase }: Pick<OutsideDescription, 'phase'>): Glass => PHASES[phase].glass;

/**
 * The light outside.
 *
 * @param outside - What it is like outside.
 * @param hasMoon - Whether the moon stands in its night sky.
 * @returns The light.
 */
export function lightOf(outside: OutsideDescription, hasMoon = true): Light {
    const { phase, sun: height, clouds, snow } = outside;
    const { sun, ...light } = PHASES[phase];
    const isClosed = clouds === 'closed';
    const { skyTop, skyMiddle, skyLow, cloud, cloudFar } = phaseColors(phase, {
        christmas: false,
        snow: false,
        // Any weather that closes the sky.
        ...(isClosed ? { weather: 'rain' } : {}),
    });
    const { sun: rest, ...dull } = OVERCAST[phase];
    const { bounce, ...open } = isClosed ? { ...light, ...dull } : light;
    return {
        ...open,
        // Snow throws back most of what falls on it.
        bounce: snow ? { ...bounce, power: bounce.power * SNOW_BOUNCE } : bounce,
        sun: {
            ...sun,
            power: sun.power * (isClosed ? rest : 1),
            ...(phase === 'day' && height !== undefined ? { from: fromHeight(sun.from, height) } : {}),
        },
        sky: {
            colors: { skyTop, skyMiddle, skyLow, cloud, cloudFar },
            ...(height === undefined ? {} : { sunFromTop: sunTop(height) / 100 }),
            isNight: phase === 'night',
            hasMoon: hasMoon && phase === 'night',
            clouds,
        },
    };
}
