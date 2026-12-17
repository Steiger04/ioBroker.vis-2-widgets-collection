/**
 * What falls from the sky: rain, snow or hail, before everything of the drawing but its texts.
 *
 * @module widgets/families/house/shared/drawing/Fall
 * @remarks
 * It may fall for days on a tablet that hangs on the wall. So each layer is one tile, painted once and moved by its
 * transform alone: no step is calculated in the page and nothing behind it is painted again. Under reduced motion it
 * stands still.
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import { useDrawnOutside } from './outside';
import { path, scattered, tenth } from './pathText';

/** A layer of what falls. */
interface Layer {
    readonly width: number;
    readonly height: number;
    /** The tile as the content of an `svg`. */
    readonly tile: string;
    /** How long it takes to fall by one tile. */
    readonly seconds: number;
    /** How far the wind leans it, in degrees. */
    readonly lean: number;
}

/** Flakes or grains, one in each cell of a loose grid: no clumps and no visible rows. */
function grains(
    [columns, rows]: readonly [number, number],
    [width, height]: readonly [number, number],
    [least, more]: readonly [number, number],
    opacity: number,
): string {
    const next = scattered(columns * width);
    const within = (value: number, edge: number): number =>
        Math.min(edge - least - more, Math.max(least + more, value));
    return Array.from({ length: columns * rows }, (_, index) => {
        const x = within((((index % columns) + 0.05 + next() * 0.9) * width) / columns, width);
        const y = within(((Math.floor(index / columns) + 0.05 + next() * 0.9) * height) / rows, height);
        return `<circle cx="${tenth(x)}" cy="${tenth(y)}" r="${tenth(least + next() * more)}" fill="#fff" fill-opacity="${opacity}"/>`;
    }).join('');
}

/** The drops of the rain. */
const DROPS = ((): string => {
    const next = scattered(5);
    return Array.from({ length: 9 }, (_, index) => {
        const d = path`M${index * 10 + next() * 8} ${next() * 96}v${16 + next() * 8}`;
        return `<path d="${d}" stroke="#dcebf8" stroke-opacity="${tenth(0.35 + next() * 0.35)}" stroke-width="1.6" stroke-linecap="round"/>`;
    }).join('');
})();

const RAIN: Layer = { width: 90, height: 120, tile: DROPS, seconds: 0.5, lean: -9 };

/** The layers of each weather that falls, the far one first. */
const FALLS: Readonly<Record<'rain' | 'snow' | 'hail', readonly Layer[]>> = {
    rain: [RAIN],
    snow: [
        { width: 260, height: 120, tile: grains([7, 3], [260, 120], [0.9, 0.9], 0.75), seconds: 9, lean: 0 },
        { width: 330, height: 160, tile: grains([5, 3], [330, 160], [1.8, 1.7], 0.95), seconds: 7, lean: -6 },
    ],
    hail: [
        RAIN,
        { width: 170, height: 150, tile: grains([5, 4], [170, 150], [1.5, 0.9], 0.95), seconds: 0.45, lean: -5 },
    ],
};

const FILL = { position: 'absolute', inset: 0 } as const;

/** One layer. */
const Falling = ({ width, height, tile, seconds, lean }: Layer): ReactElement => (
    // Leaned about its middle: at the sides it reaches beyond the drawing by what that takes away.
    <Box sx={{ ...FILL, left: '-25%', right: '-25%', transform: lean ? `skewX(${lean}deg)` : undefined }}>
        <Box
            className="house-falling"
            sx={{
                ...FILL,
                '--house-tile': `${height}px`,
                '--house-seconds': `${seconds}s`,
                top: -height,
                backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(
                    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${tile}</svg>`,
                )}")`,
            }}
        />
    </Box>
);

/**
 * What falls.
 *
 * @returns Rain, snow or hail; nothing in dry weather.
 */
export default function Fall(): ReactElement | null {
    const { weather } = useDrawnOutside();
    return weather === 'rain' || weather === 'snow' || weather === 'hail' ? (
        <Box
            aria-hidden
            data-house-falls={weather}
            sx={{ ...FILL, overflow: 'hidden', pointerEvents: 'none' }}
        >
            {FALLS[weather].map(layer => (
                <Falling
                    key={layer.seconds}
                    {...layer}
                />
            ))}
        </Box>
    ) : null;
}
