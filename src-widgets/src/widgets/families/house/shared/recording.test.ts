import { describe, expect, it, vi } from 'vitest';

import { historyOver } from '@/testing/historyRecords';
import { readRecording, type RecordingConnection } from './recording';

const HOUR = 3_600_000;
const SPAN = { start: 10 * HOUR, end: 20 * HOUR };

/** An ioBroker that records `demo.0.sky` with `sql.1`, unless told otherwise. */
function ioBrokerWith(records: Parameters<typeof historyOver>[0]): {
    connection: RecordingConnection;
    calls: ReturnType<typeof historyOver>['calls'];
} {
    const { getHistory, calls } = historyOver(records);
    const connection = {
        getHistory,
        getObject: (id: string) =>
            Promise.resolve({ _id: id, common: { name: id, custom: { 'sql.1': { enabled: true } } } }),
    } as unknown as RecordingConnection;
    return { connection, calls };
}

describe('readRecording', () => {
    it('reads what the data point recorded itself, oldest first, with the last value before the span', async () => {
        const { connection, calls } = ioBrokerWith({
            'demo.0.sky': [
                { ts: 12 * HOUR, val: 'rain' },
                { ts: 8 * HOUR, val: 'snow' },
                { ts: 11 * HOUR, val: null },
            ],
        });

        await expect(readRecording(connection, 'demo.0.sky', SPAN)).resolves.toEqual({
            kind: 'read',
            points: [
                { ts: 8 * HOUR, value: 'snow' },
                { ts: 11 * HOUR, value: undefined },
                { ts: 12 * HOUR, value: 'rain' },
            ],
        });
        expect(calls).toHaveLength(1);
        expect(calls[0].options).toMatchObject({ ...SPAN, instance: 'sql.1', aggregate: 'onchange' });
    });

    it('leaves out what the device had not reported yet, and what lies after the span', async () => {
        const { connection } = ioBrokerWith({
            'demo.0.sky': [
                { ts: 12 * HOUR, val: 'rain', q: 0x20 },
                { ts: 13 * HOUR, val: 'clear' },
                { ts: 21 * HOUR, val: 'snow' },
            ],
        });

        await expect(readRecording(connection, 'demo.0.sky', SPAN)).resolves.toEqual({
            kind: 'read',
            points: [{ ts: 13 * HOUR, value: 'clear' }],
        });
    });

    it('says when nothing records the data point, and asks nobody else then', async () => {
        const { connection, calls } = ioBrokerWith({});
        const bare = {
            ...connection,
            getObject: () => Promise.resolve({ common: {} }),
        } as unknown as typeof connection;

        await expect(readRecording(bare, 'demo.0.sky', SPAN)).resolves.toEqual({ kind: 'none' });
        expect(calls).toHaveLength(0);
    });

    it('says when the recording could not be read, or never answered', async () => {
        vi.useFakeTimers();
        const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const { connection } = ioBrokerWith({});
        const failing = { ...connection, getHistory: () => Promise.reject(new Error('no such instance')) };
        const silent = { ...connection, getHistory: () => new Promise(() => undefined) };

        await expect(readRecording(failing as never, 'demo.0.sky', SPAN)).resolves.toEqual({ kind: 'failed' });
        const waiting = readRecording(silent as never, 'demo.0.sky', SPAN);
        await vi.advanceTimersByTimeAsync(12_000);
        await expect(waiting).resolves.toEqual({ kind: 'failed' });

        logged.mockRestore();
        vi.useRealTimers();
    });
});
