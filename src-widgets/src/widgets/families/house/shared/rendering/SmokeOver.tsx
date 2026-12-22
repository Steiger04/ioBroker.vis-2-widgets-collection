/**
 * Smoke over a gerechnetes Bild: the pulsing red of every alarm of the drawing, and the window it comes from.
 *
 * @module widgets/families/house/shared/rendering/SmokeOver
 * @remarks
 * It lies over the picture and is no part of it (ADR-0148): it waits for no picture and no picture is made for it. The
 * drawn picture has smoke of its own behind its frames, so this one comes and goes with the rendered picture; between the
 * two the smoke is never gone.
 */
import type { CSSProperties, ReactElement, ReactNode } from 'react';

import { useReducedMotion } from '@/widgets/families/shared/motion';
import DrawingStage from '../drawing/DrawingStage';
import { beside, smallSx } from '../drawing/houseAlone';
import { OutdoorSmoke } from '../drawing/outdoorParts';
import { usePaint } from '../drawing/paints';
import type { LaidOutPlace, PictureLayout } from '../drawing/pictureLayout';
import type { Rect } from '../drawing/places';
import { smokeIn } from './outdoorsInSpace';
import { BLENDING } from './RenderedPicture';

/** The red behind a window, a little of what is there still to be seen: whether it is open, the bars between its panes. */
const FIRE = { fill: '#ff3322', fillOpacity: 0.88 } as const;

/** How far the glow reaches at the least, so it is seen of a small window too. */
const LEAST_REACH = { x: 88, y: 92 } as const;

/** Smoke at a place outside the walls: in the air above it, with nothing it is behind. */
const SmokeOutside = ({ place: { id, at } }: { place: LaidOutPlace }): ReactElement => (
    <OutdoorSmoke {...smokeIn(id, at)} />
);

/** Smoke at a window or the gate. */
function SmokeAt({ place: { at, gate = at } }: { place: LaidOutPlace }): ReactElement {
    const paint = usePaint();
    const { x, y, width, height } = gate;
    return (
        <>
            <ellipse
                className="house-pulse"
                cx={x + width / 2}
                cy={y + height / 2}
                rx={Math.max(width * 1.9, LEAST_REACH.x)}
                ry={Math.max(height * 1.8, LEAST_REACH.y)}
                fill={paint('alarm')}
            />
            <rect
                x={x}
                y={y}
                width={width}
                height={height}
                {...FIRE}
                stroke="#ffffff"
                strokeWidth={5}
            />
        </>
    );
}

/** Props of {@link SmokeLayer}. */
export interface SmokeLayerProps {
    /** The part of the picture that is always seen. */
    readonly view: Rect;
    /** What is different in a small box (`DrawingStage`). */
    readonly sx?: object;
    /** Whether the rendered picture is the one that is seen. */
    readonly shown: boolean;
    readonly children: ReactNode;
}

/**
 * What lies over a gerechnetes Bild and comes and goes with it.
 *
 * @param props - Component props, see {@link SmokeLayerProps}.
 * @param props.view - The part that is always seen.
 * @param props.sx - What is different in a small box.
 * @param props.shown - Whether the rendered picture is seen.
 * @param props.children - The smoke.
 * @returns The layer.
 */
export function SmokeLayer({ view, sx, shown, children }: SmokeLayerProps): ReactElement {
    const still = useReducedMotion();
    const blend: CSSProperties = {
        opacity: shown ? 1 : 0,
        // Hidden it does not pulse either.
        visibility: shown ? 'visible' : 'hidden',
        transition: still ? 'none' : `opacity ${BLENDING}ms ease, visibility ${BLENDING}ms`,
    };
    return (
        <DrawingStage
            view={view}
            sx={sx}
        >
            <svg
                aria-hidden
                data-house-over=""
                viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
                style={{ pointerEvents: 'none', ...blend }}
            >
                {children}
            </svg>
        </DrawingStage>
    );
}

/** Props of {@link SmokeOver}. */
export interface SmokeOverProps {
    /** The ids of the places with smoke. */
    readonly smoke: ReadonlySet<string>;
    /** Where the rendered picture shows its places. */
    readonly layout: PictureLayout;
    /** Whether the rendered picture is the one that is seen. */
    readonly shown: boolean;
}

/**
 * The smoke.
 *
 * @param props - Component props, see {@link SmokeOverProps}.
 * @param props.smoke - The places with smoke.
 * @param props.layout - Where the picture shows its places.
 * @param props.shown - Whether that picture is seen.
 * @returns The smoke; nothing where there is none.
 */
export default function SmokeOver({ smoke, layout, shown }: SmokeOverProps): ReactElement | null {
    return smoke.size ? (
        <SmokeLayer
            view={layout.view}
            sx={smallSx(layout)}
            shown={shown}
        >
            {[...layout.places.values()]
                .filter(({ id }) => smoke.has(id))
                .map(place => (
                    <g
                        key={place.id}
                        data-house-smoke={place.id}
                        {...(place.alone ? beside('gone') : {})}
                    >
                        {place.outdoors ? <SmokeOutside place={place} /> : <SmokeAt place={place} />}
                    </g>
                ))}
        </SmokeLayer>
    ) : null;
}
