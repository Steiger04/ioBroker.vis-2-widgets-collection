/**
 * Smoke over a gerechnetes Bild: the pulsing red of every alarm of the drawing, and the window it comes from.
 *
 * @module widgets/families/house/shared/rendering/SmokeOver
 * @remarks
 * It lies over the picture and is no part of it (ADR-0148): it waits for no picture and no picture is made for it. The
 * drawn picture has smoke of its own behind its frames, so this one comes and goes with the rendered picture; between the
 * two the smoke is never gone.
 */
import type { CSSProperties, ReactElement } from 'react';

import { useReducedMotion } from '@/widgets/families/shared/motion';
import DrawingStage from '../drawing/DrawingStage';
import { beside, smallSx } from '../drawing/houseAlone';
import { OutdoorSmoke } from '../drawing/outdoorParts';
import { usePaint } from '../drawing/paints';
import type { LaidOutPlace, PictureLayout } from '../drawing/pictureLayout';
import { smokeIn } from './outdoorsInSpace';
import { BLENDING } from './RenderedPicture';

/** The red behind a window, a little of what is there still to be seen: whether it is open, the bars between its panes. */
const FIRE = { fill: '#ff3322', fillOpacity: 0.88 } as const;

/** How far the glow reaches at the least, so it is seen of a small window too. */
const LEAST_REACH = { x: 88, y: 92 } as const;

/** Whether a place lies outside the walls: only such a one is gone where the house is alone. */
const isOutside = ({ alone }: LaidOutPlace): boolean => !!alone;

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
    const still = useReducedMotion();
    if (!smoke.size) {
        return null;
    }
    const { view } = layout;
    const blend: CSSProperties = {
        opacity: shown ? 1 : 0,
        // Hidden it does not pulse either.
        visibility: shown ? 'visible' : 'hidden',
        transition: still ? 'none' : `opacity ${BLENDING}ms ease, visibility ${BLENDING}ms`,
    };
    return (
        <DrawingStage
            view={view}
            sx={smallSx(layout)}
        >
            <svg
                aria-hidden
                data-house-over=""
                viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`}
                style={{ pointerEvents: 'none', ...blend }}
            >
                {[...layout.places.values()]
                    .filter(({ id }) => smoke.has(id))
                    .map(place => (
                        <g
                            key={place.id}
                            data-house-smoke={place.id}
                            {...(isOutside(place) ? beside('gone') : {})}
                        >
                            {isOutside(place) ? <SmokeOutside place={place} /> : <SmokeAt place={place} />}
                        </g>
                    ))}
            </svg>
        </DrawingStage>
    );
}
