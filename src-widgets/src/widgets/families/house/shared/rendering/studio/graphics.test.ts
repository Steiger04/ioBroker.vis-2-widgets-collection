import { describe, expect, it, vi } from 'vitest';

import { graphicsRefusal, type Looking } from './graphics';

/** A canvas over a graphics chip, or over none. */
function canvasOver(renderer: string | undefined, slow = false): () => HTMLCanvasElement {
    const context = {
        RENDERER: 1,
        getExtension: (name: string) =>
            name === 'WEBGL_debug_renderer_info' ? { UNMASKED_RENDERER_WEBGL: 2 } : { loseContext: () => undefined },
        getParameter: (parameter: number) => (parameter === 2 ? renderer : 'WebKit WebGL'),
    };
    return () =>
        ({
            getContext: (kind: string, options?: WebGLContextAttributes) =>
                kind === 'webgl2' && renderer && !(slow && options?.failIfMajorPerformanceCaveat) ? context : null,
        }) as unknown as HTMLCanvasElement;
}

/** A device whose workers can not look: the page does it. */
const byThePage = (makeCanvas: () => HTMLCanvasElement): Looking => ({
    inWorker: () => Promise.reject(new Error('no worker')),
    makeCanvas,
});

describe('the graphics of a device', () => {
    it.each([
        'ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Max, Unspecified Version)',
        'ANGLE (Intel, Intel(R) UHD Graphics 600 Direct3D11 vs_5_0 ps_5_0)',
        'Adreno (TM) 610',
        'Mali-G52',
    ])('can make pictures with %s', async renderer => {
        expect(await graphicsRefusal(byThePage(canvasOver(renderer)))).toBeUndefined();
    });

    it.each([
        'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)',
        'llvmpipe (LLVM 15.0.7, 256 bits)',
        'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0)',
        'Apple Software Renderer',
    ])('have no chip where %s reckons', async renderer => {
        expect(await graphicsRefusal(byThePage(canvasOver(renderer)))).toBe('noGpu');
    });

    it('have no chip where the browser says it would be slow', async () => {
        expect(await graphicsRefusal(byThePage(canvasOver('Something', true)))).toBe('noGpu');
    });

    it('have no WebGL 2 where there is no context, or asking for one fails', async () => {
        expect(await graphicsRefusal(byThePage(canvasOver(undefined)))).toBe('noWebGl');
        expect(
            await graphicsRefusal(
                byThePage(() => {
                    throw new Error('no canvas');
                }),
            ),
        ).toBe('noWebGl');
    });

    it('are looked at by a worker, so the page goes on meanwhile', async () => {
        const makeCanvas = vi.fn(canvasOver('Adreno (TM) 610'));
        const inWorker =
            (graphics: string): Looking['inWorker'] =>
            () =>
                Promise.resolve(graphics);
        expect(await graphicsRefusal({ inWorker: inWorker('Mali-G52'), makeCanvas })).toBeUndefined();
        expect(await graphicsRefusal({ inWorker: inWorker('llvmpipe'), makeCanvas })).toBe('noGpu');
        expect(makeCanvas).not.toHaveBeenCalled();
    });

    it('are looked at by the page where a worker finds none: older browsers have them there only', async () => {
        const inWorker = (): Promise<undefined> => Promise.resolve(undefined);
        expect(await graphicsRefusal({ inWorker, makeCanvas: canvasOver('Apple GPU') })).toBeUndefined();
        expect(await graphicsRefusal({ inWorker, makeCanvas: canvasOver(undefined) })).toBe('noWebGl');
    });
});
