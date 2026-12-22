/**
 * The block of flats, as the drawing has it (`Building`): of brick, and the storey of the own flat light among it. What
 * the windows of the neighbours show says nothing of them: they are dark, some behind a curtain, whatever the hour.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/flats
 */
import { neighbourWindows, type NeighbourWindow } from '../../../drawing/neighbours';
import type { BuildingPlan, Rect } from '../../../drawing/places';
import { putBricks } from '../kit/bricks';
import type { Kit } from '../kit/Kit';
import { openingOf, outlineOf, type Opening } from '../kit/outlines';
import { shape, slab } from '../kit/shapes';
import { blanket, SNOW } from '../kit/snow';
import { mixed, times, toneOf } from '../kit/tones';
import type { Colors } from '../look/colors';
import type { Glass } from '../look/light';
import { partOf } from '../scenes/scene';
import { putFrame, putPane } from './sash';

/** The body: its walls, and how far they stand back from the storey of the flat, which is the plane of the picture. */
const BODY = { left: -254, right: 254, top: 384, deep: 280, back: -9, base: 26 } as const;

/** The storey of the flat. */
const OWN = { left: -262, right: 262, bottom: 120, top: 210 } as const;

/** Between its outer walls. */
export const INSIDE_FLAT = { left: OWN.left + 14, right: OWN.right - 5 } as const;

/** The roof lies flat and a little over the walls. */
const ROOF = { beyond: 11, thick: 13 } as const;

const plaster = { of: 'plaster', soft: 0 } as const;

/** The walls: brick, the light storey with its ledges, and the base. */
export const flatsWallsPart = partOf(
    'walls',
    function* putWalls(
        kit: Kit,
        openings: readonly Rect[],
        entrance: Rect,
        snow: boolean,
        colors: Pick<Colors, 'wall' | 'wood' | 'base' | 'frame'>,
    ) {
        const { left, right, top, deep, back, base } = BODY;
        const middle = (left + right) / 2;
        const holes = [...neighbourWindows.map(openingOf), openingOf(entrance)];
        const mortar = mixed(toneOf(colors.wood), toneOf('#d8c8b2'), 0.45);
        const own = openings.map(openingOf);
        for (const [bottom, upper] of [
            [0, OWN.bottom],
            [OWN.top, top],
        ]) {
            const storeys = { left, right, bottom, top: upper };
            kit.wall(outlineOf(storeys), holes, { front: back - 1.5, thick: 14 }, mortar, { of: 'plaster' });
            putBricks(kit, { ...storeys, bottom: Math.max(base, bottom) }, holes, back - 1.5, colors.wood);
            yield;
            // The side the eye sees past the edge, laid as if it faced it.
            kit.moved([right, 0, 0], [0, Math.PI / 2, 0], () => {
                const side = { left: -back + 1.5, right: deep, bottom, top: upper };
                kit.put(slab(outlineOf(side), 14), [0, 0, -1.5], mortar, { of: 'plaster' });
                putBricks(kit, { ...side, bottom: Math.max(base, bottom) }, [], -1.5, colors.wood);
            });
            yield;
        }
        kit.box([14, top, deep - 12], [left + 7, top / 2, back - 6 - deep / 2], mortar, plaster);
        kit.box([right - left, top, 10], [middle, top / 2, back - deep], mortar, plaster);
        const foot = outlineOf({ left: left - 3, right: right + 3, bottom: 0, top: base });
        kit.wall(foot, [openingOf(entrance)], { front: back + 3, thick: 6 }, colors.base, { of: 'plaster' });
        kit.box([6, base, deep], [right, base / 2, back - deep / 2], colors.base, plaster);
        yield;
        kit.wall(outlineOf(OWN), own, { front: 0, thick: 14 }, colors.wall, { of: 'plaster' });
        // As thin as lets the door of the balcony stand beside it.
        kit.box(
            [4, OWN.top - OWN.bottom, deep],
            [OWN.right - 2, (OWN.top + OWN.bottom) / 2, -deep / 2],
            colors.wall,
            plaster,
        );
        for (const y of [OWN.bottom - 2, OWN.top + 2]) {
            kit.box([OWN.right - OWN.left + 8, 5, deep], [0, y, 4 - deep / 2], colors.frame, {
                of: 'plaster',
                soft: 1.2,
            });
        }
        if (snow) {
            kit.put(blanket([OWN.right - OWN.left + 9, 22, 6], 2, 3), [0, OWN.top + 4, -4], SNOW, { of: 'snow' });
        }
    },
);

/** The flat roof with its edge. */
export const flatRoofPart = partOf('roof', function* putRoof(kit: Kit, snow: boolean, { roof }: Pick<Colors, 'roof'>) {
    const { left, right, top, deep, back } = BODY;
    const { beyond, thick } = ROOF;
    const size = [right - left + 2 * beyond, deep + 2 * beyond] as const;
    const z = back - deep / 2;
    kit.box([size[0], thick, size[1]], [0, top + thick / 2 - 2, z], times(toneOf(roof), 1.3), {
        of: 'satin',
        soft: 1.6,
    });
    if (snow) {
        kit.put(blanket([size[0] + 14, size[1] + 14, 18], 9, 2.6), [0, top + thick + 0.5, z], SNOW, { of: 'snow' });
    } else {
        kit.box([size[0] + 5, 4, size[1] + 5], [0, top + thick - 1, z], '#8d959e', { of: 'metal', soft: 1 });
    }
    yield;
});

