/**
 * useValueState — the hook fabric over the pure transitions.
 *
 * @module core/state/useValueState.hook.test
 * @remarks
 * Pins what the hook adds AROUND {@link module:core/state/useValueState.test} (the pure
 * decision logic): the `updateValue` guards (no OID, read-only, rejected
 * conversion), the optimistic `setState` shape (`.val` + `.lc` sentinel) and the
 * ignore-window echo absorption end-to-end, for both outputs (`hasBackendChange`,
 * `hasForeignChange`), and the immediate option (ADR-0110 Nr. 5). The pure transitions' semantics
 * (ADR-0087) are pinned in the node-project suite; the string case here
 * mirrors it once for the composed path.
 */
import { act } from 'react';
import { createElement, type FC } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CollectionContext } from './CollectionContext';
import { renderComponent, type RenderComponentHandle } from '@/testing/testHarness';
import { VALUE_NOT_CHANGED_TIMESTAMP } from '@/core/util/constants';
import writeSequence, { type SequenceResult } from '@/widgets/families/datetime/shared/writeSequence';
import useValueState, { type UseValueStateOptions, type UseValueStateReturn, type WriteTicket } from './useValueState';
import type { AllCollectionContextProps } from '@/types';

const OID = 'adapter.0.test';

/** Mutable box the stub context reads from — the widget's state.values in miniature. */
interface ContextBox {
    data: Record<string, unknown>;
    values: Record<string, unknown>;
    setState: ReturnType<typeof vi.fn>;
    setValue: ReturnType<typeof vi.fn>;
}

const makeBox = (data: Record<string, unknown>, values: Record<string, unknown> = {}): ContextBox => {
    const box = {} as ContextBox;

    box.data = data;
    box.values = values;
    box.setValue = vi.fn();
    box.setState = vi.fn(
        (updater: (prev: { values: Record<string, unknown> }) => { values: Record<string, unknown> }) => {
            // Apply like the real widget: the merged values land in state.values.
            box.values = updater({ values: box.values }).values ?? box.values;
        },
    );

    return box;
};

const makeContext = (box: ContextBox): AllCollectionContextProps =>
    ({
        widget: { data: box.data },
        get values(): Record<string, unknown> {
            return box.values;
        },
        getPropertyValue: (name: string): unknown => box.values[`${box.data[name]}.val`],
        setState: box.setState,
        setValue: box.setValue,
    }) as unknown as AllCollectionContextProps;

interface Mounted {
    captured: { current?: UseValueStateReturn<true> };
    /** How often the hook's component rendered. */
    renders: { count: number };
    rerender: () => void;
    unmount: () => void;
}

const mount = (box: ContextBox, options?: UseValueStateOptions): Mounted => {
    // Typed as confirmed: without the request `updateValue` hands back nothing, which the tests check.
    const captured: { current?: UseValueStateReturn<true> } = {};
    const renders = { count: 0 };

    const Inner: FC = () => {
        renders.count += 1;
        captured.current = useValueState('oid', options);
        return null;
    };

    const Probe: FC<{ context: AllCollectionContextProps }> = ({ context }) =>
        createElement(CollectionContext.Provider, { value: context }, createElement(Inner));

    const handle: RenderComponentHandle<{ context: AllCollectionContextProps }> = renderComponent(Probe, {
        context: makeContext(box),
    });

    return {
        captured,
        renders,
        rerender: (): void => handle.rerender({ context: makeContext(box) }),
        unmount: (): void => handle.unmount(),
    };
};

const numberOid = (): Record<string, unknown> => ({
    oid: OID,
    oidObject: { _id: OID, type: 'number', write: true },
    delay: 0,
});

const stringOid = (): Record<string, unknown> => ({
    oid: OID,
    oidObject: { _id: OID, type: 'string', write: true },
    delay: 0,
});

const flushWrites = async (ms: number): Promise<void> => {
    await act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
    });
};

