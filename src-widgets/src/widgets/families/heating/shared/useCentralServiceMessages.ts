/**
 * The Homematic-Zusatz „Servicemeldungen der Zentrale“ (ADR-0118 Nachtrag 2026-11-29): finds the
 * Servicemeldungen in the Suchbereich, keeps them current and acknowledges them.
 *
 * @module widgets/families/heating/shared/useCentralServiceMessages
 * @remarks
 * The family's one enumeration at runtime, and only behind its switch: switched off it reads no
 * object and subscribes nothing. Switched on it reads, once on mount and again when the Suchbereich
 * changes, the object view of the states in the Suchbereich and keeps the Servicemeldungen
 * (`widgets/families/heating/shared/centralServiceMessages`), then subscribes exactly these states; it lets go of the
 * subscription when it is switched off, the Suchbereich changes or it unmounts.
 *
 * The device of a Servicemeldung comes from the device objects of the same range; for a device
 * above the Suchbereich (a range that starts inside a device) it reads the objects above it, nearest
 * first, until a device answers.
 *
 * Listed are the Servicemeldungen reporting 1 (open) or 2 (acknowledged), in id order, `seit` from
 * their `lc` — reported, not claimed: Quittieren changes nothing here until the central unit reports
 * 2. Quittieren writes 2 with `ack: false` to exactly one enumerated Servicemeldung, on a user's
 * action only; „alle“ only to those reporting 1. Nothing else is written.
 *
 * An enumeration that fails, or has not answered within {@link ENUMERATION_TIMEOUT_MS} (as long as a
 * history fetch), makes the Zusatz `unreachable` — a quiet empty list would reassure falsely; a late
 * answer still lists.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';

import type { Connection } from '@iobroker/gui-components';

import { translate } from '@/core/util/translate';
import {
    ACKNOWLEDGED,
    isServiceMessageObject,
    knownServiceMessageKey,
    searchRangeOf,
    serviceMessageDevice,
    serviceMessageName,
    serviceMessageStatus,
    type ServiceMessageDevice,
    type ServiceMessageStatus,
} from './centralServiceMessages';
import { ancestorsOf } from '@/widgets/families/shared/objectName';

/** What of the socket the Zusatz uses. */
export type ServiceMessageSocket = Pick<
    Connection,
    'getObjectViewSystem' | 'getObject' | 'subscribeState' | 'unsubscribeState' | 'setState'
>;

/** A listed Servicemeldung. */
export interface CentralServiceMessage {
    /** The id of its `_ALARM` state. */
    id: string;
    /** Its data point name without `_ALARM`. */
    name: string;
    /** Its text: a known name translated, else the name. */
    text: string;
    /** Its device. */
    device: ServiceMessageDevice;
    /** Open (1) or acknowledged (2). */
    status: ServiceMessageStatus;
    /** When it occurred: its `lc`. */
    seit: number | undefined;
}

/** The Zusatz's switch and Suchbereich. */
export interface CentralServiceMessagesOptions {
    /** The switch `servicemeldungenZentrale`; off, the Zusatz does nothing. */
    enabled: boolean;
    /** The Suchbereich; empty means every hm-rpc instance. */
    suchbereich?: string;
}

/** What the Zusatz offers. */
export interface CentralServiceMessages {
    /** The listed Servicemeldungen, in id order. */
    messages: CentralServiceMessage[];
    /** Acknowledges one enumerated Servicemeldung. */
    acknowledge: (id: string) => Promise<void>;
    /** Acknowledges every listed Servicemeldung that is open. */
    acknowledgeAll: () => Promise<void>;
    /**
     * Whether the enumeration of the current Suchbereich failed or has not answered within
     * {@link ENUMERATION_TIMEOUT_MS}; a late answer still lists. Never while switched off.
     */
    unreachable: boolean;
}

/** How long an enumeration may take before the Zusatz counts as not reachable: as long as a history fetch. */
export const ENUMERATION_TIMEOUT_MS = 12_000;

/** The enumerated Servicemeldungen and their devices, for the range they were read from. */
interface Enumeration {
    start: string;
    devices: ReadonlyMap<string, ServiceMessageDevice>;
}

/** A reported value of a Servicemeldung. */
interface Reported {
    val: unknown;
    lc: number | undefined;
}

