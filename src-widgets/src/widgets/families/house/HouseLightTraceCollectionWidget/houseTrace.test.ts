/**
 * Following the last day of the house: which recordings are read, how many at a time, and when again.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { HouseDevice } from '@/widgets/families/house/shared/deviceList';
import type { DeviceSituation } from '@/widgets/families/house/shared/houseSituation';
import type { RecordingConnection } from '@/widgets/families/house/shared/recording';
import { HOUR, MINUTE } from '@/widgets/families/shared/durations';

import { followTrace, type HouseTrace } from './houseTrace';

const NOW = Date.UTC(2026, 10, 3, 20, 0);
const RECORDED = { custom: { 'history.0': {} } };

const lamp = (id: string): HouseDevice => ({
    id,
    room: 'galley',
    name: id,
    kind: 'light',
    oid: `demo.0.${id}`,
    mapping: { on: [true], off: [false] },
});
const said = (id: string, more: Partial<DeviceSituation> = {}): DeviceSituation => ({
    device: lamp(id),
    room: undefined,
    state: 'off',
    since: NOW - HOUR,
    common: RECORDED,
    ...more,
});

/** A connection whose reads of a recording are answered by hand. */
function heldConnection(): {
    connection: RecordingConnection;
    open: Map<string, { answer: (records: unknown[]) => void; fail: () => void }>;
    asked: string[];
} {
    const open = new Map<string, { answer: (records: unknown[]) => void; fail: () => void }>();
    const asked: string[] = [];
    const connection = {
        getObject: (id: string) => Promise.resolve({ _id: id, common: RECORDED }),
        getHistory: (id: string) => {
            asked.push(id);
            return new Promise((resolve, reject) => {
                open.set(id, {
                    answer: records => {
                        open.delete(id);
                        resolve(records);
                    },
                    fail: () => {
                        open.delete(id);
                        reject(new Error('no such instance'));
                    },
                });
            });
        },
    } as unknown as RecordingConnection;
    return { connection, open, asked };
}

const flush = (): Promise<unknown> => vi.advanceTimersByTimeAsync(0);
const BEFORE = [{ ts: NOW - 30 * HOUR, val: true, ack: true }];

let trace: HouseTrace | undefined;
beforeEach(() => void vi.useFakeTimers({ now: NOW }));
afterEach(() => {
    trace?.stop();
    vi.useRealTimers();
    vi.restoreAllMocks();
});

describe('the recordings of the house', () => {
    it('are read a few at a time, so an instance with many devices answers each in time', async () => {
        const { connection, open, asked } = heldConnection();
        trace = followTrace(connection, () => undefined);
        trace.take(
            Array.from({ length: 60 }, (_, index) => said(`lamp${index}`)),
            true,
        );
        await flush();

        expect(open.size).toBe(6);
        while (open.size) {
            expect(open.size).toBeLessThanOrEqual(6);
            [...open.values()].forEach(({ answer }) => answer(BEFORE));
            await flush();
        }
        expect(new Set(asked).size).toBe(60);
    });

    it('are asked for all at once after one failed: a dead instance does not hold the others up', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const { connection, open } = heldConnection();
        trace = followTrace(connection, () => undefined);
        trace.take(
            Array.from({ length: 20 }, (_, index) => said(`lamp${index}`)),
            true,
        );
        await flush();
        open.get('demo.0.lamp0')?.fail();
        await flush();

        expect(open.size).toBe(19);
    });

    it('are not read for what has not changed all day, what nothing records and what cannot be read', async () => {
        const { connection, asked } = heldConnection();
        const onKnown = vi.fn();
        trace = followTrace(connection, onKnown);
        trace.take(
            [
                said('still', { since: NOW - 48 * HOUR }),
                said('bare', { common: {} }),
                said('gone', { state: undefined, common: undefined }),
                said('silent', { state: undefined, pending: true, common: undefined }),
                said('thermometer', { device: { ...lamp('thermometer'), kind: 'temperature' } as HouseDevice }),
            ],
            true,
        );
        await flush();

        expect(asked).toEqual([]);
        const { known } = onKnown.mock.lastCall![0] as { known: ReadonlyMap<HouseDevice, { recording?: object }> };
        expect([...known].map(([{ id }, { recording }]) => [id, recording])).toEqual([
            ['still', undefined],
            ['bare', { kind: 'none' }],
            ['gone', { kind: 'failed' }],
            ['silent', undefined],
        ]);
    });

    it('are handed on when something traced has changed, not with every report of the house', async () => {
        const { connection } = heldConnection();
        const onKnown = vi.fn();
        trace = followTrace(connection, onKnown);
        const bare = { common: {} };
        const warm = said('thermometer', { device: { ...lamp('thermometer'), kind: 'temperature' } as HouseDevice });
        const beam = said('beam', bare);
        trace.take([beam, { ...warm, state: 21 }], true);
        await flush();
        expect(onKnown).toHaveBeenCalledTimes(1);

        trace.take([{ ...beam }, { ...warm, state: 22 }], true);
        trace.take([{ ...beam }, { ...warm, state: 23 }], true);
        expect(onKnown).toHaveBeenCalledTimes(1);

        trace.take([{ ...beam, state: 'on', since: NOW }, warm], true);
        expect(onKnown).toHaveBeenCalledTimes(2);
        trace.take([{ ...beam, state: 'on', since: NOW }, warm], false);
        expect(onKnown).toHaveBeenCalledTimes(3);
        trace.take([warm], false);
        expect(onKnown).toHaveBeenCalledTimes(4);
    });

    it('are read once, whatever is reported afterwards, and again once the connection was lost', async () => {
        const { connection, open, asked } = heldConnection();
        trace = followTrace(connection, () => undefined);
        trace.take([said('lamp')], true);
        await flush();
        open.get('demo.0.lamp')?.answer(BEFORE);
        await flush();
        trace.take([said('lamp', { state: 'on', since: NOW })], true);
        await vi.advanceTimersByTimeAsync(HOUR);
        expect(asked).toHaveLength(1);

        trace.take([said('lamp', { state: 'on', since: NOW })], false);
        await vi.advanceTimersByTimeAsync(HOUR);
        expect(asked).toHaveLength(1);
        trace.take([said('lamp', { state: 'off', since: Date.now() })], true);
        await flush();
        expect(asked).toHaveLength(2);
    });

    it('are read once as well where they hold nothing', async () => {
        const { connection, open, asked } = heldConnection();
        trace = followTrace(connection, () => undefined);
        trace.take([said('lamp')], true);
        await flush();
        // The day, and what was before it.
        open.get('demo.0.lamp')?.answer([]);
        await flush();
        open.get('demo.0.lamp')?.answer([]);
        await vi.advanceTimersByTimeAsync(5 * MINUTE);

        expect(asked).toHaveLength(2);
    });

    it('are tried again after ten minutes when they could not be read', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const { connection, open, asked } = heldConnection();
        trace = followTrace(connection, () => undefined);
        trace.take([said('lamp')], true);
        await flush();
        open.get('demo.0.lamp')?.fail();
        await flush();
        trace.take([said('lamp', { state: 'on', since: NOW })], true);
        await vi.advanceTimersByTimeAsync(9 * MINUTE);
        expect(asked).toHaveLength(1);
        await vi.advanceTimersByTimeAsync(2 * MINUTE);
        expect(asked).toHaveLength(2);
    });
});
