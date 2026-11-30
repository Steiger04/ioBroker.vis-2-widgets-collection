/**
 * The rows of one device's Meldungen with the Servicemeldungen der Zentrale merged in (stage-3 spec
 * „Servicemeldungen (Typ)“ → Zeilen, „Gerätestatus (Typ)“ → Meldungsbox; ADR-0118 Nachtrag
 * 2026-11-29). The same cause on the same device is one row.
 *
 * @module lib/heating/mergedMessages
 * @remarks
 * One row per cause. The Meldungen of the core come from the Meldungs-Regel (`lib/heating/deviceMessages`);
 * the Servicemeldungen from the Homematic-Zusatz (`lib/heating/useCentralServiceMessages`). A
 * Servicemeldung belongs to a bound Bedeutung when its id is the bound id plus `_ALARM`
 * (`meaningOfServiceMessage`); then it is the cause of that Bedeutung (the cause table's `meaning`):
 *
 * - with the core's Meldung of that cause: one row — the Meldung's text and level, „seit“ the earlier
 *   of both `lc`, and the Servicemeldung to acknowledge;
 * - without it (the device reports the cause gone, the central unit still holds it): the cause's row
 *   with the Servicemeldung's own text, in the cause's level.
 *
 * Any other Servicemeldung stands in a row of its own with its text, toned by the cause of its known
 * name (`knownServiceMessageCause`), else as a Hinweis. Rows come in the core's precedence order,
 * then the Servicemeldungen in their order. The Gerätestatus merges its one device, the
 * Servicemeldungen each listed device and — without bound Bedeutungen — every foreign device.
 * Pure; no component.
 */
import { knownServiceMessageCause, meaningOfServiceMessage, type ServiceMessageStatus } from './centralServiceMessages';
import {
    MESSAGE_CAUSES,
    messageCause,
    type DeviceMessage,
    type MessageCause,
    type MessageLevel,
} from './deviceMessages';
import { DEVICE, meaningKeys, type MeaningField } from './meaningCatalog';
import { boundIdOf } from './zoneReading';

import type { CentralServiceMessage } from './useCentralServiceMessages';
import type { WidgetData } from '@iobroker/types-vis-2';

/** What of a Servicemeldung a row needs. */
export type MergeableServiceMessage = Pick<CentralServiceMessage, 'id' | 'name' | 'text' | 'status' | 'seit'>;

/** The ids bound to a device's Bedeutungen (unbound ones absent). */
export type BoundMeaningIds = Readonly<Partial<Record<MeaningField, string>>>;

/** One row of a device: a Meldung, a Servicemeldung, or both of one cause. */
export interface MergedMessage {
    /** Unique within the device: its cause, else `zentrale:` and the Servicemeldung's id. */
    readonly key: string;
    /** The cause of the core it stands for; none for a Servicemeldung of its own. */
    readonly cause?: MessageCause;
    readonly level: MessageLevel;
    /** Its text. */
    readonly text: string;
    /** Its short text (chip, short line). */
    readonly shortText: string;
    /** Since when it holds: the earlier `lc` of Meldung and Servicemeldung, where known. */
    readonly since: number | undefined;
    /** The Servicemeldung of the row, to acknowledge; none for a Meldung of the core alone. */
    readonly serviceMessage?: { readonly id: string; readonly status: ServiceMessageStatus };
}

/** The earlier of two points in time, either possibly unknown. */
const earlier = (a: number | undefined, b: number | undefined): number | undefined =>
    a === undefined ? b : b === undefined ? a : Math.min(a, b);

/** The cause whose Bedeutung a Servicemeldung belongs to. */
function boundCause(id: string, bound: BoundMeaningIds): MessageCause | undefined {
    const meaning = meaningOfServiceMessage<MeaningField>(id, bound);
    const entry = meaning && MESSAGE_CAUSES.find(one => 'meaning' in one && one.meaning === meaning);
    return entry ? entry.cause : undefined;
}

/**
 * The ids bound to the Bedeutungen of a device's binding.
 *
 * @param data - The stored data.
 * @param entry - The device's entry number in a list; none for the one device of a Gerätestatus.
 * @returns Every bound Bedeutung of the device subset with its id.
 */
export function boundMeaningIds(data: WidgetData, entry?: number): BoundMeaningIds {
    return Object.fromEntries(
        DEVICE.meanings.flatMap(field => {
            const id = boundIdOf(data, meaningKeys(field, entry).field);
            return id ? [[field, id]] : [];
        }),
    );
}

/**
 * Merges a device's Meldungen and Servicemeldungen into its rows.
 *
 * @param core - The device's Meldungen, in precedence order (`messagesOf`).
 * @param serviceMessages - The device's Servicemeldungen.
 * @param bound - The ids bound to the device's Bedeutungen; empty for a foreign device.
 * @returns One row per cause and per Servicemeldung of its own.
 */
export function mergeMessages(
    core: readonly DeviceMessage[],
    serviceMessages: readonly MergeableServiceMessage[],
    bound: BoundMeaningIds,
): MergedMessage[] {
    const byCause = new Map<MessageCause, MergeableServiceMessage>();
    const own: MergeableServiceMessage[] = [];
    for (const message of serviceMessages) {
        const cause = boundCause(message.id, bound);
        if (cause && !byCause.has(cause)) {
            byCause.set(cause, message);
        } else {
            own.push(message);
        }
    }
    const serviceOf = (message: MergeableServiceMessage): MergedMessage['serviceMessage'] => ({
        id: message.id,
        status: message.status,
    });

    const rows: MergedMessage[] = core.map(meldung => {
        const service = byCause.get(meldung.cause);
        byCause.delete(meldung.cause);
        return {
            key: meldung.cause,
            cause: meldung.cause,
            level: meldung.level,
            text: meldung.text,
            shortText: meldung.shortText,
            since: service ? earlier(meldung.since, service.seit) : meldung.since,
            ...(service ? { serviceMessage: serviceOf(service) } : {}),
        };
    });
    for (const [cause, service] of byCause) {
        rows.push({
            key: cause,
            cause,
            level: messageCause(cause).level,
            text: service.text,
            shortText: service.text,
            since: service.seit,
            serviceMessage: serviceOf(service),
        });
    }
    for (const service of own) {
        const known = knownServiceMessageCause(service.name);
        rows.push({
            key: `zentrale:${service.id}`,
            level: known ? messageCause(known).level : 'hinweis',
            text: service.text,
            shortText: service.text,
            since: service.seit,
            serviceMessage: serviceOf(service),
        });
    }
    return rows;
}
