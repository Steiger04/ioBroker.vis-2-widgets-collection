/**
 * The Mondbild on the page: drawn once per device size, hemisphere and phase step, and the drawn crescent until it
 * stands (ADR-0145 Nr. 6).
 *
 * @module widgets/families/datetime/shared/MoonPicture
 */
import { useTheme } from '@mui/material';
import { useEffect, useReducer, type ReactElement, type ReactNode } from 'react';

import useCardSurface from '@/core/widget/useCardSurface';
import { blackOrWhite } from '@/widgets/families/shared/colorStepping';
import { encodePicture, loadMoonMaps } from './moonCanvas';
import {
    mapLevelFor,
    MoonPictureCache,
    moonPixels,
    nightIsSoft,
    PHASE_STEPS,
    phaseStepOf,
    pictureKey,
    type MoonMaps,
    type MoonPictureWant,
} from './moonPictureCore';

/** The pictures drawn so far, as data URIs; an empty one could not be drawn. */
const PICTURES = new MoonPictureCache<string>(200);

/** The pictures being drawn. */
const pending = new Map<string, Promise<void>>();

/** The maps a picture of a size comes from; a large one from the small maps where the 1K maps do not come. */
function mapsFor(size: number): Promise<MoonMaps> {
    const level = mapLevelFor(size);
    return level === 'large' ? loadMoonMaps(level).catch(() => loadMoonMaps('small')) : loadMoonMaps(level);
}

/** Draws a picture into the cache, once however often it is asked for. */
function paint(want: MoonPictureWant): Promise<void> {
    const key = pictureKey(want);
    let painting = pending.get(key);
    if (!painting) {
        painting = mapsFor(want.size)
            .then(maps => PICTURES.set(key, encodePicture(moonPixels(want, maps), want.size)))
            .catch(() => PICTURES.set(key, ''))
            .finally(() => pending.delete(key));
        pending.set(key, painting);
    }
    return painting;
}

/** The device px of a length in CSS px; beyond twice the CSS px a picture would only cost. */
function devicePx(css: number): number {
    const ratio = Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1));
    return Math.max(8, Math.round(css * ratio));
}

/**
 * The Mondbild, once it stands.
 *
 * @param want - The picture, its size in device px; none: no picture.
 * @returns Its data URI; nothing while it is drawn or where it cannot be.
 */
export function useMoonPicture(want: MoonPictureWant | undefined): string | undefined {
    const [, redraw] = useReducer((count: number) => count + 1, 0);
    const { size = 0, south = false, earthshine = false, softNight = false } = want ?? {};
    const step = want ? phaseStepOf(want.phase) : -1;
    const picture = want ? PICTURES.get(pictureKey(want)) : undefined;
    const drawn = picture !== undefined;

    useEffect(() => {
        if (step < 0 || drawn) {
            return undefined;
        }
        let gone = false;
        void paint({ size, phase: step / PHASE_STEPS, south, earthshine, softNight }).then(() => !gone && redraw());
        return () => {
            gone = true;
        };
    }, [size, step, south, earthshine, softNight, drawn]);

    return picture || undefined;
}

/** Props of {@link MoonPicture}. */
export interface MoonPictureProps {
    /** The phase of the moon, from 0, the new moon, over 0.5, the full moon, to the next new moon. */
    readonly phase: number;
    /** The width of the disc, in CSS px. */
    readonly diameter: number;
    /** Whether it is seen from the southern hemisphere. */
    readonly south: boolean;
    /** Whether the side without sunlight shows earthshine, else it is black; by default it does. */
    readonly earthshine?: boolean;
    /**
     * What it stands on: the card, where on a light one its side without light only shades it, or the sky, which
     * its night side covers whatever the card; by default the card.
     */
    readonly ground?: 'card' | 'sky';
    /** What stands until the picture does: the drawn crescent. */
    readonly fallback: ReactNode;
}

/**
 * The Mondbild in an SVG whose disc is the circle of radius 1 round the origin.
 *
 * @param props - See {@link MoonPictureProps}.
 * @param props.phase - The phase.
 * @param props.diameter - The width of the disc.
 * @param props.south - Whether from the south.
 * @param props.earthshine - Whether with earthshine.
 * @param props.ground - What it stands on.
 * @param props.fallback - The drawn crescent.
 * @returns The picture, or the fallback while it is drawn or where it cannot be.
 */
export default function MoonPicture({
    phase,
    diameter,
    south,
    earthshine = true,
    ground = 'card',
    fallback,
}: MoonPictureProps): ReactElement {
    const mode = useTheme().palette.mode === 'dark' ? 'dark' : 'light';
    const surface = useCardSurface();
    // White stands out most against a dark text: the surface is light.
    const softNight = nightIsSoft(ground, mode, surface && blackOrWhite(surface.text) === '#fff');
    const picture = useMoonPicture({ size: devicePx(diameter), phase, south, earthshine, softNight });
    return picture ? (
        <image
            data-datetime-moon-picture=""
            href={picture}
            x="-1"
            y="-1"
            width="2"
            height="2"
        />
    ) : (
        <>{fallback}</>
    );
}
