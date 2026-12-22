/** The workshop with a darkroom that exposes nothing: what becomes of a picture that is made of two. */
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { PictureOrder, Steps } from '../studio/pictureOrder';
import { EFFORTS } from '../studio/effort';
import { openWorkshop } from './workshop';

/** Writes no picture: the browser has no memory left for it. */
const brokenCanvas = { toBlob: (done: (image: Blob | null) => void) => void setTimeout(() => done(null)) };

vi.mock('./darkroom', () => ({
    Darkroom: function Darkroom() {
        return { canvas: brokenCanvas, *expose(): Steps<undefined> {}, dispose: () => undefined };
    },
}));

/** A garden whose mower drives: a picture of its own over that of the garden. */
const MOWING: PictureOrder = {
    scene: {
        kind: 'roomOutdoors',
        place: 'bed',
        mower: 'mowing',
        outside: { phase: 'day', sun: 0.5, clouds: 'none', snow: false, christmas: false },
    },
    cutout: { x: 0, y: 0, width: 100, height: 50 },
    pixels: { width: 100, height: 50 },
};

const unheard: unknown[] = [];
const hear = (reason: unknown): void => void unheard.push(reason);

afterEach(() => void process.off('unhandledRejection', hear));

describe('a picture that can not be written', () => {
    it('is no surprise to the page while the workshop is still busy with what moves in it', async () => {
        process.on('unhandledRejection', hear);
        const steps = openWorkshop().make(MOWING, EFFORTS[2]);
        const written = vi.spyOn(brokenCanvas, 'toBlob');
        while (!written.mock.calls.length) {
            expect(steps.next().done).toBe(false);
        }
        // The first picture has failed before the second one is even begun.
        await new Promise(resolve => setTimeout(resolve, 20));
        expect(unheard).toEqual([]);

        let last = steps.next();
        while (!last.done) {
            last = steps.next();
        }
        await expect(last.value).rejects.toThrow('could not be written');
    });
});
