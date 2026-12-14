/**
 * A ResizeObserver fake for the Mini-Dialog: it reports the dialog's content area at a given
 * box, so a test opens the dialog at a size stage of its choosing.
 *
 * @module testing/dialogBoxObserver
 */
import { afterAll } from 'vitest';

import type { MeasuredBox } from '@/widgets/families/shared/stageRule';

/** What the fake reports; `undefined` from a reader reports nothing for that element. */
export interface DialogBoxSizes {
    /** The box of the dialog's content area (`data-widget-family-dialog-box`). */
    box: () => MeasuredBox | undefined;
    /** The size of the dialog's paper (`role="dialog"`); without it the paper stays unmeasured. */
    paper?: () => MeasuredBox | undefined;
}

/**
 * Replaces the ResizeObserver for the rest of the test file with one that reports the dialog's
 * content area (and, where asked, its paper) the moment it is observed, read at that moment, and
 * nothing for any other element; restores the native one after the file. Call it at the top level
 * of a test file.
 *
 * @param sizes - The readers of the reported sizes.
 */
export function installDialogBoxObserver(sizes: DialogBoxSizes): void {
    const nativeResizeObserver = globalThis.ResizeObserver;

    class DialogBoxObserver {
        readonly #callback: ResizeObserverCallback;

        constructor(callback: ResizeObserverCallback) {
            this.#callback = callback;
        }

        observe(element: Element): void {
            const box = element.hasAttribute('data-widget-family-dialog-box') ? sizes.box() : undefined;
            if (box) {
                this.#callback([{ contentRect: box } as unknown as ResizeObserverEntry], this);
            }
            const paper = element.getAttribute('role') === 'dialog' ? sizes.paper?.() : undefined;
            if (paper) {
                this.#callback([{ contentRect: paper } as unknown as ResizeObserverEntry], this);
            }
        }

        // eslint-disable-next-line class-methods-use-this -- nothing to stop
        unobserve(): void {}

        // eslint-disable-next-line class-methods-use-this -- nothing to stop
        disconnect(): void {}
    }

    globalThis.ResizeObserver = DialogBoxObserver;

    afterAll(() => {
        globalThis.ResizeObserver = nativeResizeObserver;
    });
}
