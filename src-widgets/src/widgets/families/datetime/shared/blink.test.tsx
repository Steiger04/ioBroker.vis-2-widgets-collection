/**
 * The blinking of the colon: one beat per tempo for every clock, read from the device's clock.
 *
 * @module widgets/families/datetime/shared/blink.test
 */
import { act, type ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PRUEFMOMENT as MOMENT, setDeviceClock } from '@/testing/deviceClock';
import { mockReducedMotion } from '@/testing/reducedMotion';
import { renderComponent } from '@/testing/testHarness';
import { colonBlink, useBlink, type BlinkTempo } from './blink';

/** Lets time pass as it does in an open page. */
const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** Counts how often the blinking element renders. */
const drawn = vi.fn();

function Blinking({ tempo }: { tempo: BlinkTempo }): ReactElement {
    drawn();
    return <b ref={useBlink(tempo)}>:</b>;
}

const isLit = ({ container }: { container: HTMLElement }): boolean =>
    container.querySelector('b')?.style.visibility !== 'hidden';

beforeEach(() => {
    setDeviceClock();
    drawn.mockClear();
});

describe('a blinking colon', () => {
    it.each<[BlinkTempo, number]>([
        ['ruhig', 1000],
        ['normal', 500],
        ['schnell', 250],
    ])('is lit first and out as long again (`%s`: %i ms each)', (tempo, half) => {
        // The tempo „ruhig“ begins with every even second.
        vi.setSystemTime(Math.ceil(MOMENT / 2000) * 2000);
        const colon = renderComponent(Blinking, { tempo });
        const seen = [isLit(colon)];
        for (let step = 0; step < 3; step++) {
            pass(half - 1);
            seen.push(isLit(colon));
            pass(1);
            seen.push(isLit(colon));
        }

        expect(seen).toEqual([true, true, false, false, true, true, false]);
        expect(drawn).toHaveBeenCalledTimes(1);
    });

    it('blinks as one with a clock that came later, on one timer', () => {
        const first = renderComponent(Blinking, { tempo: 'normal' });
        pass(300);
        const second = renderComponent(Blinking, { tempo: 'normal' });
        expect(vi.getTimerCount()).toBe(1);

        pass(200);
        expect([isLit(first), isLit(second)]).toEqual([false, false]);

        first.unmount();
        second.unmount();
        expect(vi.getTimerCount()).toBe(0);
    });

    it('is out at once where it comes in the dark half', () => {
        pass(700);

        expect(isLit(renderComponent(Blinking, { tempo: 'normal' }))).toBe(false);
    });

    it('stays lit for a user who asked for less motion, without a timer', () => {
        mockReducedMotion(true);
        const colon = renderComponent(Blinking, { tempo: 'normal' });

        pass(500);

        expect(isLit(colon)).toBe(true);
        expect(vi.getTimerCount()).toBe(0);
    });
});

describe('what a widget stores about its colon', () => {
    it.each([
        ['nothing', {}, undefined],
        ['off, with a tempo', { doppelpunktBlinken: false, blinktempo: 'schnell' }, undefined],
        ['on, without a tempo', { doppelpunktBlinken: true }, 'normal'],
        ['on, with a tempo', { doppelpunktBlinken: true, blinktempo: 'ruhig' }, 'ruhig'],
        ['on, with an unknown tempo', { doppelpunktBlinken: true, blinktempo: 'rasant' }, 'normal'],
    ])('reads as its tempo: %s', (_case, data, tempo) => {
        expect(colonBlink(data as Parameters<typeof colonBlink>[0])).toBe(tempo);
    });
});
