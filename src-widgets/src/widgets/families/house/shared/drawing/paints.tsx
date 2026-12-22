/**
 * The gradients of the drawn house and how its parts name them.
 *
 * @module widgets/families/house/shared/drawing/paints
 * @remarks
 * A gradient is named by an id, which holds for the whole page: several house widgets stand on one. So every
 * drawing that uses them sets them up once under a name of its own ({@link DrawingPaints}), and its parts ask for
 * them by {@link usePaint}. What is cut off at an edge lies in a nested `svg` instead of a clip path, which needs
 * no id.
 */
import { createContext, useContext, useId, type ReactElement, type ReactNode } from 'react';

import { ink } from './dayPhase';

/** The gradients. */
type Paint = 'lit' | 'glow' | 'dusk' | 'alarm' | 'spill' | 'halo' | 'ground';

const PaintContext = createContext('');

/**
 * Names the gradients of the drawing the calling part stands in.
 *
 * @returns Gives a gradient as the value of `fill`.
 */
export function usePaint(): (paint: Paint) => string {
    const id = useContext(PaintContext);
    return paint => `url(#${id}${paint})`;
}

/** A step of a gradient: where, its colour and how opaque. */
type Stop = readonly [offset: number, color: string, opacity?: number];

const stops = (all: readonly Stop[]): ReactElement[] =>
    all.map(([offset, color, opacity]) => (
        <stop
            key={offset}
            offset={offset}
            stopColor={color}
            stopOpacity={opacity}
        />
    ));

const DOWNWARDS: Readonly<Record<'lit' | 'spill' | 'ground', readonly Stop[]>> = {
    lit: [
        [0, '#fff1c9'],
        [0.55, '#ffd27e'],
        [1, '#f7a548'],
    ],
    spill: [
        [0, '#ffd992', 0.92],
        [1, '#ffb95c', 0],
    ],
    ground: [
        [0, ink('groundFar')],
        [0.4, ink('groundNear')],
    ],
};

const OUTWARDS: Readonly<Record<'glow' | 'dusk' | 'alarm' | 'halo', readonly Stop[]>> = {
    glow: [
        [0, '#ffc56b', 0.75],
        [0.5, '#ffab4a', 0.24],
        [1, '#ffab4a', 0],
    ],
    dusk: [
        [0, '#14243f', 0.66],
        [0.6, '#14243f', 0.44],
        [1, '#14243f', 0],
    ],
    alarm: [
        [0, '#ff4a35', 0.95],
        [0.5, '#ff3a28', 0.35],
        [1, '#ff3a28', 0],
    ],
    halo: [
        [0, '#e9f3ff', 0.5],
        [1, '#cfe4ff', 0],
    ],
};

/**
 * The gradients of one drawing, for everything inside it.
 *
 * @param props - Component props.
 * @param props.children - The drawing; its `svg` elements may be several.
 * @returns The children with their gradients.
 */
export function DrawingPaints({ children }: { children: ReactNode }): ReactElement {
    // The colons of `useId` would have to be escaped in a reference.
    const id = `house-${useId().replace(/\W/g, '')}-`;
    return (
        <PaintContext.Provider value={id}>
            <svg
                aria-hidden
                width={0}
                height={0}
                style={{ position: 'absolute' }}
            >
                <defs>
                    {Object.entries(DOWNWARDS).map(([name, all]) => (
                        <linearGradient
                            key={name}
                            id={`${id}${name}`}
                            x1={0}
                            y1={0}
                            x2={0}
                            y2={1}
                        >
                            {stops(all)}
                        </linearGradient>
                    ))}
                    {Object.entries(OUTWARDS).map(([name, all]) => (
                        <radialGradient
                            key={name}
                            id={`${id}${name}`}
                        >
                            {stops(all)}
                        </radialGradient>
                    ))}
                </defs>
            </svg>
            {children}
        </PaintContext.Provider>
    );
}
