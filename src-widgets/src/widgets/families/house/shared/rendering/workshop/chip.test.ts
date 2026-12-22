/** Waiting for the graphics chip: whatever ends the wait, the chip is left without what it was asked by. */
import type { WebGLRenderer } from 'three';
import { describe, expect, it } from 'vitest';

import { Chip } from './chip';

/** A chip that is never done, and what was put on it to find out. */
function busyChip(): { chip: Chip; fences: Set<object> } {
    const fences = new Set<object>();
    const gl = {
        SYNC_STATUS: 1,
        SIGNALED: 2,
        SYNC_GPU_COMMANDS_COMPLETE: 3,
        isContextLost: () => false,
        fenceSync: () => {
            const fence = {};
            fences.add(fence);
            return fence;
        },
        flush: () => undefined,
        getSyncParameter: () => 0,
        deleteSync: (fence: object) => void fences.delete(fence),
    };
    return { chip: new Chip({ debug: {}, getContext: () => gl } as unknown as WebGLRenderer), fences };
}

describe('waiting for the graphics chip', () => {
    it('leaves nothing on it where the picture is given up meanwhile', () => {
        const { chip, fences } = busyChip();
        const waiting = chip.done();
        expect(waiting.next().done).toBe(false);
        expect(fences.size).toBe(1);
        waiting.return();
        expect(fences.size).toBe(0);
    });
});