describe('useValueState hook', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('returns the bound value from the context', () => {
        const box = makeBox(stringOid(), { [`${OID}.val`]: 'hallo' });
        const { captured, unmount } = mount(box);

        expect(captured.current?.value).toBe('hallo');
        unmount();
    });

    it('updateValue is a no-op without a bound OID object', () => {
        const box = makeBox({ oid: 'nothing_selected' });
        const { captured, unmount } = mount(box);

        act(() => {
            captured.current?.updateValue('x');
        });

        expect(box.setState).not.toHaveBeenCalled();
        unmount();
    });

    it('writes nothing for a stored id whose object is gone (a pick without a usable object)', async () => {
        const box = makeBox({ oid: OID, delay: 0 });
        const { captured, unmount } = mount(box);

        act(() => {
            captured.current?.updateValue('x');
            captured.current?.updateValue('y', { immediate: true });
        });
        await flushWrites(1000);

        expect(box.setValue).not.toHaveBeenCalled();
        expect(box.setState).not.toHaveBeenCalled();
        unmount();
    });

    it('updateValue never writes to a read-only state (write === false)', () => {
        const box = makeBox({ oid: OID, oidObject: { _id: OID, type: 'string', write: false }, delay: 0 });
        const { captured, unmount } = mount(box);

        act(() => {
            captured.current?.updateValue('x');
        });

        expect(box.setState).not.toHaveBeenCalled();
        expect(box.setValue).not.toHaveBeenCalled();
        unmount();
    });

    it.each([
        ['onlyDisplay', true, { onlyDisplay: true, oidObject: { _id: OID, type: 'string', write: true } }],
        [
            'a non-writable bound object (write === false)',
            true,
            { oidObject: { _id: OID, type: 'string', write: false } },
        ],
        ['a writable bound object', false, { oidObject: { _id: OID, type: 'string', write: true } }],
        ['a bound object without write (writable by convention)', false, { oidObject: { _id: OID, type: 'string' } }],
        // The lock follows the object actually bound, not the root `write` copy.
        [
            'a stale root write === false over a writable object',
            false,
            { write: false, oidObject: { _id: OID, type: 'string', write: true } },
        ],
    ])('locked (Sperre) for %s is %s', (_case, locked, data) => {
        const box = makeBox({ oid: OID, delay: 0, ...data });
        const { captured, unmount } = mount(box);

        expect(captured.current?.locked).toBe(locked);
        unmount();
    });

    it('Sperre ist weiter als der Guard: onlyDisplay locks, yet updateValue still writes a writable object', async () => {
        // A leaked onlyDisplay on a Light2 Hilfs-OID (ADR-0096, no heal) must not stop its writes.
        const box = makeBox({ ...stringOid(), onlyDisplay: true });
        const { captured, unmount } = mount(box);

        expect(captured.current?.locked).toBe(true);

        act(() => {
            captured.current?.updateValue('neu');
        });
        await flushWrites(1);

        expect(box.values[`${OID}.val`]).toBe('neu');
        expect(box.setValue).toHaveBeenCalledWith(OID, 'neu');
        unmount();
    });

    it('updateValue drops values that fail type conversion', () => {
        const box = makeBox(numberOid());
        const { captured, unmount } = mount(box);

        act(() => {
            captured.current?.updateValue('not-a-number');
        });

        expect(box.setState).not.toHaveBeenCalled();
        unmount();
    });

    it('updateValue applies the optimistic state shape and writes through the debounce', async () => {
        const box = makeBox(stringOid());
        const { captured, rerender, unmount } = mount(box);

        act(() => {
            captured.current?.updateValue('neu');
        });

        // Optimistic shape: value under `.val`, own-write sentinel under `.lc`.
        expect(box.values[`${OID}.val`]).toBe('neu');
        expect(box.values[`${OID}.lc`]).toBe(VALUE_NOT_CHANGED_TIMESTAMP);

        rerender();
        expect(captured.current?.value).toBe('neu');

        await flushWrites(1);
        expect(box.setValue).toHaveBeenCalledWith(OID, 'neu');
        unmount();
    });

    it('absorbs the own write echo and flags a later foreign numeric change', async () => {
        const box = makeBox(numberOid(), { [`${OID}.lc`]: 1000, [`${OID}.val`]: 5 });
        const { captured, rerender, unmount } = mount(box);

        // First observation initialises without flagging.
        rerender();
        expect(captured.current?.hasBackendChange).toBe(false);

        act(() => {
            captured.current?.updateValue(6);
        });
        await flushWrites(1);

        // Echo inside the ignore window: absorbed. NOTE the window quirk this pins:
        // delay 0 is falsy, so `Number(delay) || 300` makes the effective delay 300
        // → the window is 300 + 1500 = 1800 ms (the write itself still debounces
        // with 0 — useDebounce keeps an explicit 0).
        box.values = { ...box.values, [`${OID}.lc`]: 2000, [`${OID}.val`]: 6 };
        await flushWrites(100);
        rerender();
        expect(captured.current?.hasBackendChange).toBe(false);

        // Foreign change past the window: flagged (numeric delta ≥ 1).
        box.values = { ...box.values, [`${OID}.lc`]: 3000, [`${OID}.val`]: 42 };
        await flushWrites(2500);
        rerender();
        expect(captured.current?.hasBackendChange).toBe(true);
        unmount();
    });

    it('flags a foreign string change past the window (ADR-0087)', async () => {
        const box = makeBox(stringOid(), { [`${OID}.lc`]: 1000, [`${OID}.val`]: 'an' });
        const { captured, rerender, unmount } = mount(box);

        rerender(); // first observation
        box.values = { ...box.values, [`${OID}.lc`]: 2000, [`${OID}.val`]: 'aus' };
        await flushWrites(2000);
        rerender();

        // One non-coercing side ('an'/'aus') → any change is significant.
        expect(captured.current?.hasBackendChange).toBe(true);
        unmount();
    });

    it('stays true across two consecutive foreign changes — a state, not an event', async () => {
        const box = makeBox(numberOid(), { [`${OID}.lc`]: 1000, [`${OID}.val`]: 10 });
        const { captured, rerender, unmount } = mount(box);

        rerender(); // first observation
        box.values = { ...box.values, [`${OID}.lc`]: 2000, [`${OID}.val`]: 20 };
        await flushWrites(2000);
        rerender();
        expect(captured.current?.hasBackendChange).toBe(true);

        // The second foreign change does NOT toggle the flag: a consumer effect
        // keyed on the flag alone never re-runs — it must key on the value too.
        box.values = { ...box.values, [`${OID}.lc`]: 3000, [`${OID}.val`]: 30 };
        await flushWrites(2000);
        rerender();
        expect(captured.current?.hasBackendChange).toBe(true);
        expect(captured.current?.value).toBe(30);
        unmount();
    });

    it('flags sub-unit jitter as a Fremdänderung, not as significant (ADR-0087 addendum)', async () => {
        const box = makeBox(numberOid(), { [`${OID}.lc`]: 1000, [`${OID}.val`]: 0.2 });
        const { captured, rerender, unmount } = mount(box);

        rerender(); // first observation
        expect(captured.current?.hasForeignChange).toBe(false);

        box.values = { ...box.values, [`${OID}.lc`]: 2000, [`${OID}.val`]: 0.7 };
        await flushWrites(2000);
        rerender();

        expect(captured.current?.hasForeignChange).toBe(true);
        expect(captured.current?.hasBackendChange).toBe(false);
        unmount();
    });

    it('absorbs the own write echo for hasForeignChange too', async () => {
        const box = makeBox(numberOid(), { [`${OID}.lc`]: 1000, [`${OID}.val`]: 0.2 });
        const { captured, rerender, unmount } = mount(box);

        rerender(); // first observation
        act(() => {
            captured.current?.updateValue(0.5);
        });
        rerender();
        expect(captured.current?.hasForeignChange).toBe(false);

        // Echo inside the 1800 ms window (see the quirk above): absorbed.
        box.values = { ...box.values, [`${OID}.lc`]: 2000, [`${OID}.val`]: 0.4 };
        await flushWrites(100);
        rerender();
        expect(captured.current?.hasForeignChange).toBe(false);
        unmount();
    });

    it('weighs a change after the window against the own write, even unrendered', async () => {
        const box = makeBox(numberOid(), { [`${OID}.lc`]: 1000, [`${OID}.val`]: 5 });
        const { captured, rerender, unmount } = mount(box);

        rerender(); // first observation
        act(() => {
            captured.current?.updateValue(6);
        });

        // No render in between: the own write was never observed. The next change lands after
        // the window with the value of the own write — a Fremdänderung, but no significant one.
        box.values = { ...box.values, [`${OID}.lc`]: 2000, [`${OID}.val`]: 6 };
        await flushWrites(2500);
        rerender();
        expect(captured.current?.hasForeignChange).toBe(true);
        expect(captured.current?.hasBackendChange).toBe(false);
        unmount();
    });

    it('closes the ignore window on time: a change right after it is a Fremdänderung', async () => {
        const box = makeBox(numberOid(), { [`${OID}.lc`]: 1000, [`${OID}.val`]: 5 });
        const { captured, rerender, unmount } = mount(box);

        rerender(); // first observation
        act(() => {
            captured.current?.updateValue(6);
        });
        rerender();

        // 1799 ms: still inside the 1800 ms window.
        await flushWrites(1799);
        box.values = { ...box.values, [`${OID}.lc`]: 2000, [`${OID}.val`]: 7 };
        rerender();
        expect(captured.current?.hasForeignChange).toBe(false);

        // 1800 ms: the window is closed.
        await flushWrites(1);
        box.values = { ...box.values, [`${OID}.lc`]: 3000, [`${OID}.val`]: 8 };
        rerender();
        expect(captured.current?.hasForeignChange).toBe(true);
        unmount();
    });
});

