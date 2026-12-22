import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { browserMemory } from '@/testing/studioStandIn';
import { DeviceFindings } from './deviceFindings';
import { EFFORTS, type Effort } from './effort';
import type { GraphicsRefusal, PictureOrder, Refusal, Setback, StudioAnswer, Workshop } from './pictureOrder';
import { createStudio, IDLE, type Studio, type StudioParts } from './studio';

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

/** What comes of a picture that is made at an effort: it is finished, comes to nothing or throws. */
type Outcome = (effort: number, order: PictureOrder) => Setback | undefined;

/** A workshop that writes the sun of an order into its picture and keeps a book of what it does. */
function fakeWorkshop(steps = 1, outcome: Outcome = () => undefined): { book: string[]; workshop: Workshop } {
    const book: string[] = [];
    return {
        book,
        workshop: {
            *make(order, effort: Effort) {
                const { sun } = order.scene.outside;
                book.push(`begin ${sun}`);
                for (let step = 0; step < steps; step++) {
                    yield;
                }
                const setback = outcome(EFFORTS.indexOf(effort), order);
                book.push(`${setback ?? 'done'} ${sun}`);
                return setback ?? Promise.resolve({ image: new Blob([String(sun)]) });
            },
            rest: () => void book.push('rest'),
            close: () => void book.push('close'),
        },
    };
}

/** A Studio on a good device, but for what is said. */
const studioWith = (workshop: Workshop, parts: Partial<StudioParts> = {}): Studio =>
    createStudio({
        check: () => Promise.resolve(undefined),
        load: () => Promise.resolve(() => workshop),
        findings: new DeviceFindings(browserMemory),
        ...parts,
    });

const never = new AbortController().signal;
const shown = async (answer: StudioAnswer | undefined): Promise<string> =>
    answer && 'picture' in answer ? answer.picture.image.text() : JSON.stringify(answer);

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] }));
afterEach(() => void vi.useRealTimers());

