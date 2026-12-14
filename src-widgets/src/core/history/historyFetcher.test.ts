/**
 * historyFetcher — Auto instance resolution (pickAutoInstance), the Auto-instance fetch
 * (createHistoryFetcher) and the fetch of a data point's own Aufzeichnung
 * (createRecordedHistoryFetcher).
 *
 * @module core/history/historyFetcher.test
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createHistoryFetcher, createRecordedHistoryFetcher, pickAutoInstance } from './historyFetcher';

import type { Connection } from '@iobroker/gui-components';

describe('pickAutoInstance', () => {
    it('picks the first history adapter configured on the datapoint', () => {
        expect(
            pickAutoInstance({
                _id: 'hm-rpc.0.ABC.1.TEMPERATURE',
                common: { custom: { 'sql.0': { enabled: true }, 'influxdb.0': { enabled: true } } },
            }),
        ).toBe('sql.0');
    });

    it('returns null when the datapoint has no custom history config', () => {
        expect(pickAutoInstance({ _id: 'x', common: {} })).toBeNull();
        expect(pickAutoInstance({ _id: 'x', common: { custom: {} } })).toBeNull();
    });

    it('returns null for a missing/unreadable object', () => {
        expect(pickAutoInstance(null)).toBeNull();
        expect(pickAutoInstance(undefined)).toBeNull();
    });
});

describe('createHistoryFetcher', () => {
    const OPTIONS: ioBroker.GetHistoryOptions = { aggregate: 'average', count: 10 };

    it('resolves the Auto instance of an OID once per fetcher', async () => {
        const getObject = vi.fn(() => Promise.resolve({ common: { custom: { 'sql.0': {} } } }));
        const getHistory = vi.fn(() => Promise.resolve([{ ts: 1, val: 20 }]));
        const fetchHistory = createHistoryFetcher({ getObject, getHistory } as unknown as Connection);

        await fetchHistory('a.b', OPTIONS);
        await fetchHistory('a.b', OPTIONS);

        expect(getObject).toHaveBeenCalledTimes(1);
        expect(getHistory).toHaveBeenNthCalledWith(2, 'a.b', { ...OPTIONS, instance: 'sql.0' });
    });
});

describe('createRecordedHistoryFetcher', () => {
    const OPTIONS = (instance: string): ioBroker.GetHistoryOptions => ({ instance, aggregate: 'none' });

    /** A socket whose object read and history fetch answer as given. */
    const socketOf = (
        getObject: (id: string) => Promise<unknown>,
    ): Connection & { getHistory: ReturnType<typeof vi.fn> } =>
        ({
            getObject,
            getHistory: vi.fn(() => Promise.resolve([{ ts: 1, val: 20 }])),
        }) as unknown as Connection & { getHistory: ReturnType<typeof vi.fn> };

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('fetches at the instance the object names', async () => {
        const socket = socketOf(() => Promise.resolve({ common: { custom: { 'sql.0': {} } } }));

        await expect(createRecordedHistoryFetcher(socket)('a.b', OPTIONS)).resolves.toEqual([{ ts: 1, val: 20 }]);
        expect(socket.getHistory).toHaveBeenCalledWith('a.b', { instance: 'sql.0', aggregate: 'none' });
    });

    it('does not fetch a data point whose object names no instance', async () => {
        const socket = socketOf(() => Promise.resolve({ common: {} }));

        await expect(createRecordedHistoryFetcher(socket)('a.b', OPTIONS)).resolves.toBeNull();
        expect(socket.getHistory).not.toHaveBeenCalled();
    });

    it('rejects once a hanging object read outlasts the timeout', async () => {
        vi.useFakeTimers();
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const socket = socketOf(() => new Promise(() => undefined));

        const fetched = createRecordedHistoryFetcher(socket)('a.b', OPTIONS);
        const settled = expect(fetched).rejects.toThrow('timed out');
        await vi.advanceTimersByTimeAsync(12_000);

        await settled;
        expect(socket.getHistory).not.toHaveBeenCalled();
    });
});
