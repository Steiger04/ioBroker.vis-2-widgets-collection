import { describe, expect, it } from 'vitest';

import type { RoomWindowScene } from '../../roomScene';
import { roomWindowScene } from './roomWindow';

const OUTSIDE = { phase: 'night', season: 'summer', christmas: false, clouds: 'none', snow: false } as const;

const behind = (scene: Partial<RoomWindowScene> = {}): ReturnType<typeof roomWindowScene> =>
    roomWindowScene({ kind: 'roomWindow', outside: OUTSIDE, interior: 'kitchen', ...scene });

/** What a scene is put together from; the same key is the same piece. */
const keysIn = (scene: ReturnType<typeof roomWindowScene>): string[] => scene.parts.map(({ key }) => key);

describe('the window of a room from near', () => {
    it('has light falling out of it only while a lamp is reported on', () => {
        expect(behind().lamps).toEqual([]);
        expect(behind({ window: 'open' }).lamps).toEqual([]);
        expect(behind({ light: 'on' }).lamps).toHaveLength(1);
    });

    it('is another one closed, tilted and open', () => {
        const all = [behind(), behind({ window: 'tilted' }), behind({ window: 'open' })].map(
            scene => `${keysIn(scene)}`,
        );
        expect(new Set(all).size).toBe(3);
    });

    it('keeps the wall and the frame of the room before, so only what is behind them is built anew', () => {
        const kitchen = keysIn(behind());
        const hall = keysIn(behind({ interior: 'hall' }));
        expect(hall.filter(key => !kitchen.includes(key))).toHaveLength(1);
    });

    it('has a box with flowers before it but in the winter', () => {
        const kinds = (season?: 'summer' | 'winter'): string[] =>
            keysIn(behind({ outside: { ...OUTSIDE, season } })).filter(key => key.startsWith('flowerBox'));
        expect(kinds('summer')).toHaveLength(1);
        expect(kinds('winter')).toEqual([]);
        expect(kinds()).toEqual([]);
    });
});