describe('the Studio', () => {
    it('looks at the graphics and loads its workshop only for the first picture, and only once', async () => {
        const { workshop } = fakeWorkshop();
        const check = vi.fn(() => Promise.resolve(undefined));
        const load = vi.fn(() => Promise.resolve(() => workshop));
        const studio = studioWith(workshop, { check, load });
        expect(check).not.toHaveBeenCalled();
        expect(load).not.toHaveBeenCalled();

        expect(await shown(await studio.picture(order(1), never))).toBe('1');
        expect(await shown(await studio.picture(order(2), never))).toBe('2');
        expect(check).toHaveBeenCalledTimes(1);
        expect(load).toHaveBeenCalledTimes(1);
    });

    it.each<GraphicsRefusal>(['noWebGl', 'noGpu'])('loads nothing where the graphics say %s', async refusal => {
        const { workshop } = fakeWorkshop();
        const load = vi.fn(() => Promise.resolve(() => workshop));
        const studio = studioWith(workshop, { check: () => Promise.resolve(refusal), load });
        expect(await studio.picture(order(1), never)).toEqual({ refused: refusal });
        expect(studio.refusal()).toBe(refusal);
        expect(load).not.toHaveBeenCalled();
    });

    it.each<GraphicsRefusal>(['noWebGl', 'noGpu'])(
        'does not even look again when the page is loaded anew: %s',
        async refusal => {
            const memory = browserMemory();
            const { workshop } = fakeWorkshop();
            const check = vi.fn(() => Promise.resolve(refusal));
            const parts = (): Partial<StudioParts> => ({ check, findings: new DeviceFindings(() => memory) });
            await studioWith(workshop, parts()).picture(order(1), never);
            const next = studioWith(workshop, parts());
            expect(next.refusal()).toBe(refusal);
            expect(await next.picture(order(1), never)).toEqual({ refused: refusal });
            expect(check).toHaveBeenCalledTimes(1);
        },
    );

    it('can be told to look at the graphics alone: it says what is wrong with them and loads nothing', async () => {
        const { workshop } = fakeWorkshop();
        const load = vi.fn(() => Promise.resolve(() => workshop));
        const check = vi.fn((): Promise<GraphicsRefusal | undefined> => Promise.resolve('noGpu'));
        const studio = studioWith(workshop, { check, load });
        await studio.look();
        await studio.look();
        expect(studio.refusal()).toBe('noGpu');
        expect(check).toHaveBeenCalledTimes(1);

        check.mockResolvedValue(undefined);
        studio.tryAgain();
        await studio.look();
        expect(studio.refusal()).toBeUndefined();
        expect(load).not.toHaveBeenCalled();
        expect(await shown(await studio.picture(order(1), never))).toBe('1');
        expect(check).toHaveBeenCalledTimes(2);
    });

    it('says that the workshop could not be loaded, and tries again with the next order', async () => {
        const { workshop } = fakeWorkshop();
        const load = vi.fn(() => Promise.resolve(() => workshop)).mockRejectedValueOnce(new Error('offline'));
        const studio = studioWith(workshop, { load });
        expect(await studio.picture(order(1), never)).toEqual({ refused: 'notLoaded' });
        expect(studio.refusal()).toBe('notLoaded');
        expect(await shown(await studio.picture(order(1), never))).toBe('1');
        expect(studio.refusal()).toBeUndefined();
    });

    it('makes one picture after the other', async () => {
        const { book, workshop } = fakeWorkshop(3);
        const studio = studioWith(workshop);
        await Promise.all([studio.picture(order(1), never), studio.picture(order(2), never)]);
        expect(book).toEqual(['begin 1', 'done 1', 'begin 2', 'done 2']);
    });

    it('does not begin a picture nobody waits for any more', async () => {
        const { book, workshop } = fakeWorkshop();
        const studio = studioWith(workshop);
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
        const studio = studioWith(workshop);
        await studio.picture(order(1), never);
        await studio.picture(order(2), never);
        expect(await shown(await studio.picture(order(1), never))).toBe('1');
        expect(book.filter(entry => entry === 'begin 1')).toHaveLength(1);
    });

    it('gives the graphics chip back after a while without work, and takes it again', async () => {
        const { book, workshop } = fakeWorkshop();
        const studio = studioWith(workshop);
        await studio.picture(order(1), never);
        vi.advanceTimersByTime(IDLE - 1);
        await studio.picture(order(2), never);
        vi.advanceTimersByTime(IDLE - 1);
        expect(book).not.toContain('rest');
        vi.advanceTimersByTime(1);
        expect(book.pop()).toBe('rest');
        vi.advanceTimersByTime(10 * IDLE);
        expect(book).not.toContain('rest');
        expect(await shown(await studio.picture(order(3), never))).toBe('3');
    });
});

