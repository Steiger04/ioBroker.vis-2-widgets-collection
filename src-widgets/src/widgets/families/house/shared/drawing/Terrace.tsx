/**
 * The terrace beside the drawn house: a deck under a pergola with a table, with what its room shows.
 *
 * @module widgets/families/house/shared/drawing/Terrace
 * @remarks
 * Drawn from the foot of the wall at 0/0 to the right, the floor at 0. Deck, pergola and table are the place itself
 * and always there; the string of lights, the door and the smoke are the devices' (`outdoorParts`). In winter the vine
 * is bare and the chairs are put away.
 */
import type { ReactElement } from 'react';

import { ink, tinted } from './dayPhase';
import LyingSnow from './LyingSnow';
import { useDrawnOutside } from './outside';
import { DoorLeaf, Garland, isLit, OutdoorSmoke, type Bulb, type OutdoorLook } from './outdoorParts';
import { usePaint } from './paints';
import { path, spot } from './pathText';

/** The wood of the terrace, from light to dark. */
const WOOD = { deck: '#b58655', edge: '#8d6540', joint: '#94693f', beam: '#9a6c45', shade: '#7a5333' } as const;
const POST = { front: '#8a5f3d', light: '#a3754d' } as const;
const CHAIR = '#4b3a2e';

/** A round leaf of the vine: its middle and its size. */
type Leaf = readonly [x: number, y: number, size: number];

/** How far down the string of lights hangs between two hooks. */
const SAG = 15;

/** The bulbs along one swag of the string. */
const ALONG = [0.1, 0.26, 0.42, 0.58, 0.74, 0.9] as const;

/** The vine: along the beam, thinner towards the wall, and down the post. */
function vineOf(width: number, top: number): readonly Leaf[] {
    const count = Math.round(width / 11);
    const along = Array.from({ length: count }, (_, index): Leaf => {
        const share = (index * 11) / width;
        return [width + 6 - index * 11, top - 10 + ((index * 37) % 9), 9 - share * 4.5];
    });
    return [
        ...along.filter(([, , size]) => size > 5.2),
        [width - 1, top + 16, 8],
        [width + 5, top + 32, 7],
        [width - 3, top + 46, 6.5],
        [width + 4, top + 60, 6],
        [width, top + 74, 5],
    ];
}

/** The three greens of the vine, each in one path. */
const GREENS = ['leaf', 'leafDark', 'leafLight'] as const;

function Vine({ width, top }: { width: number; top: number }): ReactElement {
    const { season } = useDrawnOutside();
    const leaves = vineOf(width, top);
    return (
        <>
            <path
                d={path`M${width + 2} 0Q${width - 7} ${top * 0.4} ${width + 3} ${top * 0.75}T${width - 12} ${top - 3}`}
                fill="none"
                stroke={ink('trunk')}
                strokeWidth={2.6}
            />
            {season === 'winter'
                ? null
                : GREENS.map((green, nth) => (
                      <path
                          key={green}
                          d={leaves
                              .filter((_leaf, index) => index % GREENS.length === nth)
                              .map(([x, y, size]) => spot(x, y, size))
                              .join('')}
                          fill={ink(green)}
                      />
                  ))}
            {season === 'spring' ? (
                <path
                    d={leaves
                        .filter((_leaf, index) => index % 2)
                        .map(([x, y]) => spot(x + 2, y - 2, 2.6))
                        .join('')}
                    fill={tinted('#ffffff')}
                />
            ) : null}
        </>
    );
}

/** A chair; `towards` is the side its seat is on. */
const Chair = ({ x, towards }: { x: number; towards: 1 | -1 }): ReactElement => (
    <g
        transform={`translate(${x} 0) scale(${towards} 1)`}
        strokeLinecap="round"
    >
        <path
            d="M0-19h17M0-42l1 23M2-19L0 0M15-19L17 0"
            fill="none"
            stroke={tinted(CHAIR)}
            strokeWidth={3.2}
        />
        <path
            d="M1-22h15"
            stroke={tinted('#e2574c')}
            strokeWidth={4.6}
        />
    </g>
);

/** The table with two chairs, and what the season puts on it. */
function Table({ x }: { x: number }): ReactElement {
    const { season } = useDrawnOutside();
    return (
        <>
            {season === 'winter' ? null : (
                <>
                    <Chair
                        x={x - 37}
                        towards={1}
                    />
                    <Chair
                        x={x + 37}
                        towards={-1}
                    />
                </>
            )}
            <g transform={`translate(${x} 0)`}>
                <path
                    d="M0-33V-2M-11 0h22"
                    stroke={tinted(CHAIR)}
                    strokeWidth={3.4}
                    strokeLinecap="round"
                />
                <path
                    d="M-25-35h50"
                    stroke={tinted(POST.front)}
                    strokeWidth={5}
                    strokeLinecap="round"
                />
                {season === 'summer' ? (
                    <>
                        <path
                            d="M-9-38l1.5-13h8L2-38z"
                            fill={tinted('#ffd98a')}
                        />
                        <path
                            d="M9-38v-9h7v9z"
                            fill={tinted('#bfe3f2')}
                        />
                    </>
                ) : null}
                {season === 'spring' ? (
                    <>
                        <path
                            d="M-5-38v-9H5v9z"
                            fill={tinted('#e9e2d4')}
                        />
                        <path
                            d={spot(-5, -51, 4.5)}
                            fill={tinted('#f2c230')}
                        />
                        <path
                            d={spot(4, -53, 4.5)}
                            fill={tinted('#e8483f')}
                        />
                        <path
                            d={spot(0, -57, 4)}
                            fill={tinted('#e2557a')}
                        />
                    </>
                ) : null}
                {season === 'autumn' ? (
                    <path
                        d={spot(0, -43, 7, 5.5)}
                        fill={tinted('#e97f25')}
                    />
                ) : null}
                <LyingSnow d="M-27-38q4-7 12-6 8-4 15 0 9-3 14 1 11-1 13 5z" />
            </g>
        </>
    );
}

