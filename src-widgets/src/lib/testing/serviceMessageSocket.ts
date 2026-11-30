/**
 * A faked socket for the Homematic-Zusatz „Servicemeldungen der Zentrale“: the object view over an id
 * range, the subscription and the writes, over the heating test devices below a prefix.
 *
 * @module lib/testing/serviceMessageSocket
 * @remarks
 * The object view is {@link objectViewOver} (stage-3 spec Testing Decisions). The subscription
 * answers, as the socket client does, with the current values first; a new report
 * ({@link ServiceMessageSocket.report}) calls every handler subscribed to the id. Every call is
 * recorded (`vi.fn`), so a test reads what was read, subscribed and written. Nothing here reacts
 * to a write: a written value reaches the handlers only through a report, as the central unit
 * answers it.
 */
import { act } from 'react';
import { vi, type Mock } from 'vitest';

import { heatingTestDevices } from './heatingTestDevices';
import { objectViewOver, type ObjectViewSystem } from './objectView';

type Handler = ioBroker.StateChangeHandler;

/** The calls of the faked socket. */
export interface ServiceMessageSocketCalls {
    getObjectViewSystem: Mock<ObjectViewSystem>;
    getObject: Mock<(id: string) => Promise<ioBroker.Object | null>>;
    subscribeState: Mock<(ids: string | string[], handler: Handler) => Promise<void>>;
    unsubscribeState: Mock<(ids: string | string[], handler?: Handler) => void>;
    setState: Mock<(id: string, state: ioBroker.SettableState) => Promise<void>>;
}

/** A faked socket over the test devices, a new report of a state, and the ids subscribed. */
export interface ServiceMessageSocket {
    socket: ServiceMessageSocketCalls;
    /**
     * A new report of a state, to everyone subscribed.
     *
     * @param id - The state.
     * @param val - Its value.
     * @param lc - Its last change.
     */
    report: (id: string, val: number, lc: number) => Promise<void>;
    /** The ids someone is subscribed to, sorted. */
    subscribed: () => string[];
}

/**
 * A faked socket over the heating test devices that records every call.
 *
 * @param prefix - Where the test devices live.
 * @param extra - Further objects of the database.
 * @returns The socket, its reports and its subscriptions.
 */
export function serviceMessageSocket(
    prefix: string,
    extra: Record<string, ioBroker.Object> = {},
): ServiceMessageSocket {
    const devices = heatingTestDevices(prefix);
    const objects = { ...devices.objects, ...extra };
    const states: Record<string, ioBroker.State | undefined> = { ...devices.states } as never;
    const handlers = new Map<string, Set<Handler>>();
    const view = objectViewOver(objects);
    const socket: ServiceMessageSocketCalls = {
        getObjectViewSystem: vi.fn(view),
        getObject: vi.fn((id: string) => Promise.resolve(objects[id] ?? null)),
        subscribeState: vi.fn((ids: string | string[], handler: Handler) => {
            const list = Array.isArray(ids) ? ids : [ids];
            list.forEach(id => handlers.set(id, (handlers.get(id) ?? new Set()).add(handler)));
            // As the socket client: the current values first.
            return Promise.resolve().then(() => list.forEach(id => handler(id, states[id] ?? null)));
        }),
        unsubscribeState: vi.fn((ids: string | string[], handler?: Handler) => {
            (Array.isArray(ids) ? ids : [ids]).forEach(id => handler && handlers.get(id)?.delete(handler));
        }),
        setState: vi.fn((_id: string, _state: ioBroker.SettableState): Promise<void> => Promise.resolve()),
    };
    const report = async (id: string, val: number, lc: number): Promise<void> => {
        states[id] = { val, ack: true, ts: lc, lc, from: 'system.adapter.hm-rega.0', q: 0 };
        await act(async () => {
            handlers.get(id)?.forEach(handler => handler(id, states[id] ?? null));
            await Promise.resolve();
        });
    };
    const subscribed = (): string[] =>
        [...handlers]
            .filter(([, set]) => set.size)
            .map(([id]) => id)
            .sort();
    return { socket, report, subscribed };
}