/** A curtain behind the glass: drawn, so nothing is seen of the room. */
function putDrawnCurtain(kit: Kit, { left, right, bottom, top }: Opening, z: number, glass: Glass): void {
    // In no more than the light from outside, or it would look as if a lamp were on behind it.
    const cloth = times(mixed(toneOf('#d9d4cf'), toneOf(glass.indoors), 1 - 0.7 * glass.dim), 0.3 + 0.5 * glass.dim);
    const [width, height] = [right - left, top - bottom];
    kit.put(
        shape('sheet', width, height, Math.round(width / 1.5), 1),
        [(left + right) / 2, (bottom + top) / 2, z],
        ({ x }) => times(cloth, 0.86 + 0.14 * Math.sin((x - left) * 0.95 + Math.sin(x * 0.2))),
        { of: 'shining' },
    );
}

function putNeighbour(kit: Kit, at: NeighbourWindow, snow: boolean, glass: Glass, color: string): void {
    const window = openingOf(at);
    const { left, right, bottom, top } = window;
    const [x, y] = [(left + right) / 2, (bottom + top) / 2];
    const wall = BODY.back;
    putFrame(
        kit,
        { left: left - 4, right: right + 4, bottom: bottom - 4, top: top + 4 },
        { wide: 4.4, thick: 4, depth: wall + 2, color },
    );
    kit.box([right - left + 14, 4, 11], [x, bottom - 6, wall + 5], color, { soft: 0.9 });
    kit.box([right - left, top - bottom, 1], [x, y, wall - 13], times(toneOf('#22303f'), glass.dim), {
        of: 'shining',
        soft: 0,
    });
    if (at.isCurtained) {
        putDrawnCurtain(kit, window, wall - 10, glass);
    }
    putFrame(kit, window, { wide: 3, thick: 4, depth: wall - 5, color });
    kit.box([3.6, top - bottom, 4], [x, y, wall - 5], color, { of: 'satin', soft: 0.6 });
    putPane(kit, window, wall - 6, 'dark', glass);
    if (snow) {
        kit.put(blanket([right - left + 15, 12, 4.4], 1.4, left), [x, bottom - 4, wall + 5], SNOW, { of: 'snow' });
    }
}

/** The windows of the neighbours. */
export const neighboursPart = partOf(
    'neighbours',
    function* putNeighbours(kit: Kit, snow: boolean, glass: Glass, { frame }: Pick<Colors, 'frame'>) {
        for (const window of neighbourWindows) {
            putNeighbour(kit, window, snow, glass, frame);
            yield;
        }
    },
);

/** The entrance all of them share: two leaves of glass under a canopy, with the bells beside it. */
export const entrancePart = partOf(
    'entrance',
    function* putEntrance(
        kit: Kit,
        at: Rect,
        snow: boolean,
        glass: Glass,
        colors: Pick<Colors, 'door' | 'frame' | 'roof' | 'base'>,
    ) {
        const door = openingOf(at);
        const { left, right, bottom, top } = door;
        const middle = (left + right) / 2;
        const depth = BODY.back;
        putFrame(kit, door, { wide: 6, thick: 14, depth: depth - 2, color: colors.frame });
        // What is behind it belongs to all: it is never lit.
        kit.box(
            [right - left, top - bottom, 1],
            [middle, (top + bottom) / 2, depth - 30],
            times(toneOf('#2c3a49'), glass.dim),
            {
                of: 'shining',
                soft: 0,
            },
        );
        for (const side of [-1, 1]) {
            const leaf = {
                left: side < 0 ? left + 6 : middle + 0.8,
                right: side < 0 ? middle - 0.8 : right - 6,
                bottom: bottom + 2,
                top: top - 6,
            };
            putFrame(kit, leaf, { wide: 5.6, thick: 5, depth: depth - 5, color: colors.door });
            kit.box(
                [leaf.right - leaf.left, 14, 5],
                [(leaf.left + leaf.right) / 2, bottom + 9, depth - 5],
                colors.door,
                {
                    of: 'satin',
                    soft: 0.8,
                },
            );
            putPane(kit, { ...leaf, bottom: bottom + 15 }, depth - 6, 'wall', glass);
            kit.rod([1.1, 1.1], 30, [middle + side * 5, bottom + 46, depth + 1.5], '#cfd6dd', {
                of: 'metal',
                sides: 10,
            });
        }
        yield;
        kit.box([right - left + 26, 6, 50], [middle, top + 7, depth + 24], times(toneOf(colors.roof), 1.3), {
            of: 'satin',
            soft: 1.4,
        });
        kit.box([right - left + 30, 4, 48], [middle, 1.6, depth + 22], colors.base, { of: 'plaster', soft: 1.4 });
        // Bells and letter boxes.
        const bells = right + 17;
        kit.box([13, 24, 2.6], [bells, 54, depth + 2], '#b9c1c9', { of: 'metal', soft: 0.7 });
        for (let bell = 0; bell < 4; bell++) {
            kit.box([7.6, 2.6, 1.4], [bells, 62 - bell * 5.4, depth + 3.8], '#f3efe4', { of: 'satin', soft: 0.4 });
        }
        if (snow) {
            kit.put(blanket([right - left + 34, 58, 11], 4, 6), [middle, top + 9.5, depth + 24], SNOW, { of: 'snow' });
        } else {
            kit.box([44, 1.4, 17], [middle, 4.2, depth + 24], '#4d5661', { soft: 0.6 });
        }
    },
);

/**
 * Where the lock of the entrance is: between its two leaves.
 *
 * @param door - The door in the plan.
 * @param door.x - Its middle.
 * @returns It, by the middle of a leaf whose lock is at its side, as that of a house (`lockGleamPart`).
 */
export const entranceLock = ({ x }: BuildingPlan['door']): { x: number; y: number; height: number } => ({
    x: x - 22.5,
    y: 0,
    height: 96,
});
