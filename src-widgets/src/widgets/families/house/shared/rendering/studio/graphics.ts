/**
 * Whether a device can make pictures: WebGL 2 with a graphics chip behind it. A browser without one reckons in the
 * processor, which takes many seconds for a picture and slows everything else meanwhile.
 *
 * @module widgets/families/house/shared/rendering/studio/graphics
 * @remarks
 * Without a chip even looking takes a second in which nothing else goes on. So a worker looks first, and where that
 * finds none the page is spared. But the pictures are made on a canvas of the page, and a browser can keep WebGL from
 * that alone: so what the page gets is what counts. With a chip that is asked in a moment.
 */
import type { GraphicsRefusal } from './pictureOrder';

/** Those that reckon in the processor: SwiftShader (Chrome), llvmpipe (Mesa), Windows and macOS without a driver. */
const IN_THE_PROCESSOR = /swiftshader|llvmpipe|softpipe|software|basic render/i;

/** What a canvas says of the graphics: who reckons, `software` where the browser itself warns of it, nothing without any. */
type Graphics = string | undefined;

/**
 * Looks with a canvas, and gives its context back: a page has only few. It is sent to a worker as text, so it knows
 * nothing but what it is given.
 */
function look(makeCanvas: () => HTMLCanvasElement | OffscreenCanvas): Graphics {
    const fast = makeCanvas().getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    const context = fast || makeCanvas().getContext('webgl2');
    if (!context) {
        return undefined;
    }
    const names = context.getExtension('WEBGL_debug_renderer_info');
    const renderer = String(context.getParameter(names ? names.UNMASKED_RENDERER_WEBGL : context.RENDERER));
    const loss = context.getExtension('WEBGL_lose_context');
    if (loss) {
        loss.loseContext();
    }
    return fast ? renderer : 'software';
}

/** Lets a worker look; nothing where it finds nothing or can not look. */
function lookInWorker(): Promise<Graphics> {
    return new Promise(resolve => {
        const source = `postMessage((${look.toString()})(function () { return new OffscreenCanvas(1, 1); }))`;
        const address = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
        const worker = new Worker(address);
        const answer = (graphics: Graphics): void => {
            worker.terminate();
            URL.revokeObjectURL(address);
            resolve(graphics);
        };
        worker.onmessage = ({ data }: MessageEvent<Graphics>) => answer(data);
        worker.onerror = event => {
            event.preventDefault();
            answer(undefined);
        };
    });
}

/** How it is looked at the graphics. */
export interface Looking {
    readonly inWorker: () => Promise<Graphics>;
    readonly makeCanvas: () => HTMLCanvasElement;
}

/**
 * Looks at the graphics.
 *
 * @param looking - How.
 * @param looking.inWorker - Lets a worker look.
 * @param looking.makeCanvas - Makes a canvas of the page, which has the last word.
 * @returns Why there can be no picture; nothing where there can.
 */
export async function graphicsRefusal({ inWorker, makeCanvas }: Looking): Promise<GraphicsRefusal | undefined> {
    try {
        const inTheWorker = await inWorker().catch(() => undefined);
        if (inTheWorker !== undefined && IN_THE_PROCESSOR.test(inTheWorker)) {
            return 'noGpu';
        }
        const graphics = look(makeCanvas);
        if (graphics === undefined) {
            return 'noWebGl';
        }
        return IN_THE_PROCESSOR.test(graphics) ? 'noGpu' : undefined;
    } catch {
        return 'noWebGl';
    }
}

/** How the page looks. */
export const BY_THE_PAGE: Looking = {
    inWorker: lookInWorker,
    makeCanvas: () => document.createElement('canvas'),
};
