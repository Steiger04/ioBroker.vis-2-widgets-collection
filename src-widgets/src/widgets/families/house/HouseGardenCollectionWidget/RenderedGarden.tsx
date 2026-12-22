/**
 * The gerechnetes Bild of the garden over the drawn one, where there is one (ADR-0148), and what moves over it: the water
 * of the beds, the mowers that mow and the way home of one that returns.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/RenderedGarden
 * @remarks
 * What lies over it stands where the picture has it, so it stays right while the next picture is made: turning to the
 * other beds turns their water with them. Only whether water runs is always that of now. A lamp that changes is seen at
 * once, over the picture that does not know it yet.
 */
import { useMemo, type ReactElement, type ReactNode } from 'react';

import {
    BALCONY_STRING,
    GARDEN_SMOKE,
    GARDEN_VIEW,
    NARROW,
    NARROW_GARDEN_VIEW,
    PATH_FEET,
} from '@/widgets/families/house/shared/drawing/gardenPlan';
import { usePaint } from '@/widgets/families/house/shared/drawing/paints';
import { bedSpray, GARDEN_EYE, mowerWay } from '@/widgets/families/house/shared/rendering/gardenInSpace';
import type { BedsScene } from '@/widgets/families/house/shared/rendering/gardenScene';
import { DrivingMower, Water } from '@/widgets/families/house/shared/rendering/MovingGarden';
import RenderedPicture, { type PictureBelow } from '@/widgets/families/house/shared/rendering/RenderedPicture';
import type { WaterStatus } from '@/widgets/families/house/shared/waterStatus';

import { WayHome } from './GardenMowers';

/** What a lamp lights that has just been turned: middles and radii. */
const LIT: Readonly<Record<string, readonly (readonly [cx: number, cy: number, rx: number, ry: number])[]>> = {
    terrace: [[GARDEN_SMOKE.terrace.x, GARDEN_SMOKE.terrace.y, 150, 110]],
    garden: PATH_FEET.map(([x, y]) => [x, y - 14, 74, 44] as const),
    balcony: [[20, BALCONY_STRING.y + 70, 430, 120]],
};

/** A scene as text, without its lamps: these are seen ahead. */
const withoutLamps = ({ places, ...scene }: BedsScene): string =>
    JSON.stringify([scene, places.map(({ light, ...place }) => [place, !light])]);

/** The lamps of a scene that are on. */
const litIn = ({ places }: BedsScene): readonly string[] =>
    places.filter(({ light }) => light === 'on').map(({ id }) => id);

/** What moves or is drawn on the page over a picture, and where it stands now. */
interface OverProps extends PictureBelow<BedsScene>, Pick<RenderedGardenProps, 'water' | 'began'> {}

/** What lies over a picture. */
function Over({ scene: { outside, beds, mowers }, cutout, apart, water, began }: OverProps): ReactElement {
    const { x, y, width, height } = cutout;
    return (
        <>
            {mowers.some(({ look }) => look === 'returning') ? (
                <svg
                    viewBox={`${x} ${y} ${width} ${height}`}
                    preserveAspectRatio="none"
                    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
                >
                    {mowers
                        .filter(({ look }) => look === 'returning')
                        .map(({ id, at, station }) => (
                            <WayHome
                                key={id}
                                from={at}
                                to={station}
                            />
                        ))}
                </svg>
            ) : null}
            {apart
                ? mowers
                      .filter(({ look }) => look === 'mowing')
                      .map(({ id, at, reach = 0 }) => (
                          <DrivingMower
                              key={id}
                              way={mowerWay(at, reach)}
                              cutout={cutout}
                              image={apart}
                              began={began.mowers.get(id) ?? 0}
                          />
                      ))
                : null}
            {beds.map(({ id, x: from }) => {
                const kind = water.get(id);
                return kind ? (
                    <Water
                        key={`${id} ${kind}`}
                        eye={GARDEN_EYE}
                        spray={bedSpray(from)}
                        cutout={cutout}
                        phase={outside.phase}
                        kind={kind}
                        began={began.water.get(id) ?? 0}
                    />
                ) : null;
            })}
        </>
    );
}

/** Props of {@link RenderedGarden}. */
export interface RenderedGardenProps {
    /** What is to be seen; none where only the drawn picture shows it. */
    readonly scene: BedsScene | undefined;
    /** Where the water of the beds stands now, by their ids. */
    readonly water: ReadonlyMap<string, WaterStatus['kind']>;
    /** When the mowers began to mow and the water to run. */
    readonly began: { readonly mowers: ReadonlyMap<string, number>; readonly water: ReadonlyMap<string, number> };
    /** Told what the picture that is seen shows; nothing while that is the drawn one. */
    readonly onShown: (shown: BedsScene | undefined) => void;
}

/**
 * The picture.
 *
 * @param props - Component props, see {@link RenderedGardenProps}.
 * @param props.scene - What is to be seen.
 * @param props.water - Where the water stands.
 * @param props.began - When what moves began to.
 * @param props.onShown - Told what is seen.
 * @returns The picture; empty where there is none.
 */
export default function RenderedGarden({ scene: seen, water, began, onShown }: RenderedGardenProps): ReactElement {
    // It is made anew with everything that changes in the house; here it is another one only where it shows something else.
    const text = seen && JSON.stringify(seen);
    const scene = useMemo(() => (text ? (JSON.parse(text) as BedsScene) : undefined), [text]);
    const small = useMemo(() => ({ scene, view: NARROW_GARDEN_VIEW, upTo: NARROW }), [scene]);
    const paint = usePaint();
    const ahead = (shown: BedsScene): ReactNode => {
        const [before, now] = [litIn(shown), scene ? litIn(scene) : []];
        return scene?.places
            .filter(({ id }) => before.includes(id) !== now.includes(id))
            .flatMap(({ id }) =>
                (LIT[id] ?? []).map(([cx, cy, rx, ry]) => {
                    const lit = now.includes(id);
                    return (
                        <ellipse
                            key={`${id} ${cx}`}
                            data-house-ahead={lit ? 'on' : 'off'}
                            data-house-at={id}
                            {...{ cx, cy, rx, ry }}
                            fill={paint(lit ? 'glow' : 'dusk')}
                        />
                    );
                }),
            );
    };
    return (
        <RenderedPicture
            scene={scene}
            view={GARDEN_VIEW}
            small={small}
            over={below => (
                <Over
                    {...below}
                    water={water}
                    began={began}
                />
            )}
            ahead={ahead}
            isTrueWithAhead={shown => !!scene && withoutLamps(shown) === withoutLamps(scene)}
            onShown={onShown}
        />
    );
}
