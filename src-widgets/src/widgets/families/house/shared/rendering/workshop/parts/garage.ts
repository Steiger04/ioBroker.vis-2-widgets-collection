/**
 * The garage beside the house with its gate, as the drawing has it (`GarageGate`): its light shows in the panes of the
 * upper row, and under the gate as far as that is pushed up.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/garage
 */
import { GATE, GATE_RAISED, gateIn, type Rect } from '../../../drawing/places';
import type { Kit } from '../kit/Kit';
import { openingOf, outlineOf, type Opening } from '../kit/outlines';
import { shape } from '../kit/shapes';
import { times, toneOf } from '../kit/tones';
import { blanket, SNOW } from '../kit/snow';
import type { Colors } from '../look/colors';
import type { Lamp } from '../look/lampLight';
import type { Glass } from '../look/light';
import { roomLight, type RoomLight } from '../look/roomLight';
import { partOf } from '../scenes/scene';
import { putShell } from './interior';
import { putPane } from './sash';
import type { WindowState } from './window';

const DEEP = 250;

/** How far the gate is behind the front of the garage. */
const GATE_BACK = -7;

/** How far the room behind the gate reaches: beyond the gate to each side, and back. */
const ROOM = { beside: 6, above: 6, deep: 190 } as const;

/** The panes in the upper row of a gate, where that is. */
function panesOf({ left, right }: Opening, top: number, row: number): Opening[] {
    const pane = (right - left - 8) / GATE.panes;
    return Array.from({ length: GATE.panes }, (_, index) => {
        const from = left + 7 + index * pane;
        return { left: from, right: from + pane - 6, top: top - 4, bottom: top - row + 6 };
    });
}

/** The walls and the roof of the garage. */
export const garagePart = partOf(
    'garage',
    function* putGarage(
        kit: Kit,
        at: Rect,
        depth: number,
        snow: boolean,
        colors: Pick<Colors, 'wallGarage' | 'roof' | 'frame' | 'base'>,
    ) {
        const whole = openingOf(at);
        const { left, right, top } = whole;
        const middle = (left + right) / 2;
        const gate = openingOf(gateIn(at));
        kit.wall(outlineOf(whole), [gate], { front: depth, thick: 12 }, colors.wallGarage, { of: 'plaster' });
        kit.box([12, top, DEEP], [right - 6, top / 2, depth - DEEP / 2], colors.wallGarage, { of: 'plaster', soft: 0 });
        kit.box([right - left, top, 6], [middle, top / 2, depth - DEEP], colors.wallGarage, { of: 'plaster', soft: 0 });
        yield;
        kit.box([right - left + 14, 10, DEEP + 16], [middle + 3, top + 5, depth - DEEP / 2 + 4], colors.roof, {
            of: 'satin',
            soft: 1.6,
        });
        if (snow) {
            kit.put(
                blanket([right - left + 24, DEEP + 26, 14], 5, 1.7),
                [middle + 3, top + 9.4, depth - DEEP / 2 + 4],
                SNOW,
                { of: 'snow' },
            );
        }
        // The rim of the opening.
        const rim = { of: 'satin', soft: 0.6 } as const;
        for (const x of [gate.left - 1.5, gate.right + 1.5]) {
            kit.box([3, gate.top, 4], [x, gate.top / 2, depth], colors.frame, rim);
        }
        kit.box(
            [gate.right - gate.left + 6, 3, 4],
            [(gate.left + gate.right) / 2, gate.top + 1.5, depth],
            colors.frame,
            rim,
        );
    },
);

/** The car, seen from behind, as the drawing has it. */
function putCar(kit: Kit, { left, right }: Opening, back: number, light: RoomLight, bright: number): void {
    const middle = (left + right) / 2;
    const wide = right - left - 26;
    const how = { of: 'shining', soft: 3 } as const;
    const paint = light('#9c3030', bright);
    kit.box([wide, 21, 118], [middle, 18.5, back - 59], paint, how);
    kit.box([wide - 14, 19, 62], [middle, 37, back - 42], paint, { ...how, soft: 5 });
    kit.box([wide - 22, 12, 1.4], [middle, 37.6, back - 10.6], light('#3d5b7a', bright), { of: 'shining', soft: 0.5 });
    kit.box([wide + 2, 6, 4], [middle, 11, back + 1], light('#3a3f48', bright), { of: 'shining', soft: 1.6 });
    kit.box([20, 6, 1], [middle, 18, back + 0.6], light('#e4e2da', bright), { of: 'shining', soft: 0.3 });
    for (const side of [-1, 1]) {
        kit.box([11, 6, 1.6], [middle + side * (wide / 2 - 7), 24, back + 0.4], light('#e0503a', bright), {
            of: 'shining',
            soft: 0.8,
        });
        kit.box([12, 13, 24], [middle + side * (wide / 2 - 8), 6.5, back - 22], light('#23262b'), how);
    }
}

