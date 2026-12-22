import { describe, expect, it } from 'vitest';

import type { Steps } from './pictureOrder';
import { inSlices } from './slices';

/** A clock that goes on by itself with every step of the work. */
function clockwork(each: number): { now: () => number; steps: (count: number, book?: string[]) => Steps<string> } {
    let time = 0;
    return {
        now: () => time,
        *steps(count, book = []) {
            try {
                for (let step = 0; step < count; step++) {
                    time += each;
                    book.push(`step ${step}`);
                    yield;
                }
                return 'done';
            } finally {
                book.push('left');
            }
        },
    };
}

describe('work in slices', () => {
    it('lets the page have its turn whenever a slice is full', async () => {
        const { now, steps } = clockwork(5);
        let turns = 0;
        const pause = (): Promise<void> => Promise.resolve(void turns++);
        expect(await inSlices(steps(9), new AbortController().signal, { now, pause, slice: 12 })).toBe('done');
        // One before it begins; and three steps of 5 ms fill a slice of 12.
        expect(turns).toBe(4);
    });

    it('leaves the work where it is given up, and lets it tidy up', async () => {
        const { now, steps } = clockwork(20);
        const given = new AbortController();
        const book: string[] = [];
        const pause = (): Promise<void> => Promise.resolve(book.length ? given.abort() : undefined);
        expect(await inSlices(steps(9, book), given.signal, { now, pause, slice: 12 })).toBeUndefined();
        expect(book).toEqual(['step 0', 'left']);
    });

    it('waits where the work has to, without going on or keeping the page from its turn', async () => {
        let arrive = (): void => undefined;
        const there = new Promise<void>(resolve => {
            arrive = resolve;
        });
        const book: string[] = [];
        function* waiting(): Steps<string> {
            yield there;
            book.push('went on');
            return 'done';
        }
        const slicing = { now: () => 0, pause: () => Promise.resolve(), slice: 12 };
        const work = inSlices(waiting(), new AbortController().signal, slicing);
        await new Promise(resolve => setTimeout(resolve));
        expect(book).toEqual([]);
        arrive();
        expect(await work).toBe('done');
    });

    it('does not go on after a wait where it was given up meanwhile', async () => {
        const given = new AbortController();
        const book: string[] = [];
        function* waiting(): Steps<string> {
            yield Promise.resolve(given.abort());
            book.push('went on');
            return 'done';
        }
        expect(await inSlices(waiting(), given.signal)).toBeUndefined();
        expect(book).toEqual([]);
    });
});
