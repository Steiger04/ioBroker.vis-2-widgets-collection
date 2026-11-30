/**
 * The Gerätebefund: everything a heating widget says about one device at a glance — its Meldungen
 * merged with its Servicemeldungen into one row per cause, the worst of them and the device's name
 * (CONTEXT „Gerätebefund“; ADR-0119 Nachtrag 2026-11-30 K1, ADR-0118 Nachtrag 2026-11-29).
 *
 * @module lib/heating/deviceFinding
 * @remarks
 * A device shows the same Gerätebefund wherever it appears — as an entry of the Servicemeldungen and
 * in a Gerätestatus. Its callers ask only this module:
 *
 * - **Rows** ({@link deviceFindings}): the Meldungen of the core come from the Meldungs-Regel
 *   (`lib/heating/deviceMessages`) over the device's reading; the Servicemeldungen from the
 *   Homematic-Zusatz (`lib/heating/useCentralServiceMessages`), enumerated by the caller. A
 *   Servicemeldung belongs to the first device one of whose bound ids lies below its device
 *   (`belongsToDevice`, over every id bound to the device); within the device it belongs to a bound
 *   Bedeutung when its id is the bound id plus `_ALARM` (`meaningOfServiceMessage`) and then is that
 *   Bedeutung's cause (the cause table's `meaning`):
 *   - with the core's Meldung of that cause: one row — the Meldung's text and level, „seit“ the
 *     earlier of both `lc`, and the Servicemeldung to acknowledge;
 *   - without it (the device reports the cause gone, the central unit still holds it): the cause's
 *     row with the Servicemeldung's own text, in the cause's level.
 *
 *   Any other Servicemeldung stands in a row of its own with its text, toned by the cause of its
 *   known name (`knownServiceMessageCause`), else as a Hinweis. Rows come in the core's precedence
 *   order, then the Servicemeldungen in their order. A Servicemeldung of no listed device stands at
 *   its foreign device, named from the central unit.
 * - **Worst:** the Meldungs-Regel's worst row (`worstMessage`: Störung before Hinweis).
 * - **Name:** one rule wherever the device appears — its row, the entry dialog's label and the
 *   Kartenkopf: its Bezeichnung, else the name of the device object above its main Bedeutung, else
 *   „Gerät n“ for an entry of a list and the type's name for the one device of a Gerätestatus.
 *
 * The hooks enumerate, behind the Zusatz's switch only (ADR-0118: the core never enumerates):
 * {@link useListedFindings} for a list of devices in its Suchbereich (empty = every hm-rpc instance),
 * {@link useDeviceFinding} for one device in the range of its device. Inside the entry dialog of a list
 * a device's Gerätebefund is the list's ({@link ListedFindingsContext}, {@link useListedFinding}: its
 * enumeration, matched over all ids bound to the device) — the dialog enumerates nothing of its own,
 * so it shows exactly the rows of the list beside it. Nothing is written by reading;
 * only Quittieren writes, on a user's action.
 */
import { createContext, useContext } from 'react';

import { useDeviceName, useDeviceNames } from './useDeviceName';
import {
    belongsToDevice,
    deviceSearchRange,
    knownServiceMessageCause,
    meaningOfServiceMessage,
    type ServiceMessageStatus,
} from './centralServiceMessages';
import { CENTRAL_SWITCH, SEARCH_RANGE } from './centralServiceMessagesFields';
import {
    MESSAGE_CAUSES,
    messageCause,
    messagesOf,
    worstMessage,
    type DeviceMessage,
    type MeaningSource,
    type MessageCause,
    type MessageLevel,
} from './deviceMessages';
import { DEVICE, headerKeys, meaningKeys, type MeaningField } from './meaningCatalog';
import {
    useCentralServiceMessages,
    type CentralServiceMessage,
    type CentralServiceMessages,
    type ServiceMessageSocket,
} from './useCentralServiceMessages';
import { DEVICE_NAME } from './serviceMessagesFields';
import { boundIdOf } from './zoneReading';
import { translate } from '../translate';

import type { WidgetData } from '@iobroker/types-vis-2';

/** What of a Servicemeldung a row needs. */
export type MergeableServiceMessage = Pick<CentralServiceMessage, 'id' | 'name' | 'text' | 'status' | 'seit'>;

/** The ids bound to a device's Bedeutungen (unbound ones absent). */
export type BoundMeaningIds = Readonly<Partial<Record<MeaningField, string>>>;

