/**
 * The Homematic-Zusatz „Servicemeldungen der Zentrale“ against a faked socket: what it reads
 * (object view over the Suchbereich), what it subscribes, what it lists and what Quittieren writes.
 *
 * @module widgets/families/heating/shared/useCentralServiceMessages.test
 * @remarks
 * The socket serves the heating test devices below a test prefix through its object view over an
 * id range (the stage-3 spec Testing Decisions) and records every call. Its subscription answers,
 * as the socket client does, with the current values first; a new report is a call of the handler.
 * Texts are keys (the dom project's `visRxWidget` stub).
 */
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ANLAGE_FALMOT, ANLAGE_WTH2 } from '@/testing/heatingTestDevices';
import { serviceMessageSocket, type ServiceMessageSocket } from '@/testing/serviceMessageSocket';
import { renderHook } from '@/testing/testHarness';
import { useCentralServiceMessages, type CentralServiceMessages } from './useCentralServiceMessages';

const PREFIX = 'hz.';
const WTH2 = `${PREFIX}${ANLAGE_WTH2.id}`;
const FALMOT = `${PREFIX}${ANLAGE_FALMOT.id}`;

/** The Servicemeldungen of both installation devices below the test prefix. */
const ALARMS = [
    `${WTH2}.0.CONFIG_PENDING_ALARM`,
    `${WTH2}.0.LOW_BAT_ALARM`,
    `${WTH2}.0.UNREACH_ALARM`,
    `${WTH2}.0.UPDATE_PENDING_ALARM`,
    `${FALMOT}.0.CONFIG_PENDING_ALARM`,
    `${FALMOT}.0.UNREACH_ALARM`,
    `${FALMOT}.0.UPDATE_PENDING_ALARM`,
];

/** When a Servicemeldung occurred in these tests (its `lc`). */
const OCCURRED = Date.UTC(2026, 10, 28, 6, 30);

/** A faked socket over the test devices that records every call; reports default to {@link OCCURRED}. */
function fakeSocket(extra: Record<string, ioBroker.Object> = {}): {
    socket: ServiceMessageSocket['socket'];
    report: (id: string, val: number, lc?: number) => Promise<void>;
    subscribed: () => string[];
} {
    const faked = serviceMessageSocket(PREFIX, extra);
    return { ...faked, report: (id, val, lc = OCCURRED) => faked.report(id, val, lc) };
}

type Socket = ServiceMessageSocket['socket'];

/** Lets the view, the device lookups and the subscription answer. */
const settle = (): Promise<void> =>
    act(async () => {
        for (let i = 0; i < 10; i++) {
            await Promise.resolve();
        }
    });

const unmounts: (() => void)[] = [];
afterEach(() => unmounts.splice(0).forEach(unmount => unmount()));

/** The switch and the Suchbereich of a mount. */
type Options = { enabled: boolean; suchbereich?: string };

/** A mounted Zusatz: its live result, new options, unmount. */
interface Mounted {
    result: { current: CentralServiceMessages };
    set: (next: Options) => Promise<void>;
    unmount: () => void;
}

/** Mounts the Zusatz with a switch and a Suchbereich. */
async function mount(socket: Socket, options: Options): Promise<Mounted> {
    const handle = renderHook<CentralServiceMessages>(() => useCentralServiceMessages(socket as never, options));
    unmounts.push(handle.unmount);
    await settle();
    return {
        result: handle.result,
        unmount: handle.unmount,
        set: async (next: Options) => {
            handle.rerender(() => useCentralServiceMessages(socket as never, next));
            await settle();
        },
    };
}

describe('useCentralServiceMessages — switched off', () => {
    it('reads no object and subscribes nothing', async () => {
        const { socket } = fakeSocket();
        const { result } = await mount(socket, { enabled: false, suchbereich: PREFIX });
        expect(socket.getObjectViewSystem).not.toHaveBeenCalled();
        expect(socket.getObject).not.toHaveBeenCalled();
        expect(socket.subscribeState).not.toHaveBeenCalled();
        expect(result.current.messages).toEqual([]);
    });

    it('lets go of its subscription when it is switched off', async () => {
        const { socket, subscribed } = fakeSocket();
        const handle = await mount(socket, { enabled: true, suchbereich: PREFIX });
        expect(subscribed()).toEqual(ALARMS);
        await handle.set({ enabled: false, suchbereich: PREFIX });
        expect(subscribed()).toEqual([]);
        expect(handle.result.current.messages).toEqual([]);
    });
});

