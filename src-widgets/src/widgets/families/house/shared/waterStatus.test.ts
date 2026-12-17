import { describe, expect, it } from 'vitest';

import type { Water } from './bedWater';
import { REPORT_MS, type GardenDeed } from './gardenActions';
import { isOverdue, waterStatus } from './waterStatus';

const TOLD = 1_000_000;
const status = (
    water: Water,
    { asked, silent, now = TOLD }: { asked?: GardenDeed; silent?: GardenDeed; now?: number } = {},
): string =>
    waterStatus(
        { device: { id: 'herbs' }, water },
        { asked: new Map(asked && [['herbs', asked]]), silent: new Map(silent && [['herbs', silent]]) },
        isOverdue({ water }, now) ? new Set(['herbs']) : new Set(),
    ).kind;
const OPEN: Water = { kind: 'open' };
const CLOSED: Water = { kind: 'closed' };

describe('where the water of a bed stands', () => {
    it('is what the valve reports while nothing is asked of it', () => {
        expect(
            [OPEN, CLOSED, { kind: 'pending' }, { kind: 'none' }, { kind: 'unreadable' }].map(w => status(w as Water)),
        ).toEqual(['running', 'off', 'pending', 'none', 'unreadable']);
    });

    it('is never off while it was told something and has not reported it', () => {
        expect(status(CLOSED, { asked: 'water' })).toBe('opening');
        expect(status(OPEN, { asked: 'stop' })).toBe('closing');
        expect(status(CLOSED, { asked: 'stop' })).toBe('closing');
        expect(status(CLOSED, { silent: 'water' })).toBe('unclear');
        expect(status(CLOSED, { silent: 'stop' })).toBe('unclear');
        expect(status(OPEN, { silent: 'stop' })).toBe('unclear');
    });

    it('waits where its device has it in a queue, whatever it was told', () => {
        const waiting: Water = { kind: 'waiting' };
        expect(status(waiting)).toBe('waiting');
        expect(status(waiting, { asked: 'water' })).toBe('waiting');
        expect(status(waiting, { asked: 'stop' })).toBe('waiting');
        expect(status(waiting, { silent: 'stop' })).toBe('unclear');
    });

    it('closes, then is in doubt where another widget has told it to stop', () => {
        const told: Water = { kind: 'open', told: TOLD };
        expect(status(told, { now: TOLD + REPORT_MS - 1 })).toBe('closing');
        expect(status(told, { now: TOLD + REPORT_MS })).toBe('unclear');
        // Told once more here.
        expect(status(told, { now: TOLD + REPORT_MS, asked: 'stop' })).toBe('closing');
    });
});
