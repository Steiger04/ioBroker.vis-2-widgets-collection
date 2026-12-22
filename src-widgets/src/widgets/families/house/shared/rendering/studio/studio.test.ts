import { describe, expect, it, vi } from 'vitest';

import type { PictureOrder, Refusal, StudioAnswer, Workshop } from './pictureOrder';
import { createStudio } from './studio';

/** An order for a picture; the sun tells one from another. */
const order = (sun: number): PictureOrder => ({
    scene: {
        kind: 'house',
        building: 'house',
        outside: { phase: 'day', sun, clouds: 'none', snow: false, christmas: false },
        places: [],
    },
    cutout: { x: 0, y: 0, width: 10, height: 10 },
    pixels: { width: 10, height: 10 },
});

/** A workshop that writes the sun of an order into its picture and keeps a book of what it does. */
function fakeWorkshop(steps = 1): { book: string[]; workshop: Workshop } {
    const book: string[] = [];
    return {
        book,
        workshop: {
            *make({ scene }) {
                book.push(`begin ${scene.outside.sun}`);
                for (let step = 0; step < steps; step++) {
                    yield;
                }
                book.push(`done ${scene.outside.sun}`);
                return Promise.resolve({ image: new Blob([String(scene.outside.sun)]) });
            },
            close: () => void book.push('close'),
        },
    };
}

const never = new AbortController().signal;
const shown = async (answer: StudioAnswer | undefined): Promise<string> =>
    answer && 'picture' in answer ? answer.picture.image.text() : JSON.stringify(answer);

describe('the Studio', () => {
    it('looks at the graphics and loads its workshop only for the first picture, and only once', async () => {
        const { workshop } = fakeWorkshop();
        const check = vi.fn(() => undefined);
        const open = vi.fn(() => Promise.resolve(workshop));
        const studio = createStudio({ check, open });
        expect(check).not.toHaveBeenCalled();
        expect(open).not.toHaveBeenCalled();

        expect(await shown(await studio.picture(order(1), never))).toBe('1');
        expect(await shown(await studio.picture(order(2), never))).toBe('2');
        expect(check).toHaveBeenCalledTimes(1);
        expect(open).toHaveBeenCalledTimes(1);
    });

    it.each<Refusal>(['noWebGl', 'noGpu'])('loads nothing where the graphics say %s', async refusal => {
        const open = vi.fn(() => Promise.resolve(fakeWorkshop().workshop));
        const studio = createStudio({ check: () => refusal, open });
        expect(await studio.picture(order(1), never)).toEqual({ refused: refusal });
        expect(open).not.toHaveBeenCalled();
    });

    it('says that the workshop could not be loaded, and tries again with the next order', async () => {
        const { workshop } = fakeWorkshop();
        const open = vi.fn(() => Promise.resolve(workshop)).mockRejectedValueOnce(new Error('offline'));
        const studio = createStudio({ check: () => undefined, open });
        expect(await studio.picture(order(1), never)).toEqual({ refused: 'notLoaded' });
        expect(await shown(await studio.picture(order(1), never))).toBe('1');
    });

    it('makes one picture after the other', async () => {
        const { book, workshop } = fakeWorkshop(3);
        const studio = createStudio({ check: () => undefined, open: () => Promise.resolve(workshop) });
        await Promise.all([studio.picture(order(1), never), studio.picture(order(2), never)]);
        expect(book).toEqual(['begin 1', 'done 1', 'begin 2', 'done 2']);
    });

    it('does not begin a picture nobody waits for any more', async () => {
        const { book, workshop } = fakeWorkshop();
        const studio = createStudio({ check: () => undefined, open: () => Promise.resolve(workshop) });
        const given = new AbortController();
        const up = studio.picture(order(1), given.signal);
        const wanted = studio.picture(order(2), never);
        given.abort();
        expect(await up).toBeUndefined();
        expect(await shown(await wanted)).toBe('2');
        expect(book).toEqual(['begin 2', 'done 2']);
    });

    it('gives the same picture again without making it', async () => {
        const { book, workshop } = fakeWorkshop();
        const studio = createStudio({ check: () => undefined, open: () => Promise.resolve(workshop) });
        await studio.picture(order(1), never);
        await studio.picture(order(2), never);
        expect(await shown(await studio.picture(order(1), never))).toBe('1');
        expect(book.filter(entry => entry === 'begin 1')).toHaveLength(1);
    });

    it('opens a new workshop once where a picture fails, as after a lost graphics context', async () => {
        const broken = fakeWorkshop();
        const lost: Workshop = {
            // eslint-disable-next-line require-yield -- it fails before its first step
            *make() {
                throw new Error('context lost');
            },
            close: () => void broken.book.push('close'),
        };
        const { workshop } = fakeWorkshop();
        const open = vi.fn(() => Promise.resolve(workshop)).mockResolvedValueOnce(lost);
        const studio = createStudio({ check: () => undefined, open });
        expect(await shown(await studio.picture(order(1), never))).toBe('1');
        expect(broken.book).toEqual(['close']);
        expect(open).toHaveBeenCalledTimes(2);
    });

    it('says so where it fails again', async () => {
        const { workshop } = fakeWorkshop();
        const lost: Workshop = {
            ...workshop,
            // eslint-disable-next-line require-yield -- it fails after its last step
            *make() {
                return Promise.reject(new Error('no picture'));
            },
        };
        const open = vi.fn(() => Promise.resolve(lost));
        const studio = createStudio({ check: () => undefined, open });
        expect(await studio.picture(order(1), never)).toEqual({ refused: 'failed' });
        expect(open).toHaveBeenCalledTimes(2);
    });
});