describe('useCentralServiceMessages — enumeration', () => {
    it('reads the states of the Suchbereich once and subscribes exactly the Servicemeldungen', async () => {
        const { socket, subscribed } = fakeSocket();
        await mount(socket, { enabled: true, suchbereich: PREFIX });
        expect(socket.getObjectViewSystem).toHaveBeenCalledWith('state', PREFIX, `${PREFIX}\u9999`);
        expect(socket.getObjectViewSystem.mock.calls.filter(([type]) => type === 'state')).toHaveLength(1);
        expect(subscribed()).toEqual(ALARMS);
    });

    it('reads every hm-rpc instance while the Suchbereich is empty', async () => {
        const { socket } = fakeSocket();
        await mount(socket, { enabled: true, suchbereich: '' });
        expect(socket.getObjectViewSystem).toHaveBeenCalledWith('state', 'hm-rpc.', 'hm-rpc.\u9999');
        expect(socket.subscribeState).not.toHaveBeenCalled();
    });

    it('reads anew when the Suchbereich changes, and swaps its subscription', async () => {
        const { socket, subscribed } = fakeSocket();
        const handle = await mount(socket, { enabled: true, suchbereich: PREFIX });
        await handle.set({ enabled: true, suchbereich: `${WTH2}.` });
        expect(socket.getObjectViewSystem).toHaveBeenCalledWith('state', `${WTH2}.`, `${WTH2}.\u9999`);
        expect(subscribed()).toEqual(ALARMS.filter(id => id.startsWith(WTH2)));
    });

    it('does not read anew on a render with the same Suchbereich', async () => {
        const { socket } = fakeSocket();
        const handle = await mount(socket, { enabled: true, suchbereich: PREFIX });
        await handle.set({ enabled: true, suchbereich: PREFIX });
        expect(socket.getObjectViewSystem.mock.calls.filter(([type]) => type === 'state')).toHaveLength(1);
    });

    it('lets go of its subscription when it unmounts', async () => {
        const { socket, subscribed } = fakeSocket();
        const handle = await mount(socket, { enabled: true, suchbereich: PREFIX });
        handle.unmount();
        expect(subscribed()).toEqual([]);
    });
});

describe('useCentralServiceMessages — listing', () => {
    it('lists none while every Servicemeldung reports 0', async () => {
        const { socket } = fakeSocket();
        const { result } = await mount(socket, { enabled: true, suchbereich: PREFIX });
        expect(result.current.messages).toEqual([]);
    });

    it('lists an open Servicemeldung with its device from the device object, its text and since', async () => {
        const { socket, report } = fakeSocket();
        const { result } = await mount(socket, { enabled: true, suchbereich: PREFIX });
        await report(`${WTH2}.0.UNREACH_ALARM`, 1);
        expect(result.current.messages).toEqual([
            {
                id: `${WTH2}.0.UNREACH_ALARM`,
                name: 'UNREACH',
                text: 'heating_servicemeldung_unreach',
                device: { id: WTH2, name: 'Thermostat Bad' },
                status: 'offen',
                seit: OCCURRED,
            },
        ]);
    });

    it('marks an acknowledged one and drops it once it reports 0', async () => {
        const { socket, report } = fakeSocket();
        const { result } = await mount(socket, { enabled: true, suchbereich: PREFIX });
        await report(`${FALMOT}.0.UNREACH_ALARM`, 2);
        expect(result.current.messages.map(message => [message.device.name, message.status])).toEqual([
            ['FBZ OG', 'quittiert'],
        ]);
        await report(`${FALMOT}.0.UNREACH_ALARM`, 0);
        expect(result.current.messages).toEqual([]);
    });

    it('shows an unknown name as the data point name without _ALARM', async () => {
        const unknown = `${WTH2}.0.ERROR_NON_FLAT_POSITIONING_ALARM`;
        const { socket, report } = fakeSocket({
            [unknown]: {
                _id: unknown,
                type: 'state',
                common: {
                    name: 'x',
                    type: 'number',
                    role: 'indicator.alarm',
                    read: true,
                    write: true,
                    states: { 0: 'NO ALARM', 1: 'ALARM', 2: 'ACKNOWLEDGED' },
                },
                native: {},
            },
        });
        const { result } = await mount(socket, { enabled: true, suchbereich: PREFIX });
        await report(unknown, 1);
        expect(result.current.messages.map(message => message.text)).toEqual(['ERROR_NON_FLAT_POSITIONING']);
    });

    it('finds the device above a Suchbereich that starts inside it', async () => {
        const { socket, report } = fakeSocket();
        const { result } = await mount(socket, { enabled: true, suchbereich: `${WTH2}.0.` });
        await report(`${WTH2}.0.LOW_BAT_ALARM`, 1);
        expect(result.current.messages.map(message => message.device)).toEqual([{ id: WTH2, name: 'Thermostat Bad' }]);
    });
});

