import {
    Box2,
    Box3,
    InstancedMesh,
    Matrix4,
    Mesh,
    PerspectiveCamera,
    Vector2,
    Vector3,
    type BufferAttribute,
    type Object3D,
} from 'three';
import { describe, expect, it } from 'vitest';

import { drawnHouse, LEAST_UNIT_WITH_NAMES } from '../drawing/pictureLayout';
import type { LabelSlot, Rect } from '../drawing/places';
import { renderedHouseLayout } from './houseInSpace';
import type { PlaceDescription } from '../drawing/pictureDescription';
import type { HouseScene } from './renderable';
import type { Steps } from './studio/pictureOrder';
import { Kit } from './workshop/kit/Kit';
import { Surfaces } from './workshop/kit/surfaces';
import { sceneOf } from './workshop/scenes';

const nothingOutside = (): boolean => false;
const { plan } = drawnHouse('house', false, nothingOutside);
const layout = renderedHouseLayout('house', nothingOutside);

const sceneWith = (changed?: string, what: Omit<PlaceDescription, 'id'> = { light: 'on' }): HouseScene => ({
    kind: 'house',
    building: 'house',
    outside: { phase: 'day', christmas: false, clouds: 'none', snow: false },
    places: plan.places.map(({ id }) => ({ id, ...(id === changed ? what : {}) })),
});

/** Goes through all steps. */
function drain<Result>(steps: Steps<Result>): Result {
    for (;;) {
        const { done, value } = steps.next();
        if (done) {
            return value;
        }
    }
}

/** What a report of a place changes in the scene, which is the place itself, as it is built. */
function builtPlace(id: string, what?: Omit<PlaceDescription, 'id'>): Object3D {
    const others = new Set(sceneOf(sceneWith()).parts.map(({ key }) => key));
    const own = sceneOf(sceneWith(id, what)).parts.filter(({ key }) => !others.has(key));
    expect(own).toHaveLength(1);
    const kit = new Kit(new Surfaces(), 1);
    drain(own[0].build(kit));
    return drain(kit.finish());
}

/** Goes through the corners of a part, where they stand in the scene. */
function corners(part: Object3D, visit: (at: Vector3) => unknown): void {
    part.updateMatrixWorld(true);
    part.traverse(one => {
        if (!(one instanceof Mesh)) {
            return;
        }
        const positions = one.geometry.getAttribute('position') as BufferAttribute;
        const copies = one instanceof InstancedMesh ? one.count : 1;
        for (let copy = 0; copy < copies; copy++) {
            const place = new Matrix4();
            if (one instanceof InstancedMesh) {
                one.getMatrixAt(copy, place);
            }
            for (let index = 0; index < positions.count; index++) {
                visit(
                    new Vector3()
                        .fromBufferAttribute(positions, index)
                        .applyMatrix4(place)
                        .applyMatrix4(one.matrixWorld),
                );
            }
        }
    });
}

/** Where the eye sees a part on the plane of the picture; what lies behind the wall is hidden by it. */
function seen(part: Object3D, behind: number): Rect {
    const { eye } = sceneOf(sceneWith());
    // A camera of three with a field of 90°, so its picture at the plane is twice as wide as the eye is away.
    const camera = new PerspectiveCamera(90, 1, 1, 9000);
    camera.position.set(eye.x, eye.up, eye.away);
    camera.updateMatrixWorld();
    const box = new Box2();
    corners(part, at => {
        if (at.z > behind) {
            at.project(camera);
            box.expandByPoint(new Vector2(eye.x + at.x * eye.away, -(eye.up + at.y * eye.away)));
        }
    });
    const { min, max } = box;
    return { x: min.x, y: min.y, width: max.x - min.x, height: max.y - min.y };
}

const holds = (area: Rect, { x, y }: { x: number; y: number }): boolean =>
    x > area.x && x < area.x + area.width && y > area.y && y < area.y + area.height;
const middleOf = ({ x, y, width, height }: Rect): { x: number; y: number } => ({
    x: x + width / 2,
    y: y + height / 2,
});

describe('the places in the gerechnetes Bild of the house', () => {
    it('are those of the gezeichnetes Bild', () => {
        expect([...layout.places.keys()]).toEqual(plan.places.map(({ id }) => id));
    });

    it.each(plan.places.map(({ id }) => id))('take the tap on %s where it is seen', id => {
        const at = seen(builtPlace(id), id === 'garage' ? -60 : -1);
        const { x, y } = middleOf(at);
        const hit = [...layout.places.values()].filter(({ tap }) => holds(tap, { x, y })).map(place => place.id);
        expect(hit).toEqual([id]);
        // Not only its middle: a quarter of it to every side takes the tap as well.
        for (const [across, down] of [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
        ]) {
            const point = { x: x + (across * at.width) / 4, y: y + (down * at.height) / 4 };
            expect(holds(layout.places.get(id)!.tap, point)).toBe(true);
        }
    });

    it('have rooms that do not reach behind the window of another: its lamp would be seen there', () => {
        const rooms = plan.places
            .filter(({ id }) => id !== 'garage')
            .map(({ id }) => {
                const box = new Box3();
                corners(builtPlace(id), at => at.z < -20 && box.expandByPoint(at));
                return { id, box: new Box2(new Vector2(box.min.x, box.min.y), new Vector2(box.max.x, box.max.y)) };
            });
        const meeting = rooms.flatMap((one, index) =>
            rooms.slice(index + 1).flatMap(other => {
                const { x, y } = one.box.clone().intersect(other.box).getSize(new Vector2());
                return x > 0.1 && y > 0.1 ? [`${one.id} ${other.id}`] : [];
            }),
        );
        expect(meeting).toEqual([]);
    });

    it.each(['open', 'tilted'] as const)('are not hidden by the window of another that is %s', window => {
        const area = ({ width, height }: Rect): number => Math.max(0, width) * Math.max(0, height);
        const hidden = plan.places.flatMap(({ id }) => {
            // What stands off the wall.
            const { x, y, width, height } = seen(builtPlace(id, { window }), id === 'garage' ? -30 : 8);
            return [...layout.places.values()].flatMap(({ id: other, at }) => {
                const left = Math.max(x, at.x);
                const top = Math.max(y, at.y);
                const common = {
                    x: left,
                    y: top,
                    width: Math.min(x + width, at.x + at.width) - left,
                    height: Math.min(y + height, at.y + at.height) - top,
                };
                return other !== id && area(common) > area(at) / 6 ? [`${id} hides ${other}`] : [];
            });
        });
        expect(hidden).toEqual([]);
    });

    it('have names that do not meet, however long they are', () => {
        // A line of 11 px, the least size of a name, at the least unit that shows the names of all rooms.
        const height = (11 * 1.5) / LEAST_UNIT_WITH_NAMES;
        const meet = (a: LabelSlot, b: LabelSlot): boolean =>
            Math.abs(a.x - b.x) < (a.width + b.width) / 2 && Math.abs(a.y - b.y) < height;
        const slots = [...[...layout.places.values()].map(({ label }) => label), layout.doorLabel];
        const meeting = slots.flatMap((one, index) => slots.slice(index + 1).filter(other => meet(one, other)));
        expect(meeting).toEqual([]);
    });

    it('stay the same object for the same house, so nothing over the picture is drawn anew', () => {
        expect(renderedHouseLayout('house', nothingOutside)).toBe(layout);
    });

    it('stand in a house that is as large as the drawn one', () => {
        expect(layout.view).toEqual(plan.view);
    });
});
