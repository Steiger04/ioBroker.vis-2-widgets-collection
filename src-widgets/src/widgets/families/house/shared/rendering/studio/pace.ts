/**
 * How fast the graphics of a device are: how many passes are handed to them at once, and how long a picture will take.
 *
 * @module widgets/families/house/shared/rendering/studio/pace
 * @remarks
 * The graphics chip works behind the page and says nothing. Handed a whole picture, a weak one would hold up everything
 * else that is drawn on the screen; so it gets a few passes and is waited for. How many, follows from how long it took
 * with the last ones. The first ones do not count: with them the chip gets the scene.
 *
 * Waiting takes time of its own, whatever was handed over: a few passes at once take little more than one. So only what is
 * handed over in the same number as now says how long a pass takes; and of that it is the median, so a moment in which the
 * device was busy with something else says nothing. Pure.
 */

/** How long the chip may be busy with what it is handed at once (ms). */
const AT_ONCE = 16;

/** How many times it has to have been waited for before that says anything. */
const ENOUGH = 3;

/** The pace of one picture. */
export class Pace {
    /** What a pass took, with as many at once as now. */
    #took: number[] = [];

    #batch = 1;

    #isFirst = true;

    /** How many passes to hand over next. */
    get batch(): number {
        return this.#batch;
    }

    /**
     * Takes down how long the last ones took.
     *
     * @param passes - How many there were.
     * @param time - How long it took until they were done (ms).
     */
    took(passes: number, time: number): void {
        if (this.#isFirst) {
            this.#isFirst = false;
            return;
        }
        this.#took.push(time / passes);
        if (time < AT_ONCE && passes === this.#batch) {
            this.#handOver(this.#batch * 2);
        } else if (time > AT_ONCE * 2 && this.#batch > 1) {
            this.#handOver(Math.floor(this.#batch / 2));
        }
    }

    /**
     * How long passes take.
     *
     * @param passes - How many.
     * @returns The time (ms); nothing while too little is known.
     */
    timeFor(passes: number): number | undefined {
        if (this.#took.length < ENOUGH) {
            return undefined;
        }
        const sorted = [...this.#took].sort((a, b) => a - b);
        return sorted[Math.floor(sorted.length / 2)] * passes;
    }

    #handOver(batch: number): void {
        this.#batch = batch;
        this.#took = [];
    }
}
