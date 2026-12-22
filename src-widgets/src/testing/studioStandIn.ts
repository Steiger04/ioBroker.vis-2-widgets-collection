/**
 * The Studio of the house family (ADR-0148) without graphics: the real one over a workshop that hands out empty
 * pictures, or over a device that can make none.
 *
 * @module testing/studioStandIn
 * @remarks
 * Give it to a widget as `studio` of its scene (`testing/houseScene`) and its picture a size with {@link pictureBox}:
 * without one nothing is asked for, as nothing has a size in the test environment. The environment loads no pictures
 * either: {@link picturesLoaded} says that they are there.
 */
import { act } from 'react';
import { vi } from 'vitest';

import type { PictureOrder, Refusal, Workshop } from '@/widgets/families/house/shared/rendering/studio/pictureOrder';
import { createStudio, type Studio } from '@/widgets/families/house/shared/rendering/studio/studio';
import type { MeasuredSize } from './collectionScene';

/** What becomes of a picture: it is finished, or why there is none. */
export type StudioCase = 'finished' | Refusal;

/** The Studio of a test. */
export interface StudioStandIn {
    readonly studio: Studio;
    /** The pictures the workshop was given to make; one that is known already is not made anew. */
    readonly made: readonly PictureOrder[];
    /** How often the workshop was loaded. */
    readonly loads: () => number;
    /** The pictures take their time from now on: none is finished before the returned function is called. */
    readonly hold: () => () => void;
    /** What becomes of the next pictures. */
    readonly turn: (to: StudioCase) => void;
}

/**
 * Opens it.
 *
 * @param from - What becomes of a picture.
 * @returns The Studio.
 */
export function studioStandIn(from: StudioCase = 'finished'): StudioStandIn {
    const made: PictureOrder[] = [];
    let now = from;
    let loads = 0;
    let held: Promise<void> | undefined;
    const workshop: Workshop = {
        *make(order) {
            yield;
            if (now === 'failed') {
                throw new Error('The graphics context was lost');
            }
            made.push(order);
            return Promise.resolve(held).then(() => ({ image: new Blob([`picture ${made.length}`]) }));
        },
        close: () => undefined,
    };
    return {
        made,
        loads: () => loads,
        studio: createStudio({
            check: () => (now === 'noWebGl' || now === 'noGpu' ? now : undefined),
            open: () => {
                loads++;
                return now === 'notLoaded' ? Promise.reject(new Error('offline')) : Promise.resolve(workshop);
            },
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
        turn: to => {
            now = to;
        },
    };
}

/**
 * Gives the pictures of the page a size; everything else stays without one. Undo it with `vi.unstubAllGlobals()`.
 *
 * @param first - Their size in px.
 * @returns Gives them another one.
 */
export function pictureBox(first: MeasuredSize): (next: MeasuredSize) => void {
    let size = first;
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
