/**
 * A chimney of single bricks.
 *
 * @module widgets/families/house/shared/rendering/workshop/parts/chimney
 */
import type { Kit } from '../kit/Kit';
import { blanket, SNOW } from '../kit/snow';
import type { Colors } from '../look/colors';

/** How high a course of bricks is. */
const COURSE = 7.4;

/**
 * Puts a chimney.
 *
 * @param kit - The kit.
 * @param at - Where it stands.
 * @param at.x - Its middle.
 * @param at.z - Its middle.
 * @param at.from - The height it begins at, inside the roof.
 * @param at.courses - How many courses it has.
 * @param snow - Whether snow lies on it.
 * @param colors - Its colours.
 */
export function putChimney(
    kit: Kit,
    {
        x,
        z,
        from,
        courses,
    }: { readonly x: number; readonly z: number; readonly from: number; readonly courses: number },
    snow: boolean,
    colors: Pick<Colors, 'brick' | 'base'>,
): void {
    for (let course = 0; course < courses; course++) {
        const shift = course % 2 ? 2 : -2;
        for (const half of [-1, 1]) {
            for (const row of [-8.5, 8.5]) {
                kit.box(
                    [17 - shift * half, 6.5, 16.4],
                    [x + half * 8.5 + shift / 2, from + course * COURSE, z + row],
                    kit.varied(colors.brick, 0.14),
                    { soft: 0.8 },
                );
            }
        }
    }
    const top = from + courses * COURSE;
    kit.box([32, courses * COURSE, 30], [x, (from + top) / 2 - 4, z], '#c9b8a6', { soft: 0 });
    kit.box([42, 5, 42], [x, top - 1, z], colors.base, { soft: 1.4 });
    kit.rod([6.5, 8], 13, [x, top + 7, z], '#b0603f', { sides: 16 });
    if (snow) {
        kit.put(blanket([44, 44, 10], 3, 4), [x, top + 1.2, z], SNOW, { of: 'snow' });
    }
}