/** What is to be seen under a gate that is not closed. */
function putGarageRoom(kit: Kit, gate: Opening, front: number, isLit: boolean, glass: Glass): void {
    const { left, right, bottom, top } = gate;
    const middle = (left + right) / 2;
    const light = roomLight(isLit, [middle, top - 4, front - 40], 74, glass, front);
    const { beside, above, deep } = ROOM;
    // Its floor is a step above the ground, or grass and snow would be seen on it.
    const shell = { left: left - beside, right: right + beside, bottom: bottom + 1.2, top: top + above, front, deep };
    putShell(kit, shell, light, { wall: '#d9cdb8', floor: '#8f8a80' });
    // In the dark it is lighter than it would be: that there is a car is how an open garage is told.
    putCar(kit, gate, front - 26, light, isLit ? 0.9 : 10 / glass.dim ** 0.9);
}

/**
 * The lamp of the garage, as its light falls out: through the panes, or under the gate.
 *
 * @param garage - The front of the garage.
 * @param depth - Its depth.
 * @param open - How open the gate is.
 * @returns It.
 */
export function lampInGarage(garage: Rect, depth: number, open: WindowState['open']): Lamp {
    const { left, right, bottom, top } = openingOf(gateIn(garage));
    const high = top - bottom;
    const opening = { left: left + 7, right: right - 7, bottom: top - high / GATE.rows + 6, top: top - 4 };
    return {
        opening: open === 'closed' ? opening : { left, right, bottom, top: bottom + high * GATE_RAISED[open] },
        depth: depth + GATE_BACK,
        from: [(left + right) / 2, top + 20, depth - 80],
        panes: open === 'closed' ? GATE.panes : 1,
    };
}

/** The gate, its light, and how far it is pushed up. */
export const gatePart = partOf(
    'gate',
    function* putGate(
        kit: Kit,
        garage: Rect,
        depth: number,
        { isLit, open }: WindowState,
        glass: Glass,
        colors: Pick<Colors, 'gate' | 'roof'>,
    ) {
        const gate = openingOf(gateIn(garage));
        const { left, right, bottom, top } = gate;
        const [middle, width] = [(left + right) / 2, right - left];
        const row = (top - bottom) / GATE.rows;
        const front = depth + GATE_BACK;
        const raised = (top - bottom) * GATE_RAISED[open];
        const upper = top + raised;
        const panes = raised ? [] : panesOf(gate, top, row);
        if (raised) {
            putGarageRoom(kit, gate, front - 6, isLit, glass);
            yield;
        }
        for (let index = 0; index < GATE.rows; index++) {
            const field = {
                left: left + 0.5,
                right: right - 0.5,
                // What is pushed up beyond the opening lies under the ceiling.
                top: Math.min(top, upper - index * row - 0.8),
                bottom: upper - (index + 1) * row + 0.8,
            };
            const high = field.top - field.bottom;
            if (high < 1) {
                continue;
            }
            kit.wall(outlineOf(field), index ? [] : panes, { front, thick: 4 }, colors.gate, { of: 'satin' });
            if (index && high > 10) {
                // The field is pressed into the sheet.
                const pressed = [width - 12, high - 7.4, 1.6] as const;
                kit.box(pressed, [middle, (field.top + field.bottom) / 2, front + 0.4], colors.gate, {
                    of: 'satin',
                    soft: 0.7,
                });
            }
        }
        const lower = bottom + raised;
        kit.box([width, top - lower, 1], [middle, (top + lower) / 2, front - 5], colors.roof, { soft: 0 });
        kit.box([14, 2.4, 3], [middle, lower + row * 0.5, front + 2.4], '#6d7680', { of: 'metal', soft: 0.9 });
        yield;
        for (const pane of panes) {
            const [wide, high] = [pane.right - pane.left, pane.top - pane.bottom];
            const [x, y] = [(pane.left + pane.right) / 2, (pane.top + pane.bottom) / 2];
            const [warm, dark] = [toneOf('#ffc268'), times(toneOf('#33475c'), glass.dim)];
            kit.put(
                shape('sheet', wide, high, 6, 4),
                [x, y, front - 4],
                at => {
                    const out = Math.hypot((at.x - x) / wide, (at.y - y) / high);
                    return isLit ? times(warm, 1.45 - out) : dark;
                },
                { of: 'shining' },
            );
            putPane(kit, pane, front - 2, isLit ? 'lit' : 'dark', glass);
        }
    },
);
