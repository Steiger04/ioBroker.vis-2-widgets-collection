/**
 * The gerechnetes Bild of the house over the drawn one, where there is one (`renderable`).
 *
 * @module widgets/families/house/shared/rendering/RenderedHouse
 * @remarks
 * A lamp that changes is seen at once: its window is lit or dimmed over the picture until the next one is there.
 */
import { useCallback, useMemo, type ReactElement } from 'react';

import type { HouseDescription, PlaceDescription } from '../drawing/pictureDescription';
import type { PictureLayout } from '../drawing/pictureLayout';
import { houseSceneOf, type HouseScene } from './renderable';
import RenderedPicture from './RenderedPicture';

/** How a window looks whose lamp has just been turned, over the picture that does not know it yet. */
const AHEAD = { on: { fill: '#ffc873', opacity: 0.62 }, off: { fill: '#2c4258', opacity: 0.62 } } as const;

const isLit = ({ light }: PlaceDescription): boolean => light === 'on';

/** A scene as text, without its lamps: these are seen ahead. */
const withoutLamps = (scene: HouseScene): string =>
    JSON.stringify(scene, (key, value: unknown) => (key === 'light' ? undefined : value));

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
    const scene = useMemo(() => (text ? (JSON.parse(text) as HouseScene) : undefined), [text]);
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
    const isTrueWithAhead = (shown: HouseScene): boolean => !!scene && withoutLamps(shown) === withoutLamps(scene);
    return (
        <RenderedPicture
            scene={scene}
            view={layout.view}
            ahead={ahead}
            isTrueWithAhead={isTrueWithAhead}
            onShown={onShown}
        />
    );
}
