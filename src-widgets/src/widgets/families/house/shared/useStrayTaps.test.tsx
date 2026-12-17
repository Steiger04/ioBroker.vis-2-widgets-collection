/**
 * Taps that were meant for what stood there a moment ago (ADR-0147, guard rail „the front door never opens
 * unintentionally“).
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createTestRoot } from '@/testing/testRoots';

import { useStrayTaps, type StrayTapOptions } from './useStrayTaps';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

/** A button that says something, and which of the taps on it counted. */
function button(
    says: string,
    options?: StrayTapOptions,
): {
    show: (says: string) => void;
    press: () => void;
    tap: (afterMs?: number) => void;
    key: () => void;
    taken: string[];
} {
    const taken: string[] = [];
    const Place = ({ now }: { now: string }): React.ReactElement => (
        <div {...useStrayTaps(now, options)}>
            <button
                type="button"
                onClick={() => taken.push(now)}
            />
        </div>
    );
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createTestRoot(container);
    const show = (now: string): void => act(() => root.render(<Place now={now} />));
    const send = (event: Event): void => act(() => void container.querySelector('button')!.dispatchEvent(event));
    show(says);
    return {
        show,
        press: () => send(new MouseEvent('pointerdown', { bubbles: true })),
        tap: (afterMs = 0) => {
            vi.advanceTimersByTime(afterMs);
            send(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
        },
        key: () => send(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 })),
        taken,
    };
}

describe('a tap', () => {
    it('counts as soon as the place is there, and again', () => {
        const { tap, taken } = button('Lock');
        tap();
        tap();

        expect(taken).toEqual(['Lock', 'Lock']);
    });

    it('does not count until half a second after something else has come to stand there', () => {
        const { show, tap, taken } = button('Lock');
        show('Unlock');
        tap(499);
        expect(taken).toEqual([]);

        tap(500);
        expect(taken).toEqual(['Unlock']);
    });

    it('counts where the same stands there again', () => {
        const { show, tap, taken } = button('Lock');
        show('Lock');
        tap();

        expect(taken).toEqual(['Lock']);
    });

    it('never counts in a row of quick taps that goes on over the change', () => {
        const { show, tap, taken } = button('Lock');
        show('Unlock');
        for (let count = 0; count < 12; count++) {
            tap(300);
        }

        expect(taken).toEqual([]);
    });

    it('does not count when the finger lay there before the change, however long it stays', () => {
        const { show, press, tap, taken } = button('Lock');
        press();
        show('Unlock');
        tap(2000);
        expect(taken).toEqual([]);

        press();
        tap(600);
        expect(taken).toEqual(['Unlock']);
    });

    it('does not count just after the place has appeared, where that is asked for', () => {
        const { tap, taken } = button('Off', { fromStart: true });
        tap(499);
        expect(taken).toEqual([]);

        tap(500);
        expect(taken).toEqual(['Off']);
    });
});

describe('a key', () => {
    it('is a tap like any other', () => {
        const { show, key, taken } = button('Lock');
        show('Unlock');
        key();

        expect(taken).toEqual([]);
    });

    it('counts where it meets what has the focus, wherever that has moved', () => {
        const { show, key, tap, taken } = button('a b', { keysCount: true });
        show('b');
        key();
        tap();

        expect(taken).toEqual(['b']);
    });
});
