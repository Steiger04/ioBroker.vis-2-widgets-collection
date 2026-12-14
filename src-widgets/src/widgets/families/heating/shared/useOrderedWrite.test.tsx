/**
 * Ordered writes at one Sollwert-Geber (ADR-0120 and its Nachtrag 2026-11-29): a list of steps
 * written in order to the Bedeutungen of one Heizzone, unbound and read-only steps skipped, a
 * neutral value through its Wertezuordnung, no waiting for `ack`, locked while it runs, a failed
 * step ending the sequence.
 *
 * @module widgets/families/heating/shared/useOrderedWrite.test
 * @remarks
 * A probe uses the hook inside the real CollectionProvider over a scene; a stand-in socket records
 * the order of its `setState` calls and answers each as the test says.
 */
import { act, useContext, type ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { CollectionContext } from '@/components/CollectionProvider';
import { collectionScene, testScopedMount } from '@/testing/collectionScene';
import { stepWrite, useOrderedWrite, type OrderedWrite, type StepWrite, type WriteStep } from './useOrderedWrite';
import { readZone, type StateValues } from './zoneReading';

import type { WidgetData } from '@iobroker/types-vis-2';

const mountBody = testScopedMount();

/** A stored object as a pick stores it. */
const object = (id: string, type: string, write = true): Record<string, unknown> => ({ _id: id, type, write });

/** One Heizzone: Boost with its duration, Urlaub over the operating mode, a read-only Urlaub temperature. */
const DATA = {
    soll: 'dev.0.room.SET_POINT_TEMPERATURE',
    sollObject: object('dev.0.room.SET_POINT_TEMPERATURE', 'number'),
    boostDauer: 'dev.0.room.BOOST_DURATION',
    boostDauerObject: object('dev.0.room.BOOST_DURATION', 'number'),
    boostDauerZuordnung: { einheit: 'min' },
    boost: 'dev.0.room.BOOST_MODE',
    boostObject: object('dev.0.room.BOOST_MODE', 'boolean'),
    boostZuordnung: { an: [true], aus: [false] },
    betriebsartSetzen: 'dev.0.room.CONTROL_MODE',
    betriebsartSetzenObject: object('dev.0.room.CONTROL_MODE', 'number'),
    // Typed in without the object: text, written into a number data point.
    betriebsartSetzenZuordnung: { auto: ['0'], manuell: ['1'], aus: [] },
    urlaubEnde: 'dev.0.room.PARTY_TIME_END',
    urlaubEndeObject: object('dev.0.room.PARTY_TIME_END', 'string'),
    urlaubEndeZuordnung: { zeitformat: 'YYYY_MM_DD HH:mm' },
    urlaubTemperatur: 'dev.0.room.PARTY_SET_POINT_TEMPERATURE',
    urlaubTemperaturObject: object('dev.0.room.PARTY_SET_POINT_TEMPERATURE', 'number', false),
    // The same Bedeutungen of entry 2, which no step of the unnumbered zone may reach.
    soll2: 'dev.0.e2.SET_POINT_TEMPERATURE',
    soll2Object: object('dev.0.e2.SET_POINT_TEMPERATURE', 'number'),
};

/** The stand-in socket and its recorded `setState`. */
interface StandInSocket {
    socket: Record<string, unknown>;
    setState: ReturnType<typeof vi.fn<(id: string, value: unknown, ack?: boolean) => Promise<void>>>;
}

/** A stand-in socket: the theme reads of the provider, and `setState` answered per call. */
function standInSocket(answer: (id: string) => Promise<void> = () => Promise.resolve()): StandInSocket {
    const setState = vi.fn((id: string, _value: unknown, _ack?: boolean) => answer(id));
    return {
        socket: {
            getState: (): Promise<null> => Promise.resolve(null),
            subscribeState: (): Promise<void> => Promise.resolve(),
            unsubscribeState: (): void => undefined,
            setState,
        },
        setState,
    };
}

/** A promise the test resolves or rejects by hand. */
function deferred(): { promise: Promise<void>; resolve: () => void; reject: (error: Error) => void } {
    let resolve!: () => void;
    let reject!: (error: Error) => void;
    const promise = new Promise<void>((res, rej) => {
        resolve = res;
        reject = rej;
    });
    return { promise, resolve, reject };
}

/** What the probe exposes of the hook, as of its last render. */
let hook: OrderedWrite;

/** A probe using the hook for one entry, as a type uses it. */
const probeOf = (entry?: number) =>
    function Probe(): ReactElement {
        const { widget, values } = useContext(CollectionContext) as unknown as {
            widget: { data: WidgetData };
            values: StateValues;
        };
        hook = useOrderedWrite(readZone(widget.data, values, entry));
        return <span data-writing={hook.writing} />;
    };

/** Mounts the probe over the zone with a stand-in socket. */
function mount(socket: StandInSocket['socket'], entry?: number): HTMLElement {
    const scene = collectionScene('ordered-write', DATA, 20, DATA.soll);
    return mountBody(probeOf(entry), scene, { socket }).container;
}

describe('the step question', () => {
    const zone = readZone(DATA, {});

    it.each<[string, WriteStep, StepWrite]>([
        ['unbound', { field: 'urlaubBeginn', value: '2026_12_24 18:00' }, { exists: false, reason: 'unbound' }],
        ['read-only', { field: 'urlaubTemperatur', value: 17 }, { exists: false, reason: 'readOnly' }],
        [
            'without a neutral value',
            { field: 'betriebsartSetzen', neutral: 'aus' },
            { exists: false, reason: 'noValue' },
        ],
        ['with a value its type does not take', { field: 'soll', value: 'warm' }, { exists: false, reason: 'noValue' }],
        [
            'writable, a neutral value in the type of its object',
            { field: 'betriebsartSetzen', neutral: 'manuell' },
            { exists: true, id: 'dev.0.room.CONTROL_MODE', value: 1 },
        ],
        [
            'writable, a device value',
            { field: 'boostDauer', value: 15 },
            { exists: true, id: 'dev.0.room.BOOST_DURATION', value: 15 },
        ],
    ])('answers a step %s', (_case, step, answer) => {
        expect(stepWrite(zone, step)).toEqual(answer);
    });
});

describe('the order', () => {
    it('writes the steps in the given order, each with `ack: false`, the trigger last', async () => {
        const { socket, setState } = standInSocket();
        mount(socket);

        const result = await act(() =>
            hook.write([
                { field: 'boostDauer', value: 15 },
                { field: 'urlaubEnde', value: '2026_12_27 18:00' },
                { field: 'boost', neutral: 'an' },
            ]),
        );

        expect(setState.mock.calls).toEqual([
            ['dev.0.room.BOOST_DURATION', 15, false],
            ['dev.0.room.PARTY_TIME_END', '2026_12_27 18:00', false],
            ['dev.0.room.BOOST_MODE', true, false],
        ]);
        expect(result).toEqual({ written: ['boostDauer', 'urlaubEnde', 'boost'], skipped: [] });
    });

    it('writes a neutral value as the first device value of its Wertezuordnung, in the type of its object', async () => {
        const { socket, setState } = standInSocket();
        mount(socket);

        await act(() => hook.write([{ field: 'betriebsartSetzen', neutral: 'manuell' }]));

        expect(setState.mock.calls).toEqual([['dev.0.room.CONTROL_MODE', 1, false]]);
    });

    it('writes the next step without waiting for the device to acknowledge the one before', async () => {
        const { socket, setState } = standInSocket();
        mount(socket);

        // No value is ever reported back: the host's values stay as they were.
        await act(() =>
            hook.write([
                { field: 'urlaubEnde', value: '2026_12_27 18:00' },
                { field: 'betriebsartSetzen', neutral: 'auto' },
                { field: 'soll', value: 17 },
            ]),
        );

        expect(setState).toHaveBeenCalledTimes(3);
    });

    it('writes only the Bedeutungen of its own entry', async () => {
        const { socket, setState } = standInSocket();
        mount(socket, 2);

        const result = await act(() =>
            hook.write([
                { field: 'boostDauer', value: 15 },
                { field: 'soll', value: 17 },
            ]),
        );

        expect(setState.mock.calls).toEqual([['dev.0.e2.SET_POINT_TEMPERATURE', 17, false]]);
        expect(result?.skipped).toEqual([{ field: 'boostDauer', reason: 'unbound' }]);
    });
});

describe('skipped steps', () => {
    it('skips unbound, read-only and unmapped steps and reports each', async () => {
        const { socket, setState } = standInSocket();
        mount(socket);

        const result = await act(() =>
            hook.write([
                { field: 'urlaubBeginn', value: '2026_12_24 18:00' },
                { field: 'urlaubEnde', value: '2026_12_27 18:00' },
                { field: 'urlaubTemperatur', value: 17 },
                { field: 'betriebsartSetzen', neutral: 'aus' },
                { field: 'boost', neutral: 'an' },
            ]),
        );

        expect(setState.mock.calls.map(([id]) => id)).toEqual(['dev.0.room.PARTY_TIME_END', 'dev.0.room.BOOST_MODE']);
        expect(result).toEqual({
            written: ['urlaubEnde', 'boost'],
            skipped: [
                { field: 'urlaubBeginn', reason: 'unbound' },
                { field: 'urlaubTemperatur', reason: 'readOnly' },
                { field: 'betriebsartSetzen', reason: 'noValue' },
            ],
        });
    });
});

describe('a failed step', () => {
    it('ends the sequence and reports it; what was written before stays', async () => {
        const error = new Error('permission denied');
        const { socket, setState } = standInSocket(id =>
            id === 'dev.0.room.PARTY_TIME_END' ? Promise.reject(error) : Promise.resolve(),
        );
        mount(socket);

        const result = await act(() =>
            hook.write([
                { field: 'boostDauer', value: 15 },
                { field: 'urlaubEnde', value: '2026_12_27 18:00' },
                { field: 'boost', neutral: 'an' },
            ]),
        );

        expect(setState.mock.calls.map(([id]) => id)).toEqual([
            'dev.0.room.BOOST_DURATION',
            'dev.0.room.PARTY_TIME_END',
        ]);
        expect(result).toEqual({ written: ['boostDauer'], skipped: [], failed: { field: 'urlaubEnde', error } });
    });
});

describe('the lock', () => {
    it('drops a second trigger while a sequence runs, and takes the next one after', async () => {
        const first = deferred();
        let calls = 0;
        const { socket, setState } = standInSocket(() => (calls++ === 0 ? first.promise : Promise.resolve()));
        const container = mount(socket);
        const writing = (): string | null => container.querySelector('span')!.getAttribute('data-writing');

        let running!: Promise<unknown>;
        act(() => {
            running = hook.write([
                { field: 'boostDauer', value: 15 },
                { field: 'boost', neutral: 'an' },
            ]);
        });
        expect(writing()).toBe('true');

        const dropped = await act(() => hook.write([{ field: 'soll', value: 17 }]));
        expect(dropped).toBeUndefined();
        expect(setState.mock.calls.map(([id]) => id)).toEqual(['dev.0.room.BOOST_DURATION']);

        await act(async () => {
            first.resolve();
            await running;
        });
        expect(writing()).toBe('false');
        expect(setState.mock.calls.map(([id]) => id)).toEqual(['dev.0.room.BOOST_DURATION', 'dev.0.room.BOOST_MODE']);

        await act(() => hook.write([{ field: 'soll', value: 17 }]));
        expect(setState).toHaveBeenLastCalledWith('dev.0.room.SET_POINT_TEMPERATURE', 17, false);
    });

    it('opens the lock again after a failed sequence', async () => {
        let calls = 0;
        const { socket, setState } = standInSocket(() =>
            calls++ === 0 ? Promise.reject(new Error('offline')) : Promise.resolve(),
        );
        mount(socket);

        await act(() => hook.write([{ field: 'soll', value: 17 }]));
        await act(() => hook.write([{ field: 'soll', value: 18 }]));

        expect(setState).toHaveBeenLastCalledWith('dev.0.room.SET_POINT_TEMPERATURE', 18, false);
    });
});
