import { describe, expect, it } from 'vitest';

import type { OutsideDescription } from '../drawing/pictureDescription';
import type { DoorSituation } from '../roomSituations';
import { frontDoorSceneOf, type FrontDoorScene } from './frontDoorScene';

const OUTSIDE: OutsideDescription = {
    phase: 'night',
    season: 'autumn',
    christmas: false,
    clouds: 'none',
    snow: false,
};

const sceneWith = ({
    outside,
    ...said
}: {
    door?: DoorSituation;
    light?: boolean;
    lamp?: boolean;
    outside?: Partial<OutsideDescription>;
} = {}): FrontDoorScene =>
    frontDoorSceneOf({
        door: undefined,
        light: false,
        lamp: false,
        ...said,
        outside: { ...OUTSIDE, ...outside },
    });

describe('what is to be seen of the front door from near', () => {
    it('is an open lock only where it is reported unlocked', () => {
        expect(sceneWith({ door: 'unlocked' }).doorUnlocked).toBe(true);
        for (const door of ['locked', 'unreadable', 'unknown', 'incomplete', undefined] as const) {
            expect(sceneWith({ door })).not.toHaveProperty('doorUnlocked');
        }
    });

    it('is a light in the house at any time of the day', () => {
        expect(sceneWith({ light: true }).light).toBe(true);
        expect(sceneWith({ light: true, outside: { phase: 'day' } }).light).toBe(true);
        expect(sceneWith()).not.toHaveProperty('light');
    });

    it('is the lamp on the wall once it is dark, as in the drawing: by day it burns for nobody', () => {
        expect(sceneWith({ lamp: true }).lamp).toBe(true);
        expect(sceneWith({ lamp: true, outside: { phase: 'evening' } }).lamp).toBe(true);
        expect(sceneWith({ lamp: true, outside: { phase: 'day' } })).not.toHaveProperty('lamp');
        expect(sceneWith()).not.toHaveProperty('lamp');
    });

    it('is no other picture for what is not in it: clouds in a sky, the sun of the evening, Christmas', () => {
        expect(sceneWith({ outside: { christmas: true, clouds: 'some' } })).toEqual(sceneWith());
        expect(sceneWith({ outside: { phase: 'evening', sun: 1 } })).toEqual(
            sceneWith({ outside: { phase: 'evening', sun: -2 } }),
        );
        expect(sceneWith({ outside: { phase: 'day', sun: 30.5 } })).toEqual(
            sceneWith({ outside: { phase: 'day', sun: 30 } }),
        );
    });

    it('is the season, the snow, the closed sky and the height of the sun by day', () => {
        const others: Partial<OutsideDescription>[] = [
            { season: 'spring' },
            { season: undefined },
            { snow: true },
            { clouds: 'closed' },
            { phase: 'day', sun: 20 },
            { phase: 'day', sun: 40 },
        ];
        const all = [sceneWith(), ...others.map(outside => sceneWith({ outside }))];
        expect(new Set(all.map(one => JSON.stringify(one))).size).toBe(all.length);
    });
});