describe('a picture that fails', () => {
    it('is made anew once where the graphics context is lost; what was built is kept', async () => {
        const outcomes: (Setback | undefined)[] = ['contextLost', undefined];
        const { book, workshop } = fakeWorkshop(1, () => outcomes.shift());
        const studio = studioWith(workshop);
        expect(await shown(await studio.picture(order(1), never))).toBe('1');
        expect(book).toEqual(['begin 1', 'contextLost 1', 'rest', 'begin 1', 'done 1']);
        expect(studio.refusal()).toBeUndefined();
    });

    it('gets a new workshop once where something breaks', async () => {
        const broken = fakeWorkshop(1, () => {
            throw new Error('broken');
        });
        const { workshop } = fakeWorkshop();
        const open = vi.fn(() => workshop).mockReturnValueOnce(broken.workshop);
        const studio = studioWith(workshop, { load: () => Promise.resolve(open) });
        expect(await shown(await studio.picture(order(1), never))).toBe('1');
        expect(broken.book.pop()).toBe('close');
        expect(open).toHaveBeenCalledTimes(2);
        expect(studio.refusal()).toBeUndefined();
    });

    it('is not tried for an hour where the graphics context is lost again', async () => {
        vi.setSystemTime(0);
        let isBad = true;
        const { book, workshop } = fakeWorkshop(1, () => (isBad ? 'contextLost' : undefined));
        const studio = studioWith(workshop);
        expect(await studio.picture(order(1), never)).toEqual({ refused: 'contextLost' });
        expect(book).toEqual(['begin 1', 'contextLost 1', 'rest', 'begin 1', 'contextLost 1', 'rest']);
        isBad = false;
        expect(await studio.picture(order(2), never)).toEqual({ refused: 'contextLost' });
        vi.setSystemTime(3_600_000);
        expect(await shown(await studio.picture(order(2), never))).toBe('2');
        expect(studio.refusal()).toBeUndefined();
    });

    it('says nothing of other pictures where it is broken itself', async () => {
        const { workshop } = fakeWorkshop(1, (_, { scene }) => {
            if (scene.outside.sun === 1) {
                throw new Error('broken');
            }
            return undefined;
        });
        const studio = studioWith(workshop);
        expect(await studio.picture(order(1), never)).toEqual({ refused: 'failed' });
        expect(await shown(await studio.picture(order(2), never))).toBe('2');
    });

    it('does not hold up the others where there is not even a workshop', async () => {
        const { workshop } = fakeWorkshop();
        const open = vi.fn((): Workshop => {
            throw new Error('no context');
        });
        const studio = studioWith(workshop, { load: () => Promise.resolve(open) });
        expect(await studio.picture(order(1), never)).toEqual({ refused: 'failed' });
        open.mockReturnValue(workshop);
        expect(await shown(await studio.picture(order(1), never))).toBe('1');
    });
});

describe('a workshop that breaks as it gives things back', () => {
    const broken = (): never => {
        throw new Error('broken');
    };

    it.each<[string, Setback | 'broken', Partial<Workshop>, StudioAnswer]>([
        ['the chip after a lost context', 'contextLost', { rest: broken }, { refused: 'contextLost' }],
        ['everything after something broke', 'broken', { close: broken }, { refused: 'failed' }],
    ])('does not hold up the next picture: %s', async (_, outcome, parts, answer) => {
        const bad = fakeWorkshop(1, () => (outcome === 'broken' ? broken() : outcome));
        const { workshop } = fakeWorkshop();
        const open = vi.fn((): Workshop => ({ ...bad.workshop, ...parts }));
        const studio = studioWith(workshop, { load: () => Promise.resolve(open) });
        expect(await studio.picture(order(1), never)).toEqual(answer);
        open.mockReturnValue(workshop);
        studio.tryAgain();
        expect(await shown(await studio.picture(order(2), never))).toBe('2');
    });

    it('is opened anew where that happened while there was nothing to do', async () => {
        const { workshop } = fakeWorkshop();
        const open = vi.fn(() => workshop).mockReturnValueOnce({ ...workshop, rest: broken });
        const studio = studioWith(workshop, { load: () => Promise.resolve(open) });
        await studio.picture(order(1), never);
        vi.advanceTimersByTime(IDLE);
        expect(await shown(await studio.picture(order(2), never))).toBe('2');
        expect(open).toHaveBeenCalledTimes(2);
    });
});

