/**
 * The gerechnetes Bild of the house over the drawn one, where there is one (`renderable`).
 *
 * @module widgets/families/house/shared/rendering/RenderedHouse
 * @remarks
 * A lamp that changes is seen at once: its window is lit or dimmed over the picture until the next one is there. That one
 * is asked for once the reports pause, so „Alles aus“ makes one picture and not one for each lamp.
 */
import { useCallback, useEffect, useMemo, useState, type ReactElement } from 'react';

import type { HouseDescription, PlaceDescription } from '../drawing/pictureDescription';
import type { PictureLayout } from '../drawing/pictureLayout';
import { houseSceneOf, type HouseScene } from './renderable';
import RenderedPicture from './RenderedPicture';

/** How a window looks whose lamp has just been turned, over the picture that does not know it yet. */
const AHEAD = { on: { fill: '#ffc873', opacity: 0.62 }, off: { fill: '#2c4258', opacity: 0.62 } } as const;

const isLit = ({ light }: PlaceDescription): boolean => light === 'on';

/** How long nothing else may change before the next picture is asked for (ms). */
const PAUSE = 120;

/**
 * What is to be seen once it has stopped changing. The first scene is there at once, and so is that there is none: the
 * picture must not show then what is no longer so.
 */
function usePaused(text: string | undefined): string | undefined {
    const [paused, setPaused] = useState(text);
    if (paused !== text && (!paused || !text)) {
        setPaused(text);
    }
    useEffect(() => {
        const timer = setTimeout(() => setPaused(text), PAUSE);
        return () => clearTimeout(timer);
    }, [text]);
    return text && paused;
}

const sceneFrom = (text: string | undefined): HouseScene | undefined =>
    text ? (JSON.parse(text) as HouseScene) : undefined;

/** Props of {@link RenderedHouse}. */
export interface RenderedHouseProps {
    /** What is to be seen; none where only the drawn picture shows it. */
    readonly description: HouseDescription | undefined;
    /** Where the rendered picture shows its places. */
    readonly layout: PictureLayout;
    /** Told what the picture that is seen shows; nothing while that is the drawn one. */
    readonly onShown: (shown: HouseScene | undefined) => void;
}

/**
 * The picture.
 *
 * @param props - Component props, see {@link RenderedHouseProps}.
 * @param props.description - What is to be seen.
 * @param props.layout - Where the picture shows its places.
 * @param props.onShown - Told what is seen.
 * @returns The picture; empty where there is none.
 */
export default function RenderedHouse({ description, layout, onShown }: RenderedHouseProps): ReactElement {
    // The description is made anew with everything that changes in the house; the scene only where it is another one.
    const text = JSON.stringify(description && houseSceneOf(description));
    const scene = useMemo(() => sceneFrom(text), [text]);
    const paused = usePaused(text);
    const wanted = useMemo(() => sceneFrom(paused), [paused]);
    const ahead = useCallback(
        (shown: HouseScene) => {
            const lit = new Set(shown.places.filter(isLit).map(({ id }) => id));
            return scene?.places
                .filter(place => isLit(place) !== lit.has(place.id))
                .map(place => {
                    const { at, gate = at } = layout.places.get(place.id) ?? {};
                    return gate ? (
                        <rect
                            key={place.id}
                            data-house-ahead={isLit(place) ? 'on' : 'off'}
                            x={gate.x}
                            y={gate.y}
                            width={gate.width}
                            height={gate.height}
                            {...AHEAD[isLit(place) ? 'on' : 'off']}
                        />
                    ) : null;
                });
        },
        [scene, layout],
    );
    return (
        <RenderedPicture
            scene={wanted}
            view={layout.view}
            ahead={ahead}
            onShown={onShown}
        />
    );
}
