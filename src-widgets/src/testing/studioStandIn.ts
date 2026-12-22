/**
 * The Studio of the house family (ADR-0148) without graphics: the real one over a workshop that hands out empty
 * pictures, or over a device that can make none.
 *
 * @module testing/studioStandIn
 * @remarks
 * What it finds out about the device it keeps in a memory of its own. Give it to a widget as `studio` of its scene (`testing/houseScene`) and its picture a size with {@link pictureBox}:
 * without one nothing is asked for, as nothing has a size in the test environment. The environment loads no pictures
 * either: {@link picturesLoaded} says that they are there.
 */
import { act } from 'react';
import { vi } from 'vitest';

import type { BuiltScene, HouseScene } from '@/widgets/families/house/shared/rendering/renderable';
import { DeviceFindings } from '@/widgets/families/house/shared/rendering/studio/deviceFindings';
import { EFFORTS } from '@/widgets/families/house/shared/rendering/studio/effort';
import type { PictureOrder, Refusal, Workshop } from '@/widgets/families/house/shared/rendering/studio/pictureOrder';
import { createStudio, type Studio } from '@/widgets/families/house/shared/rendering/studio/studio';
import type { MeasuredSize } from './collectionScene';

/** What becomes of a picture: it is finished, or why there is none. */
export type StudioCase = 'finished' | Refusal;

/** A picture that was made of a scene. */
export type Made<Scene extends BuiltScene> = PictureOrder & { readonly scene: Scene };

/** The Studio of a test; its pictures are of the house where nothing else is said. */
export interface StudioStandIn<Scene extends BuiltScene = HouseScene> {
    readonly studio: Studio;
    /** What each picture was allowed to cost, as its number in `EFFORTS`; those that were too slow as well. */
    readonly efforts: readonly number[];
    /** How often the workshop gave the graphics chip back, all of it or for a while. */
    readonly rests: () => number;
    /** The pictures the workshop was given to make; one that is known already is not made anew. */
    readonly made: readonly Made<Scene>[];
    /** How often the workshop was loaded. */
    readonly loads: () => number;
    /** The pictures take their time from now on: none is finished before the returned function is called. */
    readonly hold: () => () => void;
    /** So long a picture takes from now on (ms); by the clock the Studio looks at (`performance`). */
    readonly takes: (time: number) => void;
    /** What becomes of the next pictures. */
    readonly turn: (to: StudioCase) => void;
}

/** What a browser keeps; give the same to two Studios and the page was loaded anew. */
export function browserMemory(): Storage {
    const kept = new Map<string, string>();
    return {
        get length() {
            return kept.size;
        },
        clear: () => kept.clear(),
        getItem: key => kept.get(key) ?? null,
        key: index => [...kept.keys()][index] ?? null,
        removeItem: key => void kept.delete(key),
        setItem: (key, value) => void kept.set(key, value),
    };
}

/**
 * Opens it.
 *
 * @param from - What becomes of a picture.
 * @param memory - What the browser keeps.
 * @returns The Studio.
 */
export function studioStandIn<Scene extends BuiltScene = HouseScene>(
    from: StudioCase = 'finished',
    memory = browserMemory(),
): StudioStandIn<Scene> {
    const made: Made<Scene>[] = [];
    const efforts: number[] = [];
    let rests = 0;
    let now = from;
    let loads = 0;
    let held: Promise<void> | undefined;
    let taking = 0;
    const workshop: Workshop = {
        *make(order, effort) {
            yield taking ? new Promise(resolve => setTimeout(resolve, taking)) : undefined;
            efforts.push(EFFORTS.indexOf(effort));
            if (now === 'failed') {
                throw new Error('The picture can not be made');
            }
            if (now === 'tooSlow' || now === 'contextLost') {
                return now;
            }
            made.push(order as Made<Scene>);
            const { scene } = order;
            const moves =
                scene.kind === 'garden'
                    ? scene.mowers.some(({ look }) => look === 'mowing')
                    : ('places' in scene ? scene.places : [scene]).some(
                          one => 'mower' in one && one.mower === 'mowing',
                      );
            return Promise.resolve(held).then(() => ({
                image: new Blob([`picture ${made.length}`]),
                ...(moves ? { apart: new Blob(['what moves']) } : {}),
            }));
        },
        rest: () => void rests++,
        close: () => void rests++,
    };
    return {
        made,
        efforts,
        rests: () => rests,
        loads: () => loads,
        studio: createStudio({
            check: () => Promise.resolve(now === 'noWebGl' || now === 'noGpu' ? now : undefined),
            load: () => {
                loads++;
                return now === 'notLoaded' ? Promise.reject(new Error('offline')) : Promise.resolve(() => workshop);
            },
            findings: new DeviceFindings(() => memory),
        }),
        hold: () => {
            let release = (): void => undefined;
            held = new Promise(resolve => {
                release = resolve;
            });
            return () => {
                held = undefined;
                release();
            };
        },
        takes: time => {
            taking = time;
        },
        turn: to => {
            now = to;
        },
    };
}

/** The pictures of the page as they are seen, for {@link pictureBox}. */
let watchers = new Map<Element, (isSeen: boolean) => void>();

/** Scrolls all pictures of the page away, or back. */
export function pictureSeen(isSeen: boolean): void {
    act(() => watchers.forEach(tell => tell(isSeen)));
}

/**
 * Gives the pictures of the page a size, in a place where they can be seen; everything else stays without one. Undo it
 * with `vi.unstubAllGlobals()`.
 *
 * @param first - Their size in px.
 * @param isSeen - Whether they can be seen.
 * @returns Gives them another one.
 */
export function pictureBox(first: MeasuredSize, isSeen = true): (next: MeasuredSize) => void {
    let size = first;
    watchers = new Map();
    const all = watchers;
    vi.stubGlobal(
        'IntersectionObserver',
        class {
            readonly #tell: (entries: { isIntersecting: boolean }[]) => void;

            readonly #targets: Element[] = [];

            constructor(tell: (entries: { isIntersecting: boolean }[]) => void) {
                this.#tell = tell;
            }

            observe(target: Element): void {
                this.#targets.push(target);
                const tell = (isIntersecting: boolean): void => this.#tell([{ isIntersecting }]);
                all.set(target, tell);
                tell(isSeen);
            }

            disconnect(): void {
                this.#targets.forEach(target => all.delete(target));
            }
        },
    );
    const watching = new Map<Element, () => void>();
    vi.stubGlobal(
        'ResizeObserver',
        class {
            readonly #tell: ResizeObserverCallback;

            readonly #targets: Element[] = [];

            constructor(tell: ResizeObserverCallback) {
                this.#tell = tell;
            }

            observe(target: Element): void {
                if (target.classList.contains('house-rendered')) {
                    const tell = (): void =>
                        this.#tell([{ target, contentRect: size } as unknown as ResizeObserverEntry], this);
                    watching.set(target, tell);
                    this.#targets.push(target);
                    tell();
                }
            }

            unobserve(target: Element): void {
                watching.delete(target);
                this.#targets.splice(0, this.#targets.length, ...this.#targets.filter(one => one !== target));
            }

            disconnect(): void {
                this.#targets.forEach(target => watching.delete(target));
            }
        },
    );
    return next => {
        size = next;
        act(() => watching.forEach(tell => tell()));
    };
}

/** Says that the pictures that are there have been loaded. */
export function picturesLoaded(container: HTMLElement): void {
    act(() =>
        container.querySelectorAll('.house-rendered img').forEach(image => image.dispatchEvent(new Event('load'))),
    );
}
