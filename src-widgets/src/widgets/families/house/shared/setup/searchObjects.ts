/**
 * Reads what the Gerätesuche goes through: the rooms and functions of ioBroker, and the objects of the adapters
 * whose devices stand in one. Reads only.
 *
 * @module widgets/families/house/shared/setup/searchObjects
 */
import type { Connection } from '@iobroker/gui-components';

import { inTime } from '../inTime';

/** The part of the host's connection the search reads over. */
export type SearchConnection = Pick<Connection, 'getEnums' | 'getObjectViewSystem'>;

/** How long one answer may take (ms): an adapter can have thousands of objects. */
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
    const enums = await Promise.all(
        ['rooms', 'functions'].map(kind => inTime(connection.getEnums(kind, true), SEARCH_TIMEOUT_MS)),
    );
    const objects: Record<string, ioBroker.Object> = Object.assign({}, ...enums);
    const members = Object.values(objects).flatMap(({ common }) => (common as ioBroker.EnumCommon).members ?? []);
    // „adapter.instance.“: what stands above and beside a member is read with it.
    const instances = [...new Set(members.map(id => `${id.split('.', 2).join('.')}.`))].filter(
        instance => !instance.startsWith('system.'),
    );
    const views = await Promise.all(
        instances.flatMap(instance =>
            TYPES.map(type =>
                inTime(connection.getObjectViewSystem(type, instance, `${instance}香`), SEARCH_TIMEOUT_MS),
            ),
        ),
    );
    return Object.assign(objects, ...views) as Record<string, ioBroker.Object>;
}
