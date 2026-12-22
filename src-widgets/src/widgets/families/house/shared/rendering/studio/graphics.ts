/**
 * Whether a device can make pictures: WebGL 2 with a graphics chip behind it. A browser without one reckons in the
 * processor, which takes many seconds for a picture and slows everything else meanwhile.
 *
 * @module widgets/families/house/shared/rendering/studio/graphics
 */
import type { Refusal } from './pictureOrder';

/** Those that reckon in the processor: SwiftShader (Chrome), llvmpipe (Mesa), Windows and macOS without a driver. */
const IN_THE_PROCESSOR = /swiftshader|llvmpipe|softpipe|software|basic render/i;

/**
 * Looks at the graphics.
 *
 * @param makeCanvas - Makes a canvas to look with.
 * @returns Why there can be no picture; nothing where there can.
 */
export function graphicsRefusal(
    makeCanvas = (): HTMLCanvasElement => document.createElement('canvas'),
): Refusal | undefined {
    try {
        const context = makeCanvas().getContext('webgl2', { failIfMajorPerformanceCaveat: true });
        if (!context) {
            return makeCanvas().getContext('webgl2') ? 'noGpu' : 'noWebGl';
        }
        const names = context.getExtension('WEBGL_debug_renderer_info');
        const renderer = String(context.getParameter(names ? names.UNMASKED_RENDERER_WEBGL : context.RENDERER));
        // A page has only few contexts: this one is not needed any more.
        context.getExtension('WEBGL_lose_context')?.loseContext();
        return IN_THE_PROCESSOR.test(renderer) ? 'noGpu' : undefined;
    } catch {
        return 'noWebGl';
    }
}
