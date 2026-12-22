/**
 * The garage beside the house with its gate, as the drawing has it (`GarageGate`): its light shows in the panes of the
 * upper row.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/garage
 */
import type { Rect } from '../../../drawing/places';
import type { Kit } from '../kit/Kit';
import { openingOf, outlineOf, type Opening } from '../kit/outlines';
import { shape } from '../kit/shapes';
import { toneOf } from '../kit/tones';
import type { Colors } from '../look/colors';
import { partOf } from '../scenes/scene';
import { putPane } from './window';

const DEEP = 250;

/** The gate in the front: what stays beside and above it, and what it is made of. */
const GATE = { jamb: 16, lintel: 28, rows: 4, panes: 4, back: -7 } as const;

/** The gate of a garage. */
const gateOf = ({ x, y, width, height }: Rect): Opening =>
    openingOf({ x: x + GATE.jamb, y: y + GATE.lintel, width: width - 2 * GATE.jamb, height: height - GATE.lintel });

/** The panes in the upper row of a gate. */
function panesOf({ left, right, top, bottom }: Opening): Opening[] {
    const row = (top - bottom) / GATE.rows;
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
        colors: Pick<Colors, 'wallGarage' | 'roof' | 'frame' | 'base'>,
    ) {
        const whole = openingOf(at);
        const { left, right, top } = whole;
        const middle = (left + right) / 2;
        const gate = gateOf(at);
        kit.wall(outlineOf(whole), [gate], { front: depth, thick: 12 }, colors.wallGarage, { of: 'plaster' });
        kit.box([12, top, DEEP], [right - 6, top / 2, depth - DEEP / 2], colors.wallGarage, { of: 'plaster', soft: 0 });
        kit.box([right - left, top, 6], [middle, top / 2, depth - DEEP], colors.wallGarage, { of: 'plaster', soft: 0 });
        yield;
        kit.box([right - left + 14, 10, DEEP + 16], [middle + 3, top + 5, depth - DEEP / 2 + 4], colors.roof, {
            of: 'satin',
            soft: 1.6,
        });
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

/** The gate when it is closed. */
export const gatePart = partOf(
    'gate',
    function* putGate(kit: Kit, garage: Rect, depth: number, isLit: boolean, colors: Pick<Colors, 'gate' | 'roof'>) {
        const gate = gateOf(garage);
        const { left, right, bottom, top } = gate;
        const row = (top - bottom) / GATE.rows;
        const front = depth + GATE.back;
        const panes = panesOf(gate);
        for (let index = 0; index < GATE.rows; index++) {
            const field = {
                left: left + 0.5,
                right: right - 0.5,
                top: top - index * row - 0.8,
                bottom: top - (index + 1) * row + 0.8,
            };
            kit.wall(outlineOf(field), index ? [] : panes, { front, thick: 4 }, colors.gate, { of: 'satin' });
            if (index) {
                // The field is pressed into the sheet.
                kit.box(
                    [right - left - 12, row - 9, 1.6],
                    [(left + right) / 2, (field.top + field.bottom) / 2, front + 0.4],
                    colors.gate,
                    {
                        of: 'satin',
                        soft: 0.7,
                    },
                );
            }
        }
        kit.box([right - left, top, 1], [(left + right) / 2, top / 2, front - 5], colors.roof, { soft: 0 });
        kit.box([14, 2.4, 3], [(left + right) / 2, row * 0.5, front + 2.4], '#6d7680', { of: 'metal', soft: 0.9 });
        yield;
        for (const pane of panes) {
            const [width, height] = [pane.right - pane.left, pane.top - pane.bottom];
            const [x, y] = [(pane.left + pane.right) / 2, (pane.top + pane.bottom) / 2];
            const [warm, dark] = [toneOf('#ffc268'), toneOf('#33475c')];
            kit.put(
                shape('sheet', width, height, 6, 4),
                [x, y, front - 4],
                at => {
                    const out = Math.hypot((at.x - x) / width, (at.y - y) / height);
                    const bright = isLit ? 1.45 - out : 1;
                    const [red, green, blue] = isLit ? warm : dark;
                    return [red * bright, green * bright, blue * bright];
                },
                { of: 'shining' },
            );
            putPane(kit, pane, front - 2, isLit);
        }
    },
);