describe('useValueState hook — the immediate option (ticket 06)', () => {
    const IMMEDIATE = { immediate: true };

    /** A writable string OID behind the given write interval. */
    const stringOidWith = (writeInterval: Record<string, unknown>): Record<string, unknown> => ({
        oid: OID,
        oidObject: { _id: OID, type: 'string', write: true },
        ...writeInterval,
    });

    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('sends at once, past the debounce, and keeps the optimistic patch', () => {
        const box = makeBox(stringOidWith({ delay: 1000 }));
        const { captured, unmount } = mount(box);

        act(() => {
            captured.current?.updateValue('neu', IMMEDIATE);
        });

        expect(box.setValue.mock.calls).toEqual([[OID, 'neu']]);
        expect(box.values[`${OID}.val`]).toBe('neu');
        expect(box.values[`${OID}.lc`]).toBe(VALUE_NOT_CHANGED_TIMESTAMP);
        unmount();
    });

    it('sends each value once, in order, and the debounce adds nothing later', async () => {
        const box = makeBox(stringOidWith({}));
        const { captured, unmount } = mount(box);

        act(() => {
            captured.current?.updateValue('erster', IMMEDIATE);
            captured.current?.updateValue('zweiter', IMMEDIATE);
        });
        expect(box.setValue.mock.calls).toEqual([
            [OID, 'erster'],
            [OID, 'zweiter'],
        ]);

        await flushWrites(5000);

        expect(box.setValue).toHaveBeenCalledTimes(2);
        unmount();
    });

    it.each([
        ['debounce', {}],
        ['throttle', { sampleInterval: true, sampleIntervalValue: 200 }],
    ])('%s: a waiting value is dropped, not sent afterwards', async (_case, writeInterval) => {
        const box = makeBox(stringOidWith(writeInterval));
        const { captured, unmount } = mount(box);

        act(() => {
            captured.current?.updateValue('wartend');
        });
        await flushWrites(100);
        act(() => {
            captured.current?.updateValue('sofort', IMMEDIATE);
        });
        await flushWrites(5000);

        expect(box.setValue.mock.calls).toEqual([[OID, 'sofort']]);
        unmount();
    });

    it.each([
        ['debounce', {}, 300],
        ['throttle', { sampleInterval: true, sampleIntervalValue: 200 }, 200],
    ])('%s: the next plain value waits its interval again', async (_case, writeInterval, interval) => {
        const box = makeBox(stringOidWith(writeInterval));
        const { captured, unmount } = mount(box);

        act(() => {
            captured.current?.updateValue('sofort', IMMEDIATE);
            captured.current?.updateValue('danach');
        });
        await flushWrites(interval - 1);
        expect(box.setValue.mock.calls).toEqual([[OID, 'sofort']]);

        await flushWrites(1);
        expect(box.setValue.mock.calls).toEqual([
            [OID, 'sofort'],
            [OID, 'danach'],
        ]);
        unmount();
    });

    it('a plain value without the option still waits', async () => {
        const box = makeBox(stringOidWith({}));
        const { captured, unmount } = mount(box);

        act(() => {
            captured.current?.updateValue('neu', { immediate: false });
        });
        expect(box.setValue).not.toHaveBeenCalled();

        await flushWrites(300);
        expect(box.setValue.mock.calls).toEqual([[OID, 'neu']]);
        unmount();
    });

    it('converts the value like the debounced write', () => {
        const box = makeBox({ ...numberOid(), delay: 300 });
        const { captured, unmount } = mount(box);

        act(() => {
            captured.current?.updateValue('5', IMMEDIATE);
        });

        expect(box.setValue.mock.calls).toEqual([[OID, 5]]);
        unmount();
    });

    it.each([
        ['no bound object', { oid: 'nothing_selected' }, 'x'],
        [
            'a read-only object (write === false)',
            { oid: OID, oidObject: { _id: OID, type: 'string', write: false } },
            'x',
        ],
        ['a failed conversion', numberOid(), 'not-a-number'],
    ])('the guards hold: %s sends nothing', (_case, data, value) => {
        const box = makeBox(data);
        const { captured, unmount } = mount(box);

        act(() => {
            captured.current?.updateValue(value, IMMEDIATE);
        });

        expect(box.setState).not.toHaveBeenCalled();
        expect(box.setValue).not.toHaveBeenCalled();
        unmount();
    });

    it('a failed conversion leaves a waiting value alone', async () => {
        const box = makeBox({ ...numberOid(), delay: 300 });
        const { captured, unmount } = mount(box);

        act(() => {
            captured.current?.updateValue(7);
            captured.current?.updateValue('not-a-number', IMMEDIATE);
        });
        await flushWrites(300);

        expect(box.setValue.mock.calls).toEqual([[OID, 7]]);
        unmount();
    });

    it('the echo of an immediate value is no Fremdänderung, a later change is (ADR-0087)', async () => {
        const box = makeBox(numberOid(), { [`${OID}.lc`]: 1000, [`${OID}.val`]: 5 });
        const { captured, rerender, unmount } = mount(box);

        rerender(); // first observation
        act(() => {
            captured.current?.updateValue(6, IMMEDIATE);
        });
        rerender();

        // Echo inside the 1800 ms window (delay 0 counts as 300 there, see above): absorbed.
        box.values = { ...box.values, [`${OID}.lc`]: 2000, [`${OID}.val`]: 6 };
        await flushWrites(100);
        rerender();
        expect(captured.current?.hasForeignChange).toBe(false);
        expect(captured.current?.hasBackendChange).toBe(false);

        box.values = { ...box.values, [`${OID}.lc`]: 3000, [`${OID}.val`]: 42 };
        await flushWrites(2500);
        rerender();
        expect(captured.current?.hasForeignChange).toBe(true);
        expect(captured.current?.hasBackendChange).toBe(true);
        unmount();
    });
});