describe('useCentralServiceMessages — Quittieren', () => {
    it('writes 2 with ack false to exactly the one Servicemeldung', async () => {
        const { socket, report } = fakeSocket();
        const { result } = await mount(socket, { enabled: true, suchbereich: PREFIX });
        await report(`${WTH2}.0.UNREACH_ALARM`, 1);
        await report(`${WTH2}.0.LOW_BAT_ALARM`, 1);
        await act(async () => {
            await result.current.acknowledge(`${WTH2}.0.UNREACH_ALARM`);
        });
        expect(socket.setState.mock.calls).toEqual([[`${WTH2}.0.UNREACH_ALARM`, { val: 2, ack: false }]]);
    });

    it('writes nothing for an id that is no enumerated Servicemeldung', async () => {
        const { socket } = fakeSocket();
        const { result } = await mount(socket, { enabled: true, suchbereich: PREFIX });
        await act(async () => {
            await result.current.acknowledge(`${WTH2}.0.UNREACH`);
        });
        expect(socket.setState).not.toHaveBeenCalled();
    });

    it('acknowledges all open ones and leaves the acknowledged out', async () => {
        const { socket, report } = fakeSocket();
        const { result } = await mount(socket, { enabled: true, suchbereich: PREFIX });
        await report(`${WTH2}.0.UNREACH_ALARM`, 1);
        await report(`${WTH2}.0.LOW_BAT_ALARM`, 2);
        await report(`${FALMOT}.0.CONFIG_PENDING_ALARM`, 1);
        await act(async () => {
            await result.current.acknowledgeAll();
        });
        expect(socket.setState.mock.calls).toEqual([
            [`${WTH2}.0.UNREACH_ALARM`, { val: 2, ack: false }],
            [`${FALMOT}.0.CONFIG_PENDING_ALARM`, { val: 2, ack: false }],
        ]);
    });

    it('lists nothing as acknowledged before the central unit reports it', async () => {
        const { socket, report } = fakeSocket();
        const { result } = await mount(socket, { enabled: true, suchbereich: PREFIX });
        await report(`${WTH2}.0.UNREACH_ALARM`, 1);
        await act(async () => {
            await result.current.acknowledge(`${WTH2}.0.UNREACH_ALARM`);
        });
        expect(result.current.messages.map(message => message.status)).toEqual(['offen']);
    });
});

describe('useCentralServiceMessages — an enumeration without answer', () => {
    afterEach(() => vi.useRealTimers());

    it('is not unreachable while it waits, and is after 12 s without an answer', async () => {
        vi.useFakeTimers();
        const { socket } = fakeSocket();
        socket.getObjectViewSystem.mockImplementation(() => new Promise(() => undefined));
        const { result } = await mount(socket, { enabled: true, suchbereich: PREFIX });
        await act(async () => {
            vi.advanceTimersByTime(11_999);
            await Promise.resolve();
        });
        expect(result.current.unreachable).toBe(false);
        await act(async () => {
            vi.advanceTimersByTime(1);
            await Promise.resolve();
        });
        expect(result.current.unreachable).toBe(true);
        expect(result.current.messages).toEqual([]);
    });

    it('is unreachable at once when the server refuses, and reachable again with a new Suchbereich that answers', async () => {
        const { socket } = fakeSocket();
        socket.getObjectViewSystem.mockImplementationOnce(() => Promise.reject(new Error('refused')));
        const handle = await mount(socket, { enabled: true, suchbereich: PREFIX });
        expect(handle.result.current.unreachable).toBe(true);
        await handle.set({ enabled: true, suchbereich: `${WTH2}.` });
        expect(handle.result.current.unreachable).toBe(false);
    });

    it('is never unreachable while it is off', async () => {
        vi.useFakeTimers();
        const { socket } = fakeSocket();
        const { result } = await mount(socket, { enabled: false });
        await act(async () => {
            vi.advanceTimersByTime(60_000);
            await Promise.resolve();
        });
        expect(result.current.unreachable).toBe(false);
    });

    it('lists what answers late, after the 12 s', async () => {
        vi.useFakeTimers();
        const { socket, report } = fakeSocket();
        let answer: () => void = () => undefined;
        const view = socket.getObjectViewSystem.getMockImplementation();
        socket.getObjectViewSystem.mockImplementationOnce(
            (...args) =>
                new Promise(resolve => {
                    answer = () => resolve(view!(...args));
                }),
        );
        const { result } = await mount(socket, { enabled: true, suchbereich: PREFIX });
        await act(async () => {
            vi.advanceTimersByTime(12_000);
            await Promise.resolve();
        });
        expect(result.current.unreachable).toBe(true);
        answer();
        await settle();
        await report(`${WTH2}.0.UNREACH_ALARM`, 1);
        expect(result.current.unreachable).toBe(false);
        expect(result.current.messages.map(message => message.id)).toEqual([`${WTH2}.0.UNREACH_ALARM`]);
    });
});