/** The objects above the Servicemeldungen that are devices, read from the range and above it. */
async function devicesOf(
    socket: ServiceMessageSocket,
    ids: readonly string[],
    start: string,
    end: string,
): Promise<Map<string, ServiceMessageDevice>> {
    const known: Record<string, ioBroker.Object | null | undefined> = {
        ...((await socket.getObjectViewSystem('device', start, end)) as Record<string, ioBroker.Object>),
    };
    const devices = new Map<string, ServiceMessageDevice>();
    for (const id of ids) {
        // An object in the range that the device view did not answer is no device; one above the
        // range is read, nearest first, until a device answers.
        for (const ancestor of ancestorsOf(id)) {
            if (known[ancestor]?.type === 'device') {
                break;
            }
            if (ancestor.startsWith(start)) {
                continue;
            }
            if (!(ancestor in known)) {
                known[ancestor] = await socket.getObject<string>(ancestor);
            }
            if (known[ancestor]?.type === 'device') {
                break;
            }
        }
        devices.set(id, serviceMessageDevice(id, known));
    }
    return devices;
}

/**
 * Reads the Servicemeldungen of a range and their devices.
 *
 * @param socket - The host's socket.
 * @param start - The first id of the range.
 * @param end - The last id of the range.
 * @returns The ids of the Servicemeldungen, in id order, with their devices.
 */
async function enumerate(
    socket: ServiceMessageSocket,
    start: string,
    end: string,
): Promise<Map<string, ServiceMessageDevice>> {
    const view = (await socket.getObjectViewSystem('state', start, end)) as Record<string, ioBroker.Object>;
    const ids = Object.values(view)
        .filter(isServiceMessageObject)
        .map(object => object._id)
        .sort();
    return ids.length ? devicesOf(socket, ids, start, end) : new Map();
}

/**
 * The Homematic-Zusatz „Servicemeldungen der Zentrale“.
 *
 * @param socket - The host's socket.
 * @param options - The switch and the Suchbereich.
 * @param options.enabled - The switch `servicemeldungenZentrale`.
 * @param options.suchbereich - The Suchbereich.
 * @returns The listed Servicemeldungen and Quittieren.
 */
export function useCentralServiceMessages(
    socket: ServiceMessageSocket,
    { enabled, suchbereich }: CentralServiceMessagesOptions,
): CentralServiceMessages {
    const { start, end } = searchRangeOf(suchbereich);
    const [enumeration, setEnumeration] = useState<Enumeration | undefined>(undefined);
    const [reported, setReported] = useState<Readonly<Record<string, Reported>>>({});
    // The range whose enumeration failed or did not answer in time.
    const [failed, setFailed] = useState<string | undefined>(undefined);

    useEffect(() => {
        if (!enabled) {
            return undefined;
        }
        let active = true;
        let subscribed: string[] = [];
        const timer = setTimeout(() => active && setFailed(start), ENUMERATION_TIMEOUT_MS);
        const onChange: ioBroker.StateChangeHandler = (id, state) => {
            if (active) {
                setReported(previous => ({ ...previous, [id]: { val: state?.val, lc: state?.lc } }));
            }
        };
        void (async () => {
            const devices = await enumerate(socket, start, end);
            clearTimeout(timer);
            if (!active) {
                return;
            }
            const ids = [...devices.keys()];
            setReported({});
            setEnumeration({ start, devices });
            if (ids.length) {
                subscribed = ids;
                await socket.subscribeState(ids, onChange);
            }
        })().catch(() => {
            // An unreachable server lists nothing and says so; the next mount or Suchbereich reads anew.
            clearTimeout(timer);
            if (active) {
                setFailed(start);
            }
        });
        return () => {
            active = false;
            clearTimeout(timer);
            if (subscribed.length) {
                socket.unsubscribeState(subscribed, onChange);
            }
        };
    }, [socket, enabled, start, end]);

    const current = enabled && enumeration?.start === start ? enumeration : undefined;

    const messages = useMemo<CentralServiceMessage[]>(() => {
        if (!current) {
            return [];
        }
        const listed: CentralServiceMessage[] = [];
        for (const [id, device] of current.devices) {
            const status = serviceMessageStatus(reported[id]?.val);
            if (status) {
                const name = serviceMessageName(id);
                const key = knownServiceMessageKey(name);
                listed.push({
                    id,
                    name,
                    text: key ? translate(key) : name,
                    device,
                    status,
                    seit: reported[id]?.lc,
                });
            }
        }
        return listed;
    }, [current, reported]);

    const acknowledge = useCallback(
        async (id: string): Promise<void> => {
            if (current?.devices.has(id)) {
                await socket.setState(id, { val: ACKNOWLEDGED, ack: false });
            }
        },
        [socket, current],
    );

    const acknowledgeAll = useCallback(async (): Promise<void> => {
        for (const message of messages) {
            if (message.status === 'offen') {
                await acknowledge(message.id);
            }
        }
    }, [messages, acknowledge]);

    const unreachable = enabled && !current && failed === start;

    return { messages, acknowledge, acknowledgeAll, unreachable };
}
