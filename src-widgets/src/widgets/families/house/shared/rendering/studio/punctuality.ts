/**
 * Whether the pictures of a device come in time: whether the next one is there before the one that is seen has to give
 * way to the drawn one.
 *
 * @module widgets/families/house/shared/rendering/studio/punctuality
 * @remarks
 * `Pace` says early that the graphics chip alone takes too long. This looks at the whole way of a picture: a chip can be
 * fast and the processor before it slow. A device that is late with every change would go to and fro between the two kinds
 * of pictures. One that is late once says nothing: it was busy with something else, or almost everything was new in the
 * picture. Pure.
 */
import { TIME_FOR_PICTURE } from './effort';

/** How many of the last pictures are looked at, and how many of them have to be late. */
const LOOKED_AT = { last: 3, late: 2 } as const;

/**
 * How many times too long all the late ones took where no effort is small enough: the least one still takes about half
 * the time of the best, as most of a scene has to be built for any of them.
 */
const HOPELESS = 3;

/** How a device does: always in time, late again and again, or so late that no smaller effort helps. */
export type Verdict = 'fast' | 'slow' | 'hopeless';

/** How a device does with the pictures of one effort. */
export class Punctuality {
    #took: readonly number[] = [];

    /**
     * Takes down how long a picture took.
     *
     * @param time - From its first step until it was written (ms).
     * @returns How the device does; nothing while that is not known.
     */
    took(time: number): Verdict | undefined {
        this.#took = [...this.#took, time].slice(-LOOKED_AT.last);
        const late = this.#took.filter(one => one > TIME_FOR_PICTURE);
        if (late.length >= LOOKED_AT.late) {
            return late.every(one => one > HOPELESS * TIME_FOR_PICTURE) ? 'hopeless' : 'slow';
        }
        return this.#took.length === LOOKED_AT.last && !late.length ? 'fast' : undefined;
    }
}
