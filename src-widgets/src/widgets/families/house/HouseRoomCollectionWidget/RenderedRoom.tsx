/**
 * The gerechnetes Bild of a room over the drawn one, where there is one (ADR-0148), and what lies over it: smoke, a
 * question mark where nobody knows, and what moves in a garden.
 *
 * @module widgets/families/house/HouseRoomCollectionWidget/RenderedRoom
 * @remarks
 * It is one for each room (`key`): the picture of a room must not be seen under the name of another, not even for as long
 * as the next one takes. A lamp that changes is seen at once, over the picture that does not know it yet.
 */
import { Box } from '@mui/material';
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';

import { filterOf } from '@/widgets/families/house/shared/drawing/DrawingStage';
import { OutdoorSmoke } from '@/widgets/families/house/shared/drawing/outdoorParts';
import { usePaint } from '@/widgets/families/house/shared/drawing/paints';
import type { Rect } from '@/widgets/families/house/shared/drawing/places';
import QuestionMark from '@/widgets/families/house/shared/drawing/QuestionMark';
import MovingGarden from '@/widgets/families/house/shared/rendering/MovingGarden';
import { smokeIn } from '@/widgets/families/house/shared/rendering/outdoorsInSpace';
import RenderedPicture, { BLENDING } from '@/widgets/families/house/shared/rendering/RenderedPicture';
import { NEAR_PLACES, NEAR_WINDOW_ROOM } from '@/widgets/families/house/shared/rendering/roomInSpace';
import type { RoomScene } from '@/widgets/families/house/shared/rendering/roomScene';
import useBegan from '@/widgets/families/house/shared/rendering/useBegan';
import { useReducedMotion } from '@/widgets/families/shared/motion';

/** How a window looks whose lamp has just been turned, over the picture that does not know it yet. */
const AHEAD = { on: { fill: '#ffc873', opacity: 0.55 }, off: { fill: '#2c4258', opacity: 0.62 } } as const;

/** The red behind the glass, a little of what is there still to be seen: how open the window is. */
const FIRE = { fill: '#ff3322', fillOpacity: 0.8 } as const;

/** How large the sign with the question mark is, in shares of what is seen. */
const SIGN = 0.0078;

/** A scene as text, without its lamp: that is seen ahead. */
const withoutLamp = ({ light, ...scene }: RoomScene): string => JSON.stringify(scene);

const middleOf = ({ x, y, width, height }: Rect): { readonly cx: number; readonly cy: number } => ({
    cx: x + width / 2,
    cy: y + height / 2,
});

/** Where a room is seen. */
const nearOf = (scene: RoomScene | undefined): typeof NEAR_WINDOW_ROOM =>
    scene?.kind === 'roomOutdoors' ? NEAR_PLACES[scene.place] : NEAR_WINDOW_ROOM;

/** A lamp that has just been turned: behind the glass, or in the open. */
function Ahead({ scene, isLit }: { scene: RoomScene; isLit: boolean }): ReactElement {
    const paint = usePaint();
    const now = isLit ? 'on' : 'off';
    const { area } = nearOf(scene);
    return scene.kind === 'roomWindow' ? (
        <rect
            data-house-ahead={now}
            {...area}
            {...AHEAD[now]}
        />
    ) : (
        <ellipse
            data-house-ahead={now}
            {...middleOf(area)}
            rx={area.width * 0.72}
            ry={area.height * 0.8}
            fill={paint(isLit ? 'glow' : 'dusk')}
        />
    );
}

/** Smoke: behind the glass, or in the air of a place outside. */
function Smoke({ scene }: { scene: RoomScene }): ReactElement {
    const paint = usePaint();
    const { area } = nearOf(scene);
    if (scene.kind === 'roomOutdoors') {
        return <OutdoorSmoke {...smokeIn(scene.place === 'bed' ? 'garden' : 'terrace', area)} />;
    }
    return (
        <>
            <ellipse
                className="house-pulse"
                {...middleOf(area)}
                rx={area.width * 1.05}
                ry={area.height * 1.2}
                fill={paint('alarm')}
            />
            <rect
                {...area}
                {...FIRE}
            />
        </>
    );
}

/** Props of {@link RenderedRoom}. */
export interface RenderedRoomProps {
    /** What is to be seen; none where only the drawn picture shows it. */
    readonly scene: RoomScene | undefined;
    readonly smoke: boolean;
    /** Whether something of it is not readable. */
    readonly unsure: boolean;
    /** Whether what its devices say is of now. */
    readonly current: boolean;
}

/**
 * The picture.
 *
 * @param props - Component props, see {@link RenderedRoomProps}.
 * @param props.scene - What is to be seen.
 * @param props.smoke - Whether there is smoke.
 * @param props.unsure - Whether something of it is not readable.
 * @param props.current - Whether what its devices say is of now.
 * @returns The picture; empty where there is none.
 */
export default function RenderedRoom({ scene: seen, smoke, unsure, current }: RenderedRoomProps): ReactElement {
    // It is made anew with everything that changes in the house; here it is another one only where it shows something else.
    const text = seen && JSON.stringify(seen);
    const scene = useMemo(() => (text ? (JSON.parse(text) as RoomScene) : undefined), [text]);
    const [shown, setShown] = useState<RoomScene>();
    const still = useReducedMotion();
    const { eye, view, area } = nearOf(scene);
    const { cx, cy } = middleOf(view);
    const { water, mower } = scene?.kind === 'roomOutdoors' ? scene : {};
    const began = { mower: useBegan(mower === 'mowing'), water: useBegan(water === 'running') };
    const ahead = (before: RoomScene): ReactNode =>
        scene && scene.light !== before.light ? (
            <Ahead
                scene={before}
                isLit={scene.light === 'on'}
            />
        ) : null;
    return (
        <>
            <Box sx={{ position: 'absolute', inset: 0, filter: filterOf(current) }}>
                <RenderedPicture
                    scene={scene}
                    view={view}
                    over={({ scene: below, cutout, apart }) =>
                        below.kind === 'roomOutdoors' && below.place === 'bed' ? (
                            <MovingGarden
                                eye={eye}
                                area={area}
                                shows={below}
                                phase={below.outside.phase}
                                mower={apart}
                                cutout={cutout}
                                began={began}
                            />
                        ) : null
                    }
                    ahead={ahead}
                    isTrueWithAhead={before => !!scene && withoutLamp(before) === withoutLamp(scene)}
                    onShown={setShown}
                />
            </Box>
            {/* What is known of smoke holds without a connection too, so it stays red over the grey picture. */}
            <svg
                aria-hidden
                data-house-over=""
                viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
                preserveAspectRatio={`${view.keeps} meet`}
                style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    overflow: 'visible',
                    pointerEvents: 'none',
                    opacity: shown ? 1 : 0,
                    // Hidden it does not pulse either.
                    visibility: shown ? 'visible' : 'hidden',
                    transition: still ? 'none' : `opacity ${BLENDING}ms ease, visibility ${BLENDING}ms`,
                }}
            >
                {scene && smoke ? (
                    <g data-house-smoke="">
                        <Smoke scene={scene} />
                    </g>
                ) : null}
                {unsure ? (
                    <g
                        data-house-unsure=""
                        transform={`translate(${cx} ${cy}) scale(${view.width * SIGN})`}
                    >
                        <circle
                            r={9.5}
                            fill="#14243f"
                            stroke="#ffffff"
                            strokeWidth={1.2}
                        />
                        <QuestionMark />
                    </g>
                ) : null}
            </svg>
        </>
    );
}
