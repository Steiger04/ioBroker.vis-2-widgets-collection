/**
 * Reads what the Gerätesuche goes through: the rooms and functions of ioBroker, all objects that make up devices, and
 * the names some adapters keep in values. Reads only.
 *
 * @module widgets/families/house/shared/setup/searchObjects
 * @remarks
 * All of them, not those of some adapters: a smart name stands on a state, and no view of ioBroker tells where one
 * is. The assistant of vis-2 reads the same.
 */
import type { Connection } from '@iobroker/gui-components';

import { inTime } from '../inTime';
import { textOf } from '../storedParts';

/** The objects of ioBroker the search goes through, by id. */
export type SearchObjects = Readonly<Record<string, ioBroker.Object>>;

/** The part of the host's connection the search reads over. */
export type SearchConnection = Pick<Connection, 'getEnums' | 'getObjectViewSystem' | 'getState'>;

/** How long one answer may take (ms): an installation can have many thousand objects. */
export const SEARCH_TIMEOUT_MS = 60_000;

/** The objects that make up a device. */
const TYPES = ['state', 'channel', 'device', 'folder'] as const;

/**
 * Reads the objects for a search. The connection keeps the rooms it has read; here they are read again, because
 * the user may just have changed them.
 *
 * @param connection - The host's connection.
 * @returns The objects by id; rejects where ioBroker does not give them.
 */
export async function readSearchObjects(connection: SearchConnection): Promise<Record<string, ioBroker.Object>> {
    const answers = await Promise.all(
        [
            ...['rooms', 'functions'].map(kind => connection.getEnums(kind, true)),
            ...TYPES.map(type => connection.getObjectViewSystem(type, '', '\u9999')),
        ].map(answer => inTime<object>(answer, SEARCH_TIMEOUT_MS)),
    );
    return Object.assign({}, ...answers) as Record<string, ioBroker.Object>;
}

/**
 * Reads names that adapters keep in values. They are no reason for a search to fail.
 *
 * @param connection - The host's connection.
 * @param ids - The data points.
 * @returns The names by data point, without those that say nothing or do not answer.
 */
export async function readNames(
    connection: SearchConnection,
    ids: readonly string[],
): Promise<ReadonlyMap<string, string>> {
    const names = await Promise.all(
        ids.map(async (id): Promise<readonly [string, string]> => {
            try {
                return [id, textOf((await inTime(connection.getState(id)))?.val)];
            } catch {
                return [id, ''];
            }
        }),
    );
    return new Map(names.filter(([, name]) => name));
}
