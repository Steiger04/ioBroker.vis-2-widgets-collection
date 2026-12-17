/**
 * Storing the device list (ADR-0147): one value, and only over the list the writer knows.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HOUSE_STATE_ID, readDeviceList, type DeviceList } from './deviceList';
import { storeDeviceList, type HouseWriter } from './deviceListWriter';
import { ANSWER_TIMEOUT_MS } from './houseWatch';

const list = (part: Partial<DeviceList> = {}): DeviceList => ({
    version: 1,
    building: 'house',
    emergencyNumber: '112',
    unlockAllowed: false,
    rooms: [],
    devices: [],
    weather: { snowHours: 12 },
    ...part,
});

/** A connection whose data point holds a value; `write` answers the write. */
function server(
    stored: unknown,
    write: () => Promise<unknown> = () => Promise.resolve(),
): { connection: HouseWriter; writes: [string, unknown][] } {
    const writes: [string, unknown][] = [];
    return {
        writes,
        connection: {
            getState: () => Promise.resolve(stored === undefined ? null : { val: stored }),
            setState: (id: string, value: unknown) => {
                writes.push([id, value]);
                return write();
            },
        } as unknown as HouseWriter,
    };
}

describe('storeDeviceList', () => {
    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => void vi.useRealTimers());

    it('writes one value: the list as JSON text', async () => {
        const known = list();
        const { connection, writes } = server(JSON.stringify(known));
        const next = list({ building: 'flat' });

        await expect(storeDeviceList(connection, next, readDeviceList(JSON.stringify(known)))).resolves.toEqual({
            kind: 'stored',
        });

        expect(writes).toHaveLength(1);
        expect(writes[0][0]).toBe(HOUSE_STATE_ID);
        expect(readDeviceList(writes[0][1])).toEqual({
            kind: 'list',
            list: { ...next, version: 2 },
            newer: false,
            dropped: 0,
        });
    });

    it('keeps every device of a list of version 1, which has none of the garden', async () => {
        const lamp = { id: 'd1', room: '', name: 'Spot', kind: 'light', oid: 'demo.0.spot' } as const;
        const stored = JSON.stringify(list({ devices: [lamp] }));
        const { connection, writes } = server(stored);
        const bed = { id: 'd2', room: '', name: 'Herbs', kind: 'bed', minutes: 15, tooLongAfter: 60 } as const;

        await storeDeviceList(connection, list({ devices: [lamp, bed], winterBreak: true }), readDeviceList(stored));

        expect(readDeviceList(writes[0][1])).toMatchObject({
            list: { devices: [lamp, bed], winterBreak: true },
            dropped: 0,
        });
    });

    it('stores a version that the first one, which knows no garden device, never writes over', async () => {
        const { connection, writes } = server(undefined);

        await storeDeviceList(connection, list(), { kind: 'missing' });

        // Version 1 holds every list with a higher one for newer than itself.
        expect((JSON.parse(writes[0][1] as string) as DeviceList).version).toBeGreaterThan(1);
    });

    it('stores the first list of a house', async () => {
        const { connection, writes } = server(undefined);

        await expect(storeDeviceList(connection, list(), { kind: 'missing' })).resolves.toEqual({ kind: 'stored' });
        expect(writes).toHaveLength(1);
    });

    it('never writes over the list of a newer version, even one that is known', async () => {
        const newer = JSON.stringify(list({ version: 3 }));
        const { connection, writes } = server(newer);

        await expect(storeDeviceList(connection, list(), readDeviceList(newer))).resolves.toEqual({
            kind: 'kept',
            stored: readDeviceList(newer),
        });
        await expect(storeDeviceList(connection, list(), { kind: 'missing' })).resolves.toEqual({
            kind: 'kept',
            stored: readDeviceList(newer),
        });
        expect(writes).toEqual([]);
    });

    it('does not write over a list that is not the one it knows', async () => {
        const other = JSON.stringify(list({ emergencyNumber: '144' }));
        const { connection, writes } = server(other);

        await expect(storeDeviceList(connection, list(), readDeviceList(JSON.stringify(list())))).resolves.toEqual({
            kind: 'kept',
            stored: readDeviceList(other),
        });
        expect(writes).toEqual([]);
    });

    it.each([
        ['denied', 'permissionError'],
        ['disconnected', new Error('notConnectedError')],
        ['failed', new Error('anything else')],
    ])('says „%s“ when ioBroker refuses the write', async (reason, error) => {
        // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors -- the server's answer is a text
        const { connection } = server(undefined, () => Promise.reject(error));

        await expect(storeDeviceList(connection, list(), { kind: 'missing' })).resolves.toEqual({
            kind: 'failed',
            reason,
        });
    });

    it('does not write when the stored list cannot be read', async () => {
        const { connection, writes } = server(undefined);
        connection.getState = () => Promise.reject(new Error('notConnectedError'));

        await expect(storeDeviceList(connection, list(), { kind: 'missing' })).resolves.toEqual({
            kind: 'failed',
            reason: 'disconnected',
        });
        expect(writes).toEqual([]);
    });

    it('gives up waiting for an answer that never comes', async () => {
        const { connection } = server(undefined, () => new Promise(() => undefined));
        const outcome = storeDeviceList(connection, list(), { kind: 'missing' });

        await vi.advanceTimersByTimeAsync(ANSWER_TIMEOUT_MS);

        await expect(outcome).resolves.toEqual({ kind: 'failed', reason: 'noAnswer' });
    });
});
