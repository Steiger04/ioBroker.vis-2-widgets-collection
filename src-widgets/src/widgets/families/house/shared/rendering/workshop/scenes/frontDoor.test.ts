import { describe, expect, it } from 'vitest';

import type { FrontDoorScene } from '../../frontDoorScene';
import { frontDoorScene } from './frontDoor';
import type { Scene } from './scene';

const doorWith = ({ outside, ...said }: Partial<Omit<FrontDoorScene, 'kind'>> = {}): Scene =>
    frontDoorScene({
        kind: 'frontDoor',
        outside: { phase: 'night', season: 'winter', christmas: false, clouds: 'none', snow: false, ...outside },
        ...said,
    });

const keysOf = ({ parts }: Scene): string[] => parts.map(({ key }) => key);
const kindsOf = (scene: Scene): string[] => keysOf(scene).map(key => key.split(' ')[0]);

describe('the front door from near', () => {
    it('gleams only while its lock is open', () => {
        expect(kindsOf(doorWith())).not.toContain('nearLockGleam');
        expect(kindsOf(doorWith({ doorUnlocked: true }))).toContain('nearLockGleam');
    });

    it('is lit by nothing that is not reported', () => {
        expect(doorWith().lamps).toEqual([]);
        expect(doorWith({ light: true }).lamps).toHaveLength(1);
        expect(doorWith({ lamp: true }).lamps.length).toBeGreaterThan(0);
    });

    it.each<[string, Partial<FrontDoorScene>]>([
        ['the lamp on the wall', { lamp: true }],
        ['a light in the house', { light: true }],
        ['its lock', { doorUnlocked: true }],
    ])('is not built anew for %s: only that part is', (_, said) => {
        const before = new Set(keysOf(doorWith()));
        expect(keysOf(doorWith(said)).filter(key => !before.has(key))).toHaveLength(1);
    });

    it('has nothing of a season beside it without a location', () => {
        const outside = { phase: 'day', christmas: false, clouds: 'none', snow: false } as const;
        const scene = frontDoorScene({ kind: 'frontDoor', outside });
        expect(kindsOf(scene)).not.toContain('nearSeason');
        expect(kindsOf(doorWith())).toContain('nearSeason');
    });
});