describe('a slow device', () => {
    /** Asks for a picture and lets the moment pass in which the device may come to rest. */
    const patiently = async (studio: Studio): Promise<StudioAnswer | undefined> => {
        let answer: { of: StudioAnswer | undefined } | undefined;
        void studio.picture(order(1), never).then(of => (answer = { of }));
        for (let time = 0; !answer && time < 5000; time += 100) {
            await new Promise(resolve => setImmediate(resolve));
            await vi.advanceTimersByTimeAsync(100);
        }
        return answer?.of;
    };

    it('gets a picture that costs less, and the next ones at once', async () => {
        const efforts: number[] = [];
        const { workshop } = fakeWorkshop(1, effort => {
            efforts.push(effort);
            return effort < 1 ? 'tooSlow' : undefined;
        });
        const studio = studioWith(workshop);
        expect(await shown(await studio.picture(order(1), never))).toBe('1');
        expect(await shown(await studio.picture(order(2), never))).toBe('2');
        expect(efforts).toEqual([0, 1, 1]);
        expect(studio.refusal()).toBeUndefined();
    });

    it('gets none where even the least takes too long; that is remembered beyond the page', async () => {
        const memory = browserMemory();
        const findings = (): DeviceFindings => new DeviceFindings(() => memory);
        const { book, workshop } = fakeWorkshop(1, () => 'tooSlow');
        const studio = studioWith(workshop, { findings: findings() });
        expect(await patiently(studio)).toEqual({ refused: 'tooSlow' });
        // The least once more: the page may just have been busy.
        expect(book.filter(entry => entry === 'begin 1')).toHaveLength(EFFORTS.length + 1);
        // It holds nothing of the graphics chip any more.
        expect(book.pop()).toBe('close');

        const load = vi.fn(() => Promise.resolve(() => workshop));
        const next = studioWith(workshop, { findings: findings(), load });
        expect(next.refusal()).toBe('tooSlow');
        expect(await next.picture(order(1), never)).toEqual({ refused: 'tooSlow' });
        expect(load).not.toHaveBeenCalled();
    });

    it('is none that was only busy while the page was being opened: nobody hears of it', async () => {
        const memory = browserMemory();
        let isBusy = true;
        const { workshop } = fakeWorkshop(1, () => (isBusy ? 'tooSlow' : undefined));
        const studio = studioWith(workshop, { findings: new DeviceFindings(() => memory) });
        const heard = vi.fn();
        studio.subscribe(heard);
        setTimeout(() => (isBusy = false), 1000);
        expect(await shown(await patiently(studio))).toBe('1');
        expect(heard).not.toHaveBeenCalled();
        expect(new DeviceFindings(() => memory).refusal).toBeUndefined();
    });

    it('does not keep the others waiting for a second look nobody waits for any more', async () => {
        const { workshop } = fakeWorkshop(1, (_, { scene }) => (scene.outside.sun === 1 ? 'tooSlow' : undefined));
        const studio = studioWith(workshop);
        const given = new AbortController();
        const up = studio.picture(order(1), given.signal);
        const wanted = studio.picture(order(2), never);
        // The clock stands still, so the rest it has come to does not end by itself.
        while (!vi.getTimerCount()) {
            await new Promise(resolve => setImmediate(resolve));
        }
        given.abort();
        expect(await up).toBeUndefined();
        expect(await shown(await wanted)).toBe('2');
        expect(studio.refusal()).toBeUndefined();
    });

    /** A Studio whose pictures take their time by the clock of the test. */
    interface Taking {
        readonly studio: Studio;
        /** The efforts the pictures were made with. */
        readonly efforts: readonly number[];
        /** Asks for pictures one after the other: the first one (0) is new, the others are to replace the one before. */
        readonly changes: (...suns: number[]) => Promise<string[]>;
        readonly book: string[];
    }

    function studioTaking(
        times: (sun: number, effort: number) => number,
        findings = new DeviceFindings(browserMemory),
    ): Taking {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date', 'performance'] });
        const efforts: number[] = [];
        const { book, workshop } = fakeWorkshop();
        const slow: Workshop = {
            ...workshop,
            *make(given, effort) {
                const { sun = 0 } = given.scene.outside;
                efforts.push(EFFORTS.indexOf(effort));
                yield new Promise(resolve => setTimeout(resolve, times(sun, EFFORTS.indexOf(effort))));
                return yield* workshop.make(given, effort);
            },
        };
        const studio = studioWith(slow, { findings });
        const changes = async (...suns: number[]): Promise<string[]> => {
            const answers: string[] = [];
            for (const sun of suns) {
                let isThere = false;
                const answer = studio.picture(order(sun), never, sun > 0).finally(() => (isThere = true));
                for (let time = 0; !isThere && time < 10_000; time += 50) {
                    await vi.advanceTimersByTimeAsync(50);
                    await new Promise(resolve => setImmediate(resolve));
                }
                answers.push(await shown(await answer));
            }
            return answers;
        };
        return { studio, efforts, changes, book };
    }
    const SLOW = JSON.stringify({ refused: 'tooSlow' });

    it('is one whose changed pictures come too late again and again, whatever it is that takes long', async () => {
        const { studio, efforts, changes } = studioTaking((_, effort) => (effort < 1 ? 1100 : 300));
        expect(await changes(0, 1, 2, 3, 4, 5, 6)).toEqual(['0', '1', '2', '3', '4', '5', '6']);
        expect(efforts).toEqual([0, 0, 0, 1, 1, 1, 1]);
        expect(studio.refusal()).toBeUndefined();
    });

    it('gets none where they come too late at the least effort too, not even one it has made before', async () => {
        const memory = browserMemory();
        const { studio, changes, book } = studioTaking(() => 1100, new DeviceFindings(() => memory));
        const answers = await changes(...Array.from({ length: 12 }, (_, index) => index));
        const first = answers.indexOf(SLOW);
        expect(first).toBeGreaterThan(0);
        expect(answers.slice(first).every(answer => answer === SLOW)).toBe(true);
        expect(studio.refusal()).toBe('tooSlow');
        expect(book.pop()).toBe('close');
        expect(await changes(first - 1)).toEqual([SLOW]);
        expect(new DeviceFindings(() => memory).refusal).toBe('tooSlow');
    });

    it('is not led through all efforts where none can help', async () => {
        const { changes } = studioTaking(() => 4000);
        expect(await changes(0, 1, 2, 3)).toEqual(['0', '1', SLOW, SLOW]);
    });

    it.each<[string, (index: number) => number]>([
        ['the first picture took long', index => (index ? 300 : 3000)],
        ['a single one took long', index => (index === 3 ? 3000 : 300)],
        ['one takes long now and then', index => (index % 3 === 1 ? 1100 : 300)],
    ])('is none where %s', async (_, times) => {
        const { studio, efforts, changes } = studioTaking(times);
        await changes(...Array.from({ length: 12 }, (__, index) => index));
        expect(new Set(efforts)).toEqual(new Set([0]));
        expect(studio.refusal()).toBeUndefined();
    });

    it('is none where the pictures only wait for one another', async () => {
        const { studio, efforts, changes } = studioTaking(() => 400);
        await changes(0);
        for (let round = 0; round < 3; round++) {
            const all = [1, 2, 3, 4, 5, 6].map(one => studio.picture(order(round * 10 + one), never, true));
            await changes(round + 100);
            await Promise.all(all);
        }
        expect(new Set(efforts)).toEqual(new Set([0]));
    });

    it('that was found too slow for an hour counts for a week when the pictures come too late again', async () => {
        const memory = browserMemory();
        const { studio, changes } = studioTaking(
            index => (index % 3 === 1 ? 300 : 4000),
            new DeviceFindings(() => memory),
        );
        await changes(0, 1, 2, 3);
        expect(studio.refusal()).toBe('tooSlow');
        vi.setSystemTime(Date.now() + 3_600_000);
        // One that is in time does not make it a fast one.
        await changes(10, 11, 12, 13, 14, 15);
        expect(studio.refusal()).toBe('tooSlow');
        vi.setSystemTime(Date.now() + 24 * 3_600_000);
        expect(new DeviceFindings(() => memory).refusal).toBe('tooSlow');
    });

    it('tries again when it is told to, and tells everybody who listens', async () => {
        let isSlow = true;
        const { workshop } = fakeWorkshop(1, () => (isSlow ? 'tooSlow' : undefined));
        const studio = studioWith(workshop);
        const heard: (Refusal | undefined)[] = [];
        const end = studio.subscribe(() => heard.push(studio.refusal()));
        await patiently(studio);
        expect(heard).toEqual(['tooSlow']);

        isSlow = false;
        const before = studio.tries();
        studio.tryAgain();
        expect(heard).toEqual(['tooSlow', undefined]);
        expect(studio.tries()).not.toBe(before);
        expect(await shown(await studio.picture(order(1), never))).toBe('1');
        end();
        studio.tryAgain();
        expect(heard).toHaveLength(2);
    });
});