describe('useValueState hook — write interval (delayFields defaults)', () => {
    /** A writable string OID with the given write-interval configuration — and nothing else. */
    const stringOidWith = (writeInterval: Record<string, unknown>): Record<string, unknown> => ({
        oid: OID,
        oidObject: { _id: OID, type: 'string', write: true },
        ...writeInterval,
    });

    /** Writes 'neu', then takes the backend writes made so far at each elapsed time (ms, ascending). */
    const writesAt = async (data: Record<string, unknown>, checkpoints: number[]): Promise<unknown[][][]> => {
        const box = makeBox(data);
        const { captured, unmount } = mount(box);

        act(() => {
            captured.current?.updateValue('neu');
        });

        const snapshots: unknown[][][] = [];
        let elapsed = 0;
        for (const checkpoint of checkpoints) {
            await flushWrites(checkpoint - elapsed);
            elapsed = checkpoint;
            snapshots.push([...box.setValue.mock.calls]);
        }
        unmount();

        return snapshots;
    };

    /** The one backend write of 'neu'. */
    const WRITTEN = [[OID, 'neu']];

    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it.each([
        ['missing', {}],
        ['blank', { delay: '' }],
        ['not a number', { delay: 'soon' }],
    ])('debounces with the 300 ms field default when the delay is %s', async (_case, writeInterval) => {
        // Nothing written at 299 ms, the write at 300 ms.
        expect(await writesAt(stringOidWith(writeInterval), [299, 300])).toEqual([[], WRITTEN]);
    });

    it('keeps an explicit delay of 0: the write goes out at once', async () => {
        expect(await writesAt(stringOidWith({ delay: 0 }), [1])).toEqual([WRITTEN]);
    });

    it('throttles with the 200 ms field default when sampling without an interval', async () => {
        // Trailing throttle: nothing written at 199 ms, the write at 200 ms.
        expect(await writesAt(stringOidWith({ sampleInterval: true }), [199, 200])).toEqual([[], WRITTEN]);
    });
});

