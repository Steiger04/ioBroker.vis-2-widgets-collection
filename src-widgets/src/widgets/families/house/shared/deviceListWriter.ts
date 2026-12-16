/**
 * Storing the device list of the house family (ADR-0147): the one place that writes it.
 *
 * @module widgets/families/house/shared/deviceListWriter
 * @remarks
 * Only „Anwenden“ in the window that sets the house up stores. One value is written, the whole list as JSON text,
 * and only over the list the window knows: what is stored is read once more right before, so the list of a newer
 * version, or one somebody else stored in the meantime, is never written over unseen.
 *
 * Writing needs the right to write the data point. The js-controller gives a new one to the administrator and its
 * group alone; any other user's write is refused with `permissionError` (web and admin pass it on as plain text).
 * The host's connection sets no time limit, so this does.
 */
import type { Connection } from '@iobroker/gui-components';

import {
    DEVICE_LIST_VERSION,
    HOUSE_STATE_ID,
    readDeviceList,
    type DeviceList,
    type DeviceListReading,
} from './deviceList';
import { ANSWER_TIMEOUT_MS, type StoredDeviceList } from './houseWatch';

/** The part of the host's connection the list is stored over. */
export type HouseWriter = Pick<Connection, 'getState' | 'setState'>;

/** Why ioBroker did not store it. */
export type StoreFailure =
    /** The user has no right to write it. */
    | 'denied'
    /** There is no connection to ioBroker. */
    | 'disconnected'
    /** No answer in time: whether it was stored is open. */
    | 'noAnswer'
    | 'failed';

/** What became of storing the list. */
export type StoreOutcome =
    | { readonly kind: 'stored' }
    /** Nothing was written: what is stored comes from a newer version, or is not what the writer knows. */
    | { readonly kind: 'kept'; readonly stored: DeviceListReading }
    | { readonly kind: 'failed'; readonly reason: StoreFailure };

/** Thrown when an answer does not come in time. */
const NO_ANSWER = new Error('noAnswer');

/** An answer, or {@link NO_ANSWER} after {@link ANSWER_TIMEOUT_MS}. */
function inTime<T>(answer: Promise<T>): Promise<T> {
    let timer: ReturnType<typeof setTimeout>;
    const limit = new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(NO_ANSWER), ANSWER_TIMEOUT_MS);
    });
    return Promise.race([answer, limit]).finally(() => clearTimeout(timer));
}

/** What an error of the connection says: an `Error`, or the text the server sent. */
function failureOf(error: unknown): StoreFailure {
    if (error === NO_ANSWER) {
        return 'noAnswer';
    }
    const text = error instanceof Error ? error.message : String(error);
    if (text.includes('permissionError')) {
        return 'denied';
    }
    return text.includes('notConnectedError') ? 'disconnected' : 'failed';
}

/** A text that is the same for readings with the same content, whatever the order of their keys. */
const contentOf = (value: unknown): string =>
    JSON.stringify(value, (_key, part: unknown) =>
        part !== null && typeof part === 'object' && !Array.isArray(part)
            ? Object.fromEntries(Object.entries(part).sort(([a], [b]) => (a < b ? -1 : 1)))
            : part,
    );

/**
 * Whether two lists, or two readings of one, say the same.
 *
 * @param a - The one.
 * @param b - The other.
 * @returns Whether they do.
 */
export const sameContent = (a: unknown, b: unknown): boolean => contentOf(a) === contentOf(b);

/**
 * Stores the device list.
 *
 * @param connection - The host's connection.
 * @param list - The list.
 * @param known - What was stored as the writer knows it: only that is written over.
 * @returns What became of it; never rejects.
 */
export async function storeDeviceList(
    connection: HouseWriter,
    list: DeviceList,
    known: StoredDeviceList,
): Promise<StoreOutcome> {
    try {
        const stored = readDeviceList((await inTime(connection.getState(HOUSE_STATE_ID)))?.val);
        if ((stored.kind === 'list' && stored.newer) || !sameContent(stored, known)) {
            return { kind: 'kept', stored };
        }
        const text = JSON.stringify({ ...list, version: DEVICE_LIST_VERSION } satisfies DeviceList);
        await inTime(connection.setState(HOUSE_STATE_ID, text));
        return { kind: 'stored' };
    } catch (error) {
        return { kind: 'failed', reason: failureOf(error) };
    }
}
