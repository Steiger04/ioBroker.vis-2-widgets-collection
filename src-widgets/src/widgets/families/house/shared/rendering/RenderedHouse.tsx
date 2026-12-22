/**
 * The gerechnetes Bild of the house over the drawn one, where there is one (`renderable`).
 *
 * @module widgets/families/house/shared/rendering/RenderedHouse
 * @remarks
 * A lamp that changes is seen at once: its window is lit or dimmed over the picture until the next one is there, and a
 * place outside glows or darkens. Where the box is too small for what lies beside the house the picture is that of the
 * house alone, as in the drawing (`houseAlone`).
 */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';

import { usePaint } from '../drawing/paints';
import type { HouseDescription, PlaceDescription } from '../drawing/pictureDescription';
import type { PictureLayout } from '../drawing/pictureLayout';
import { HOUSE_EYE } from './houseInSpace';
import MovingGarden from './MovingGarden';
import { houseSceneOf, type HouseScene } from './renderable';
import RenderedPicture from './RenderedPicture';

/** How a window looks whose lamp has just been turned, over the picture that does not know it yet. */
const AHEAD = { on: { fill: '#ffc873', opacity: 0.62 }, off: { fill: '#2c4258', opacity: 0.62 } } as const;

const isLit = ({ light }: PlaceDescription): boolean => light === 'on';

/** A scene as text, without its lamps: these are seen ahead. */
const withoutLamps = (scene: HouseScene): string =>
    JSON.stringify(scene, (key, value: unknown) => (key === 'light' ? undefined : value));

/** The scene without what lies beside the house. */
const aloneIn = ({ places, ...scene }: HouseScene, layout: PictureLayout): HouseScene => ({
    ...scene,
    places: places.filter(({ id }) => !layout.places.get(id)?.alone),
});

/** Since when something is so, by the clock of the page; now, while it is not. */
function useBegan(isSo: boolean): number {
    const [began, setBegan] = useState(() => ({ isSo, at: Date.now() }));
    if (began.isSo !== isSo) {
        setBegan(() => ({ isSo, at: Date.now() }));
    }
    return began.at;
}

/** Props of {@link RenderedHouse}. */
export interface RenderedHouseProps {
    /** What is to be seen; none where only the drawn picture shows it. */
    readonly description: HouseDescription | undefined;
    /** Where the rendered picture shows its places. */
    readonly layout: PictureLayout;
    /** What hangs in the sky over the picture, where the page has its place (`HouseScene.small`). */
    readonly sky?: ReactNode;
    /** Told what the picture that is seen shows; nothing while that is the drawn one. */
    readonly onShown: (shown: HouseScene | undefined) => void;
}

/**
 * The picture.
 *
 * @param props - Component props, see {@link RenderedHouseProps}.
 * @param props.description - What is to be seen.
 * @param props.layout - Where the picture shows its places.
 * @param props.sky - What hangs in the sky over it.
 * @param props.onShown - Told what is seen.
 * @returns The picture; empty where there is none.
 */
export default function RenderedHouse({ description, layout, sky, onShown }: RenderedHouseProps): ReactElement {
    // The description is made anew with everything that changes in the house; the scene only where it is another one.
    const text = JSON.stringify(description && houseSceneOf(description));
    const scene = useMemo(() => (text ? (JSON.parse(text) as HouseScene) : undefined), [text]);
    const { view, house } = layout;
    const small = useMemo(
        () => house && { scene: scene && aloneIn(scene, layout), view: house },
        [scene, layout, house],
    );
    const paint = usePaint();
    const ahead = (shown: HouseScene): ReactNode => {
        const lit = new Map(shown.places.map(place => [place.id, isLit(place)]));
        return scene?.places
            .filter(place => lit.has(place.id) && isLit(place) !== lit.get(place.id))
            .map(place => {
                const { at, gate = at, outdoors } = layout.places.get(place.id) ?? {};
                const now = isLit(place) ? 'on' : 'off';
                if (!gate) {
                    return null;
                }
                return outdoors ? (
                    <ellipse
                        key={place.id}
                        data-house-ahead={now}
                        cx={gate.x + gate.width / 2}
                        cy={gate.y + gate.height / 2}
                        rx={gate.width * 0.72}
                        ry={gate.height * 0.8}
                        fill={paint(now === 'on' ? 'glow' : 'dusk')}
                    />
                ) : (
                    <rect
                        key={place.id}
                        data-house-ahead={now}
                        x={gate.x}
                        y={gate.y}
                        width={gate.width}
                        height={gate.height}
                        {...AHEAD[now]}
                    />
                );
            });
    };
    const isTrueWithAhead = (shown: HouseScene): boolean =>
        [scene, small?.scene].some(now => !!now && withoutLamps(shown) === withoutLamps(now));

    const garden = scene?.places.find(({ id }) => id === 'garden');
    const began = { mower: useBegan(garden?.mower === 'mowing'), water: useBegan(garden?.water === 'running') };
    return (
        <RenderedPicture
            scene={scene}
            view={view}
            small={small}
            over={({ scene: shown, cutout, apart }) => {
                const shows = shown.places.find(({ id }) => id === 'garden');
                const area = layout.places.get('garden')?.at;
                return (
                    <>
                        {sky ? (
                            <svg
                                viewBox={`${cutout.x} ${cutout.y} ${cutout.width} ${cutout.height}`}
                                preserveAspectRatio="none"
                                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
                            >
                                {sky}
                            </svg>
                        ) : null}
                        {shows && area ? (
                            <MovingGarden
                                eye={HOUSE_EYE}
                                area={area}
                                shows={shows}
                                phase={shown.outside.phase}
                                mower={apart}
                                cutout={cutout}
                                began={began}
                            />
                        ) : null}
                    </>
                );
            }}
            ahead={ahead}
            isTrueWithAhead={isTrueWithAhead}
            onShown={onShown}
        />
    );
}