describe('useValueState hook — confirmed writing on request (ADR-0144)', () => {
    const CONFIRM: UseValueStateOptions = { confirm: { deadline: 5000 } };
    const IMMEDIATE = { immediate: true };

    /** A number OID with a reported value, lc and ts; the socket answers every write at once. */
    const reportedBox = (): ContextBox => {
        const box = makeBox(numberOid(), { [`${OID}.val`]: 5, [`${OID}.lc`]: 1000, [`${OID}.ts`]: 1000 });
        box.setValue.mockImplementation(() => Promise.resolve());
        return box;
    };

    /** The backend reports the state: a new ts always, a new lc only with a changed value. */
    const report = (box: ContextBox, val: unknown, ts: number, lc?: number): void => {
        box.values = {
            ...box.values,
            [`${OID}.val`]: val,
            [`${OID}.ts`]: ts,
            [`${OID}.lc`]: lc ?? box.values[`${OID}.lc`],
        };
    };

    /** Sends a value through the chain and keeps its ticket. */
    const send = (mounted: Mounted, value: number, options?: { immediate?: boolean }): WriteTicket | undefined => {
        let ticket: WriteTicket | undefined;
        act(() => {
            ticket = mounted.captured.current?.updateValue(value, options);
        });
        return ticket;
    };

    /** What a ticket's promise has settled to so far: its result, or `'open'` while it is undecided. */
    const peek = <T>(promise: Promise<T> | undefined): Promise<T | 'open' | undefined> =>
        Promise.race([promise, Promise.resolve('open' as const)]);

    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('says saved for an echo with a new ts within the deadline (4.9 s)', async () => {
        const box = reportedBox();
        const mounted = mount(box, CONFIRM);
        mounted.rerender(); // first observation

        const ticket = send(mounted, 6, IMMEDIATE);
        await flushWrites(0);
        mounted.rerender();
        await expect(ticket?.taken).resolves.toBe(true);
        expect(await peek(ticket?.outcome)).toBe('open');

        await flushWrites(4900);
        report(box, 6, 5900, 5900);
        mounted.rerender();
        await flushWrites(0);

        await expect(ticket?.outcome).resolves.toBe('saved');
        mounted.unmount();
    });

    it('says not saved without an echo within the deadline (5.1 s) and takes the value back', async () => {
        const box = reportedBox();
        const mounted = mount(box, CONFIRM);
        mounted.rerender();

        const ticket = send(mounted, 6, IMMEDIATE);
        await flushWrites(5100);
        mounted.rerender();

        await expect(ticket?.taken).resolves.toBe(true);
        await expect(ticket?.outcome).resolves.toBe('notSaved');
        expect(mounted.captured.current?.value).toBe(5);
        expect(mounted.captured.current?.hasForeignChange).toBe(false);
        mounted.unmount();
    });

    it('takes a rejected value back to the value last reported', async () => {
        const box = reportedBox();
        box.setValue.mockImplementation(() => Promise.reject(new Error('permissionError')));
        const mounted = mount(box, CONFIRM);
        mounted.rerender();

        const ticket = send(mounted, 6, IMMEDIATE);
        await flushWrites(0);
        mounted.rerender();

        await expect(ticket?.taken).resolves.toBe(false);
        await expect(ticket?.outcome).resolves.toBe('notSaved');
        expect(mounted.captured.current?.value).toBe(5);
        expect(box.values[`${OID}.lc`]).toBe(1000);
        expect(mounted.captured.current?.hasForeignChange).toBe(false);
        mounted.unmount();
    });

    it('keeps a newer report over a rejected value', async () => {
        const box = reportedBox();
        let reject: (error: Error) => void = () => undefined;
        box.setValue.mockImplementation(
            () =>
                new Promise<void>((_resolve, rejectWith) => {
                    reject = rejectWith;
                }),
        );
        const mounted = mount(box, CONFIRM);
        mounted.rerender();

        const ticket = send(mounted, 6, IMMEDIATE);
        await flushWrites(100);
        report(box, 9, 2000, 2000);
        mounted.rerender();
        await act(async () => {
            reject(new Error('permissionError'));
            await Promise.resolve();
        });
        mounted.rerender();

        await expect(ticket?.outcome).resolves.toBe('notSaved');
        expect(mounted.captured.current?.value).toBe(9);
        mounted.unmount();
    });

    it('takes no value back when a newer value was given since', async () => {
        const box = reportedBox();
        box.setValue
            .mockImplementationOnce(() => Promise.reject(new Error('permissionError')))
            .mockImplementation(() => new Promise<void>(() => undefined));
        const mounted = mount(box, CONFIRM);
        mounted.rerender();

        let first: WriteTicket | undefined;
        let second: WriteTicket | undefined;
        act(() => {
            first = mounted.captured.current?.updateValue(6, IMMEDIATE);
            second = mounted.captured.current?.updateValue(7, IMMEDIATE);
        });
        await flushWrites(0);
        mounted.rerender();

        await expect(first?.outcome).resolves.toBe('notSaved');
        expect(mounted.captured.current?.value).toBe(7);
        expect(box.setValue.mock.calls).toEqual([
            [OID, 6],
            [OID, 7],
        ]);
        expect(await peek(second?.taken)).toBe('open');
        expect(await peek(second?.outcome)).toBe('open');
        mounted.unmount();
    });

    it('never counts the echo as a Fremdänderung, also after the ignore window', async () => {
        const box = reportedBox();
        const mounted = mount(box, CONFIRM);
        mounted.rerender();

        const ticket = send(mounted, 6, IMMEDIATE);
        // The ignore window closes after 1800 ms (delay 0 counts as 300 there); the echo comes at 3 s.
        await flushWrites(3000);
        report(box, 6, 4000, 4000);
        mounted.rerender();
        await flushWrites(0);

        expect(mounted.captured.current?.hasForeignChange).toBe(false);
        expect(mounted.captured.current?.hasBackendChange).toBe(false);
        await expect(ticket?.outcome).resolves.toBe('saved');

        // A later change by someone else is one again.
        report(box, 42, 9000, 9000);
        mounted.rerender();
        expect(mounted.captured.current?.hasForeignChange).toBe(true);
        mounted.unmount();
    });

    it('recognises an unchanged value by its new ts alone (the lc stays)', async () => {
        const box = reportedBox();
        const mounted = mount(box, CONFIRM);
        mounted.rerender();

        const ticket = send(mounted, 5, IMMEDIATE);
        await flushWrites(2500);
        report(box, 5, 3500, 1000);
        mounted.rerender();
        await flushWrites(0);

        await expect(ticket?.outcome).resolves.toBe('saved');
        expect(mounted.captured.current?.hasForeignChange).toBe(false);
        mounted.unmount();
    });

    it('says saved for an echo that arrives before the answer, once the answer comes', async () => {
        const box = reportedBox();
        let answer: () => void = () => undefined;
        box.setValue.mockImplementation(
            () =>
                new Promise<void>(resolve => {
                    answer = resolve;
                }),
        );
        const mounted = mount(box, CONFIRM);
        mounted.rerender();

        const ticket = send(mounted, 6, IMMEDIATE);
        report(box, 6, 1100, 1100);
        mounted.rerender();
        await flushWrites(0);
        expect(await peek(ticket?.taken)).toBe('open');
        expect(await peek(ticket?.outcome)).toBe('open');

        await act(async () => {
            answer();
            await Promise.resolve();
        });
        mounted.rerender();

        await expect(ticket?.taken).resolves.toBe(true);
        await expect(ticket?.outcome).resolves.toBe('saved');
        mounted.unmount();
    });

    it('says not saved for a closed connection (NOT_CONNECTED)', async () => {
        const box = reportedBox();
        box.setValue.mockImplementation(() => Promise.reject(new Error('NOT_CONNECTED')));
        const mounted = mount(box, CONFIRM);
        mounted.rerender();

        const ticket = send(mounted, 6, IMMEDIATE);
        await flushWrites(0);
        mounted.rerender();

        await expect(ticket?.taken).resolves.toBe(false);
        await expect(ticket?.outcome).resolves.toBe('notSaved');
        expect(mounted.captured.current?.value).toBe(5);
        mounted.unmount();
    });

    it('gives a value the debounce drops no outcome; the last one sent counts', async () => {
        const box = reportedBox();
        box.data = { ...box.data, delay: 300 };
        const mounted = mount(box, CONFIRM);
        mounted.rerender();

        const dropped = send(mounted, 6);
        const sent = send(mounted, 7);
        mounted.rerender();
        expect(box.setValue).not.toHaveBeenCalled();
        expect(await peek(sent?.outcome)).toBe('open');
        await expect(dropped?.outcome).resolves.toBe('dropped');
        await expect(dropped?.taken).resolves.toBe(false);

        await flushWrites(300);
        expect(box.setValue.mock.calls).toEqual([[OID, 7]]);
        report(box, 7, 1500, 1500);
        mounted.rerender();
        await flushWrites(0);
        await expect(sent?.outcome).resolves.toBe('saved');
        mounted.unmount();
    });

    it('takes the echoes in order when two values are on their way', async () => {
        const box = reportedBox();
        const mounted = mount(box, CONFIRM);
        mounted.rerender();

        const first = send(mounted, 6, IMMEDIATE);
        const second = send(mounted, 7, IMMEDIATE);
        await flushWrites(0);
        report(box, 6, 1100, 1100);
        mounted.rerender();
        await flushWrites(0);
        await expect(first?.outcome).resolves.toBe('saved');
        await expect(second?.taken).resolves.toBe(true);
        expect(await peek(second?.outcome)).toBe('open');

        report(box, 7, 1200, 1200);
        mounted.rerender();
        await flushWrites(0);
        await expect(second?.outcome).resolves.toBe('saved');
        expect(mounted.captured.current?.hasForeignChange).toBe(false);
        mounted.unmount();
    });

    it('sends a value still waiting at the unmount and leaves its outcome open: no deadline, no take-back', async () => {
        const box = reportedBox();
        const mounted = mount(box, CONFIRM);
        mounted.rerender();

        const ticket = send(mounted, 6); // waits in the debounce
        let outcome: string | undefined;
        void ticket?.outcome.then(result => {
            outcome = result;
        });
        mounted.unmount();
        expect(box.setValue.mock.calls).toEqual([[OID, 6]]);
        const patches = box.setState.mock.calls.length;
        await flushWrites(6000);

        expect(outcome).toBeUndefined();
        expect(box.setState.mock.calls.length).toBe(patches);
        await expect(ticket?.taken).resolves.toBe(true);
    });

    it('counts a value the context does not send as neither taken nor saved, and takes it back', async () => {
        const box = reportedBox();
        box.setValue.mockImplementation(() => undefined);
        const mounted = mount(box, CONFIRM);
        mounted.rerender();

        const ticket = send(mounted, 6, IMMEDIATE);
        await flushWrites(0);
        mounted.rerender();

        await expect(ticket?.taken).resolves.toBe(false);
        await expect(ticket?.outcome).resolves.toBe('notSaved');
        expect(mounted.captured.current?.value).toBe(5);
        mounted.unmount();
    });

    it("tells the outcome by the ticket only: the socket's answer renders nothing", async () => {
        const box = reportedBox();
        let answer: () => void = () => undefined;
        box.setValue.mockImplementation(
            () =>
                new Promise<void>(resolve => {
                    answer = resolve;
                }),
        );
        const mounted = mount(box, CONFIRM);
        mounted.rerender();

        const ticket = send(mounted, 6, IMMEDIATE);
        await flushWrites(0);
        const sent = mounted.renders.count;

        await act(async () => {
            answer();
            await Promise.resolve();
        });
        await expect(ticket?.taken).resolves.toBe(true);
        expect(mounted.renders.count).toBe(sent);
        expect(await peek(ticket?.outcome)).toBe('open');
        mounted.unmount();
    });

    it('changes nothing without the request: no ticket, a rejected value stays', async () => {
        const box = reportedBox();
        box.setValue.mockImplementation(() => Promise.reject(new Error('permissionError')));
        const mounted = mount(box);
        mounted.rerender();

        const ticket = send(mounted, 6, IMMEDIATE);
        await flushWrites(6000);
        mounted.rerender();

        expect(ticket).toBeUndefined();
        expect(mounted.captured.current?.value).toBe(6);
        mounted.unmount();
    });
});

