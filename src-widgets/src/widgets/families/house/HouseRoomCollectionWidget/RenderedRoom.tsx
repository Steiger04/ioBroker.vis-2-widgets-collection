/**
 * The gerechnetes Bild of a room over the drawn one, where there is one (ADR-0148), and what lies over it: smoke, and a
 * question mark where nobody knows.
 *
 * @module widgets/families/house/HouseRoomCollectionWidget/RenderedRoom
 * @remarks
 * It is one for each room (`key`): the picture of a room must not be seen under the name of another, not even for as long
 * as the next one takes. A lamp that changes is seen at once, over the picture that does not know it yet.
 */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';

import { usePaint } from '@/widgets/families/house/shared/drawing/paints';
import QuestionMark from '@/widgets/families/house/shared/drawing/QuestionMark';
import { ROOM_GLASS, ROOM_NEARER, ROOM_VIEW } from '@/widgets/families/house/shared/rendering/roomInSpace';
import {
    roomWindowSceneOf,
    type RoomWindowDescription,
    type RoomWindowScene,
} from '@/widgets/families/house/shared/rendering/roomScene';
import RenderedPicture, { BLENDING } from '@/widgets/families/house/shared/rendering/RenderedPicture';
import { useReducedMotion } from '@/widgets/families/shared/motion';

/** How a window looks whose lamp has just been turned, over the picture that does not know it yet. */
const AHEAD = { on: { fill: '#ffc873', opacity: 0.55 }, off: { fill: '#2c4258', opacity: 0.62 } } as const;

/** The red behind the glass, a little of what is there still to be seen: how open the window is. */
const FIRE = { fill: '#ff3322', fillOpacity: 0.8 } as const;

/** A scene as text, without its lamp: that is seen ahead. */
const withoutLamp = ({ light, ...scene }: RoomWindowScene): string => JSON.stringify(scene);

const { x, y, width, height } = ROOM_GLASS;
const MIDDLE = { cx: x + width / 2, cy: y + height / 2 } as const;

/** Props of {@link RenderedRoom}. */
export interface RenderedRoomProps {
    /** What is known of the room; none where only the drawn picture shows it. */
    readonly description: RoomWindowDescription | undefined;
    readonly smoke: boolean;
    /** Whether something of it is not readable. */
    readonly unsure: boolean;
}

/** What lies over the picture and waits for none. */
function OverWindow({ smoke, unsure }: Pick<RenderedRoomProps, 'smoke' | 'unsure'>): ReactElement {
    const paint = usePaint();
    return (
        <>
            {smoke ? (
                <g data-house-smoke="">
                    <ellipse
                        className="house-pulse"
                        {...MIDDLE}
                        rx={width * 1.9}
                        ry={height * 1.8}
                        fill={paint('alarm')}
                    />
                    <rect
                        {...ROOM_GLASS}
                        {...FIRE}
                    />
                </g>
            ) : null}
            {unsure ? (
                <g
                    data-house-unsure=""
                    transform={`translate(${MIDDLE.cx} ${MIDDLE.cy}) scale(${1.45 * ROOM_NEARER})`}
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
        </>
    );
}

/**
 * The picture.
 *
 * @param props - Component props, see {@link RenderedRoomProps}.
 * @param props.description - What is known of the room.
 * @param props.smoke - Whether there is smoke.
 * @param props.unsure - Whether something of it is not readable.
 * @returns The picture; empty where there is none.
 */
export default function RenderedRoom({ description, smoke, unsure }: RenderedRoomProps): ReactElement {
    const text = JSON.stringify(description && roomWindowSceneOf(description));
    const scene = useMemo(() => (text ? (JSON.parse(text) as RoomWindowScene) : undefined), [text]);
    const [shown, setShown] = useState<RoomWindowScene>();
    const still = useReducedMotion();
    const ahead = ({ light }: RoomWindowScene): ReactNode => {
        if (!scene || scene.light === light) {
            return null;
        }
        const now = scene.light ? 'on' : 'off';
        return (
            <rect
                data-house-ahead={now}
                {...ROOM_GLASS}
                {...AHEAD[now]}
            />
        );
    };
    return (
        <>
            <RenderedPicture
                scene={scene}
                view={ROOM_VIEW}
                ahead={ahead}
                isTrueWithAhead={before => !!scene && withoutLamp(before) === withoutLamp(scene)}
                onShown={setShown}
            />
            <svg
                aria-hidden
                data-house-over=""
                viewBox={`${ROOM_VIEW.x} ${ROOM_VIEW.y} ${ROOM_VIEW.width} ${ROOM_VIEW.height}`}
                preserveAspectRatio={`${ROOM_VIEW.keeps} meet`}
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
                <OverWindow
                    smoke={smoke}
                    unsure={unsure}
                />
            </svg>
        </>
    );
}