/** One row of a Gerätebefund: a Meldung, a Servicemeldung, or both of one cause. */
export interface FindingRow {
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

/** A device as its caller knows it: its entry, its reading, its bound ids and what names it. */
export interface FindingDevice {
    /** Its entry number in a list; none for the one device of a Gerätestatus. */
    readonly entry?: number;
    /** Its Gerätelesung. */
    readonly reading: MeaningSource;
    /** The ids bound to its Bedeutungen: where its Servicemeldungen stand and which cause they join. */
    readonly bound: BoundMeaningIds;
    /** Its Bezeichnung, if it has a non-empty one. */
    readonly bezeichnung?: string;
    /** The name of the device object above its main Bedeutung, once read. */
    readonly objectName?: string;
    /** The translated name of its type: what names the one device of a Gerätestatus without both. */
    readonly typeName?: string;
}

/** The Gerätebefund of one device. */
export interface DeviceFinding {
    /** Its entry number in a list; none for the one device of a Gerätestatus. */
    readonly entry?: number;
    /** One row per cause and per Servicemeldung of its own. */
    readonly rows: readonly FindingRow[];
    /** The worst row; none without a row. */
    readonly worst?: FindingRow;
    /** Its name. */
    readonly name: string;
    /** Its name without the fallback — its Bezeichnung or device object's name —, if it has one. */
    readonly ownName?: string;
}

/** A device no listed device stands for, with its Servicemeldungen. */
export interface ForeignFinding {
    /** The device's id. */
    readonly id: string;
    /** Its name from the central unit. */
    readonly name: string;
    /** One row per Servicemeldung. */
    readonly rows: readonly FindingRow[];
}

/** The Gerätebefunde of the listed devices and the foreign devices of the Servicemeldungen. */
export interface DeviceFindings {
    /** One per listed device, in list order. */
    readonly devices: readonly DeviceFinding[];
    /** One per foreign device, in the order of its first Servicemeldung. */
    readonly foreign: readonly ForeignFinding[];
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

/** Merges a device's Meldungen and Servicemeldungen into its rows. */
function mergedRows(
    core: readonly DeviceMessage[],
    serviceMessages: readonly MergeableServiceMessage[],
    bound: BoundMeaningIds,
): FindingRow[] {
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
    const serviceOf = (message: MergeableServiceMessage): FindingRow['serviceMessage'] => ({
        id: message.id,
        status: message.status,
    });

    const rows: FindingRow[] = core.map(meldung => {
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

/** The Gerätebefund of a device with the Servicemeldungen that stand at it. */
function findingOf(device: FindingDevice, serviceMessages: readonly MergeableServiceMessage[]): DeviceFinding {
    const rows = mergedRows(messagesOf(device.reading), serviceMessages, device.bound);
    const worst = worstMessage(rows);
    const ownName = device.bezeichnung || device.objectName || undefined;
    return {
        ...(device.entry === undefined ? {} : { entry: device.entry }),
        rows,
        ...(worst ? { worst } : {}),
        name:
            ownName ??
            (device.entry === undefined ? (device.typeName ?? '') : translate(DEVICE_NAME, String(device.entry))),
        ...(ownName ? { ownName } : {}),
    };
}

/**
 * The Gerätebefunde of devices: each listed device with the Servicemeldungen that stand at it, and
 * the foreign devices of the rest.
 *
 * @param devices - The devices, in list order.
 * @param serviceMessages - The Servicemeldungen the caller enumerated; none while the Zusatz is off.
 * @returns One Gerätebefund per device, and one per foreign device.
 */
export function deviceFindings(
    devices: readonly FindingDevice[],
    serviceMessages: readonly CentralServiceMessage[] = [],
): DeviceFindings {
    const atDevice = new Map<FindingDevice, CentralServiceMessage[]>();
    const foreign = new Map<string, CentralServiceMessage[]>();
    for (const message of serviceMessages) {
        const listed = devices.find(({ bound }) => belongsToDevice(message, Object.values(bound)));
        if (listed) {
            atDevice.set(listed, [...(atDevice.get(listed) ?? []), message]);
        } else {
            foreign.set(message.device.id, [...(foreign.get(message.device.id) ?? []), message]);
        }
    }
    return {
        devices: devices.map(device => findingOf(device, atDevice.get(device) ?? [])),
        foreign: [...foreign].map(([id, messages]) => ({
            id,
            name: messages[0]?.device.name ?? id,
            rows: mergedRows([], messages, {}),
        })),
    };
}

/** A text of the widget data, if it is a non-empty one. */
const textOf = (value: unknown): string | undefined => (typeof value === 'string' && value ? value : undefined);

/** What the Zusatz offers beside the Gerätebefunde. */
type ZusatzActions = Pick<CentralServiceMessages, 'acknowledge' | 'acknowledgeAll' | 'unreachable'>;

/** A listed device: its entry number and its Gerätelesung. */
export interface ListedReading {
    readonly entry: number;
    readonly reading: MeaningSource;
}

/** The Gerätebefunde of a list with Quittieren and whether the central unit answers. */
export type ListedFindings = DeviceFindings & ZusatzActions;

/**
 * The Gerätebefunde of a list of devices — the Servicemeldungen' entries —, with the Zusatz over the
 * list's Suchbereich behind its switch.
 *
 * @param socket - The host's socket.
 * @param data - The widget data.
 * @param listed - The listed devices, in list order.
 * @returns The Gerätebefunde, Quittieren and whether the central unit answers.
 */
export function useListedFindings(
    socket: ServiceMessageSocket,
    data: WidgetData,
    listed: readonly ListedReading[],
): ListedFindings {
    const mainIds = listed.map(({ entry }) => boundIdOf(data, meaningKeys(DEVICE.main, entry).field));
    const objectNames = useDeviceNames(socket, mainIds);
    const central = useCentralServiceMessages(socket, {
        enabled: data[CENTRAL_SWITCH] === true,
        suchbereich: textOf(data[SEARCH_RANGE]),
    });
    const devices = listed.map(({ entry, reading }, index): FindingDevice => {
        const mainId = mainIds[index];
        const objectName = mainId ? objectNames.get(mainId) : undefined;
        const bezeichnung = textOf(data[headerKeys(entry).name]);
        return {
            entry,
            reading,
            bound: boundMeaningIds(data, entry),
            ...(bezeichnung ? { bezeichnung } : {}),
            ...(objectName ? { objectName } : {}),
        };
    });
    return {
        ...deviceFindings(devices, central.messages),
        acknowledge: central.acknowledge,
        acknowledgeAll: central.acknowledgeAll,
        unreachable: central.unreachable,
    };
}

/** The Gerätebefund of one device with Quittieren and whether the central unit answers. */
export interface OwnFinding extends ZusatzActions {
    readonly finding: DeviceFinding;
}

/**
 * The Gerätebefund of one device, with the Zusatz over the range of its device behind its switch.
 *
 * @param socket - The host's socket.
 * @param data - The widget data.
 * @param reading - The device's Gerätelesung.
 * @param entry - Its entry number; none for the unnumbered binding.
 * @param typeName - The translated type name: the name of the unnumbered device without Bezeichnung
 *   and device object.
 * @returns The Gerätebefund, Quittieren and whether the central unit answers.
 */
export function useDeviceFinding(
    socket: ServiceMessageSocket,
    data: WidgetData,
    reading: MeaningSource,
    entry: number | undefined,
    typeName: string,
): OwnFinding {
    const mainId = boundIdOf(data, meaningKeys(DEVICE.main, entry).field);
    // The Zusatz looks at this device only, and only behind its switch.
    const range = deviceSearchRange(mainId);
    const central = useCentralServiceMessages(socket, {
        enabled: data[CENTRAL_SWITCH] === true && range !== undefined,
        suchbereich: range,
    });
    const objectName = useDeviceName(socket, mainId);
    const bezeichnung = textOf(data[headerKeys(entry).name]);
    const device: FindingDevice = {
        ...(entry === undefined ? {} : { entry }),
        reading,
        bound: boundMeaningIds(data, entry),
        ...(bezeichnung ? { bezeichnung } : {}),
        ...(objectName ? { objectName } : {}),
        typeName,
    };
    // Only this device is listed: what else lies in its range is no foreign device here.
    const [finding] = deviceFindings([device], central.messages).devices;
    return {
        finding,
        acknowledge: central.acknowledge,
        acknowledgeAll: central.acknowledgeAll,
        unreachable: central.unreachable,
    };
}

/**
 * The Gerätebefunde of the list whose entry dialog is open: what a device's content in that dialog
 * shows instead of enumerating on its own. None outside a list's entry dialog.
 */
export const ListedFindingsContext = createContext<ListedFindings | undefined>(undefined);

/**
 * The Gerätebefund of a list's entry, inside that list's entry dialog.
 *
 * @param entry - The entry number; none for the unnumbered binding.
 * @returns The list's Gerätebefund of the entry with the list's Quittieren; none outside a list's
 *   entry dialog (the caller then asks {@link useDeviceFinding}).
 */
export function useListedFinding(entry: number | undefined): OwnFinding | undefined {
    const listed = useContext(ListedFindingsContext);
    const finding = entry === undefined ? undefined : listed?.devices.find(one => one.entry === entry);
    return listed && finding
        ? {
              finding,
              acknowledge: listed.acknowledge,
              acknowledgeAll: listed.acknowledgeAll,
              unreachable: listed.unreachable,
          }
        : undefined;
}