/** The pergola: its post with a brace, its beam and the ends of the rafters. */
const Pergola = ({ width: w, top }: { width: number; top: number }): ReactElement => (
    <>
        <path
            d={path`M${w - 5} ${top}h8V0h-8zM${w - 5} ${top + 22}l-18-18h7l11 11z`}
            fill={tinted(POST.front)}
        />
        <path
            d={path`M${w - 5} ${top}h3V0h-3z`}
            fill={tinted(POST.light)}
        />
        <path
            d={Array.from(
                { length: Math.floor(w / 24) },
                (_, index) => path`M${12 + index * 24} ${top - 15}h6v8h-6z`,
            ).join('')}
            fill={tinted(POST.front)}
        />
        <path
            d={path`M0 ${top - 8}h${w + 14}v9H0z`}
            fill={tinted(WOOD.beam)}
        />
        <path
            d={path`M0 ${top - 1.5}h${w + 14}v2.5H0z`}
            fill={tinted(WOOD.shade)}
        />
        <LyingSnow d={path`M0 ${top - 13}q${w * 0.25}-6 ${w * 0.5}-1t${w * 0.5 + 12} 0l3 5H0z`} />
    </>
);

/** The string of lights in two swags below the beam. */
function Lights({ width, top, lit }: { width: number; top: number; lit: boolean }): ReactElement {
    const hook = top + 9;
    const swags = [
        [3, width / 2],
        [width / 2, width - 3],
    ] as const;
    return (
        <Garland
            cord={swags
                .map(([from, to]) => path`M${from} ${hook}Q${(from + to) / 2} ${hook + 2 * SAG} ${to} ${hook}`)
                .join('')}
            bulbs={swags.flatMap(([from, to]) =>
                ALONG.map((share): Bulb => [from + (to - from) * share, hook + 4 + 4 * SAG * share * (1 - share)]),
            )}
            size={2.8}
            lit={lit}
        />
    );
}

/** Props of {@link Terrace}. */
export interface TerraceProps extends OutdoorLook {
    /** How far it reaches from the wall. */
    readonly width: number;
    /** How high the beam of the pergola lies. */
    readonly height: number;
}

/**
 * The terrace.
 *
 * @param props - Component props, see {@link TerraceProps}.
 * @param props.width - How far it reaches from the wall.
 * @param props.height - How high its pergola is.
 * @param props.hasLamp - Whether its room has a lamp.
 * @param props.window - How open its door is.
 * @returns The terrace.
 */
export default function Terrace({ width: w, height, hasLamp, ...look }: TerraceProps): ReactElement {
    const paint = usePaint();
    const top = -height;
    const lit = isLit(look);
    const glow = { className: 'house-fade', opacity: lit ? 1 : 0 };
    return (
        <>
            <path
                d={path`M-4-3h${w + 16}l12 18H-4z`}
                fill={tinted(WOOD.deck)}
            />
            <path
                d={path`M-4 15h${w + 28}v6H-4z`}
                fill={tinted(WOOD.edge)}
            />
            <path
                d={path`M-4 2h${w + 19}M-4 8h${w + 23}`}
                stroke={tinted(WOOD.joint)}
                strokeWidth={1.4}
            />
            <LyingSnow d={path`M-4-5h${w + 15}l14 20q-9 4-18 0t-22 1-24 0-26 0H-4z`} />
            <g {...glow}>
                <ellipse
                    cx={w / 2}
                    cy={5}
                    rx={w * 0.62}
                    ry={17}
                    fill="#ffd07a"
                    opacity={0.62}
                />
                <ellipse
                    cx={w / 2}
                    cy={top * 0.55}
                    rx={w * 0.72}
                    ry={height * 0.62}
                    fill={paint('glow')}
                    opacity={0.8}
                />
            </g>
            <Table x={w * 0.47} />
            <Pergola
                width={w}
                top={top}
            />
            <Vine
                width={w}
                top={top}
            />
            {hasLamp ? (
                <Lights
                    width={w}
                    top={top}
                    lit={lit}
                />
            ) : null}
            {look.smoke === 'smoke' ? (
                <OutdoorSmoke
                    x={w / 2}
                    y={top * 0.5}
                    rx={w * 0.85}
                    ry={height * 0.95}
                />
            ) : null}
            <DoorLeaf
                window={look.window}
                x={0}
                y={2}
                width={36}
                height={height * 0.72}
            />
        </>
    );
}