describe('writeSequence — a sequence rides the Schreibkette (ADR-0144 Nr. 6, ADR-0134 Nachtrag)', () => {
    const VON = 'adapter.0.von';
    const BIS = 'adapter.0.bis';
    const AKTIV = 'adapter.0.aktiv';
    const CONFIRM: UseValueStateOptions = { confirm: { deadline: 5000 } };

    interface Chains {
        von?: UseValueStateReturn<true>;
        bis?: UseValueStateReturn<true>;
        aktiv?: UseValueStateReturn<true>;
    }

    /** Three Stellwerte of one widget, each through its own chain with confirmed writing. */
    const mountThree = (box: ContextBox): { chains: Chains; unmount: () => void } => {
        const chains: Chains = {};
        const Inner: FC = () => {
            chains.von = useValueState('von', CONFIRM);
            chains.bis = useValueState('bis', CONFIRM);
            chains.aktiv = useValueState('aktiv', CONFIRM);
            return null;
        };
        const Probe: FC<{ context: AllCollectionContextProps }> = ({ context }) =>
            createElement(CollectionContext.Provider, { value: context }, createElement(Inner));
        const handle = renderComponent(Probe, { context: makeContext(box) });
        return { chains, unmount: (): void => handle.unmount() };
    };

    /** The socket's answers, one per write, given by the test. */
    const answers = (box: ContextBox): { answer: (index: number) => void; reject: (index: number) => void } => {
        const pending: { resolve: () => void; reject: (error: Error) => void }[] = [];
        box.setValue.mockImplementation(
            () =>
                new Promise<void>((resolve, reject) => {
                    pending.push({ resolve, reject });
                }),
        );
        return {
            answer: (index: number): void => pending[index].resolve(),
            reject: (index: number): void => pending[index].reject(new Error('permissionError')),
        };
    };

    /** Gives the socket's answer and lets the chain take it. */
    const settle = async (give: () => void): Promise<void> => {
        await act(async () => {
            give();
            await Promise.resolve();
        });
    };

    const threeBox = (delay = 0): ContextBox =>
        makeBox(
            {
                von: VON,
                vonObject: { _id: VON, type: 'string', write: true },
                bis: BIS,
                bisObject: { _id: BIS, type: 'string', write: true },
                aktiv: AKTIV,
                aktivObject: { _id: AKTIV, type: 'boolean', write: true },
                delay,
            },
            {
                [`${VON}.val`]: '07:00',
                [`${VON}.lc`]: 1000,
                [`${VON}.ts`]: 1000,
                [`${BIS}.val`]: '08:00',
                [`${BIS}.lc`]: 1000,
                [`${BIS}.ts`]: 1000,
                [`${AKTIV}.val`]: false,
                [`${AKTIV}.lc`]: 1000,
                [`${AKTIV}.ts`]: 1000,
            },
        );

    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('writes in a fixed order, each further step only after the socket answered the one before', async () => {
        const box = threeBox();
        const { answer } = answers(box);
        const { chains, unmount } = mountThree(box);

        let result: SequenceResult | undefined;
        act(() => {
            void writeSequence(
                [
                    { chain: chains.von!, value: '22:00' },
                    { chain: chains.bis!, value: '06:00' },
                    { chain: chains.aktiv!, value: true },
                ],
                { immediate: true },
            ).then(r => {
                result = r;
            });
        });
        await flushWrites(0);
        expect(box.setValue.mock.calls).toEqual([[VON, '22:00']]);

        await settle(() => answer(0));
        await flushWrites(0);
        expect(box.setValue.mock.calls).toEqual([
            [VON, '22:00'],
            [BIS, '06:00'],
        ]);

        await settle(() => answer(1));
        await flushWrites(0);
        expect(box.setValue.mock.calls).toEqual([
            [VON, '22:00'],
            [BIS, '06:00'],
            [AKTIV, true],
        ]);

        await settle(() => answer(2));
        await flushWrites(0);
        expect(result?.stoppedAt).toBeUndefined();
        expect(result?.tickets).toHaveLength(3);
        unmount();
    });

    it('sends the first step after the chain’s rest, the next ones at once', async () => {
        const box = threeBox(300);
        const { answer } = answers(box);
        const { chains, unmount } = mountThree(box);

        act(() => {
            void writeSequence([
                { chain: chains.von!, value: '22:00' },
                { chain: chains.bis!, value: '06:00' },
            ]);
        });
        await flushWrites(299);
        expect(box.setValue).not.toHaveBeenCalled();
        await flushWrites(1);
        expect(box.setValue.mock.calls).toEqual([[VON, '22:00']]);

        await settle(() => answer(0));
        await flushWrites(0);
        expect(box.setValue.mock.calls).toEqual([
            [VON, '22:00'],
            [BIS, '06:00'],
        ]);
        unmount();
    });

    it('ends at a rejected step; the steps before it stay written', async () => {
        const box = threeBox();
        const { answer, reject } = answers(box);
        const { chains, unmount } = mountThree(box);

        let result: SequenceResult | undefined;
        act(() => {
            void writeSequence(
                [
                    { chain: chains.von!, value: '22:00' },
                    { chain: chains.bis!, value: '06:00' },
                    { chain: chains.aktiv!, value: true },
                ],
                { immediate: true },
            ).then(r => {
                result = r;
            });
        });
        await flushWrites(0);
        await settle(() => answer(0));
        await flushWrites(0);
        await settle(() => reject(1));
        await flushWrites(5000);

        expect(box.setValue.mock.calls).toEqual([
            [VON, '22:00'],
            [BIS, '06:00'],
        ]);
        expect(result?.stoppedAt).toBe(1);
        await expect(result?.tickets[1].outcome).resolves.toBe('notSaved');
        // The first step was taken and stays written; the rejected one shows the reported value again.
        await expect(result?.tickets[0].taken).resolves.toBe(true);
        expect(box.values[`${BIS}.val`]).toBe('08:00');
        unmount();
    });
});
