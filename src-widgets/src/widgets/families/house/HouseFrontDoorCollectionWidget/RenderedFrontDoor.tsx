/**
 * The gerechnetes Bild of the front door from near over the drawn one (ADR-0148).
 *
 * @module widgets/families/house/HouseFrontDoorCollectionWidget/RenderedFrontDoor
 * @remarks
 * What changes is seen at once, over the picture that does not know it yet: the gleam of a lock that was opened, the lamp
 * on the wall and the window beside the door. A lock that was locked waits for its picture: until then it gleams.
 */
import { useMemo, type ReactElement, type ReactNode } from 'react';

import { usePaint } from '@/widgets/families/house/shared/drawing/paints';
import { FRONT_DOOR_VIEW, NEARER } from '@/widgets/families/house/shared/rendering/frontDoorInSpace';
import {
    frontDoorSceneOf,
    type FrontDoorDescription,
    type FrontDoorScene,
} from '@/widgets/families/house/shared/rendering/frontDoorScene';
import RenderedPicture from '@/widgets/families/house/shared/rendering/RenderedPicture';

/** Where the lock, the glass of the window and the lamp are seen, in units of the drawing. */
export const LOCK_SEEN = { x: 23, y: -69 } as const;
const GLASS = { x: -104, y: -150, width: 34, height: 114 } as const;
const LAMP = { x: 62, y: -120, near: 14, far: 58 } as const;

/** How a window looks whose light has just been turned. */
const GLASS_NOW = { on: { fill: '#ffc873', opacity: 0.62 }, off: { fill: '#2c4258', opacity: 0.62 } } as const;

/** What of a scene is not seen ahead of its picture. */
const rest = ({ outside, doorUnlocked }: FrontDoorScene, now: FrontDoorScene): string =>
    JSON.stringify([outside, doorUnlocked && !now.doorUnlocked]);

/** Props of {@link RenderedFrontDoor}. */
export interface RenderedFrontDoorProps {
    /** What is known of the front door; none where only the drawn picture shows it. */
    readonly description: FrontDoorDescription | undefined;
    /** Told what the picture that is seen shows; nothing while that is the drawn one. */
    readonly onShown: (shown: FrontDoorScene | undefined) => void;
}

/**
 * The picture.
 *
 * @param props - Component props, see {@link RenderedFrontDoorProps}.
 * @param props.description - What is known of the front door.
 * @param props.onShown - Told what is seen.
 * @returns The picture; empty where there is none.
 */
export default function RenderedFrontDoor({ description, onShown }: RenderedFrontDoorProps): ReactElement {
    const text = JSON.stringify(description && frontDoorSceneOf(description));
    const scene = useMemo(() => (text ? (JSON.parse(text) as FrontDoorScene) : undefined), [text]);
    const paint = usePaint();
    const ahead = (shown: FrontDoorScene): ReactNode => {
        if (!scene) {
            return null;
        }
        const { light, lamp, doorUnlocked } = scene;
        return (
            <g transform={`scale(${NEARER})`}>
                {light === shown.light ? null : (
                    <rect
                        data-house-ahead={light ? 'light' : 'dark'}
                        {...GLASS}
                        {...GLASS_NOW[light ? 'on' : 'off']}
                    />
                )}
                {lamp === shown.lamp ? null : (
                    <circle
                        data-house-ahead={lamp ? 'lamp' : 'noLamp'}
                        cx={LAMP.x}
                        cy={LAMP.y}
                        r={lamp ? LAMP.far : LAMP.near}
                        fill={paint(lamp ? 'glow' : 'dusk')}
                    />
                )}
                {doorUnlocked && !shown.doorUnlocked ? (
                    <g data-house-ahead="unlocked">
                        <circle
                            cx={LOCK_SEEN.x}
                            cy={LOCK_SEEN.y}
                            r={17}
                            fill={paint('glow')}
                        />
                        <circle
                            cx={LOCK_SEEN.x}
                            cy={LOCK_SEEN.y}
                            r={7}
                            fill="none"
                            stroke="#ffe9b8"
                            strokeWidth={3}
                        />
                    </g>
                ) : null}
            </g>
        );
    };
    return (
        <RenderedPicture
            scene={scene}
            view={FRONT_DOOR_VIEW}
            ahead={ahead}
            isTrueWithAhead={shown => !!scene && rest(shown, scene) === rest(scene, scene)}
            onShown={onShown}
        />
    );
}
