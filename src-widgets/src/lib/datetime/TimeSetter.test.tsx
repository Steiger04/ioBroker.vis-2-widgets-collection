/**
 * The Uhrzeit-Steller (ADR-0136 no. 4, ADR-0138 no. 6): two spinbuttons for hour and minute, ± as pointer targets
 * without a tab stop, steps with carry and to the grid, hold-to-repeat at a fixed rate, a lower bound, 12 hours with
 * AM/PM through all 24, and what a screen reader hears.
 *
 * @module lib/datetime/TimeSetter.test
 */
import '../testing/hostWidgetClass';

import { act, useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { collectionScene, testScopedMount } from '../testing/collectionScene';
import { speak } from '../testing/hostLanguage';
import TimeSetter, { type TimeSetterProps, type TimeSetterValue } from './TimeSetter';

const mountBody = testScopedMount();

/** The German wording of this Steller's new keys, until the catalogs carry them (they are synced from `en.json`). */
const GERMAN_PENDING: Readonly<Record<string, string>> = {
    datetime_vorlesen_nicht_gesetzt: 'nicht gesetzt',
    datetime_vorlesen_unlesbar: 'unlesbar',
    datetime_steller_stunde: 'Stunde',
    datetime_steller_minute: 'Minute',
    datetime_steller_stunde_frueher: 'Eine Stunde früher',
    datetime_steller_stunde_spaeter: 'Eine Stunde später',
};

/** Lets the host translate into a language; German falls back to the wording above where its catalog has none. */
function speakIn(lang: string): void {
    speak(lang);
    if (lang !== 'de') {
        return;
    }
    const host = window.visRxWidget as unknown as { t: (key: string, ...args: string[]) => string };
    const catalog = host.t;
    host.t = (key, ...args) => {
        try {
            return catalog(key, ...args);
        } catch (error) {
            if (!(key in GERMAN_PENDING)) {
                throw error;
            }
            return args.reduce((text, value) => text.replace('%s', value), GERMAN_PENDING[key]);
        }
    };
}

/** A Tageszeit in minutes after midnight. */
const at = (hour: number, minute: number): number => hour * 60 + minute;

const WIDTHS = { digit: 0.6, digitLeft: 0, digitRight: 0, colon: 0.3, period: 1.7 };
const SIZES = { key: 44, icon: 24, digits: 48, period: 16, line: 1.1 };

/** What a mounted Steller hands out: its parts, the steps it asked for and the ends of holding it reported. */
interface Mounted {
    readonly hour: HTMLElement;
    readonly minute: HTMLElement;
    readonly key: (field: 'hour' | 'minute', direction: 'down' | 'up') => HTMLButtonElement;
    readonly steps: number[];
    /** Per step, whether a pointer press or hold made it. */
    readonly pressedSteps: boolean[];
    readonly holdEnds: () => number;
    readonly text: () => string;
    readonly container: HTMLElement;
    readonly set: (props: Partial<TimeSetterProps>) => void;
    readonly unmount: () => void;
}

/**
 * Mounts a Steller whose value follows its steps, as a type's optimistic value does.
 *
 * @param value - The first value.
 * @param props - Further inputs.
 */
function mountSetter(value: TimeSetterValue, props: Partial<TimeSetterProps> = {}): Mounted {
    const steps: number[] = [];
    const pressedSteps: boolean[] = [];
    let holdEnds = 0;
    let update: (props: Partial<TimeSetterProps>) => void = () => {};
    const Body = (): ReactElement => {
        const [shown, setShown] = useState(value);
        const [extra, setExtra] = useState<Partial<TimeSetterProps>>(props);
        update = next => setExtra(previous => ({ ...previous, ...next }));
        return (
            <TimeSetter
                value={shown}
                start={at(14, 5)}
                step={5}
                hours="h24"
                lang="de"
                sizes={SIZES}
                textWidths={WIDTHS}
                onStep={(minutes, pressed) => {
                    steps.push(minutes);
                    pressedSteps.push(pressed === true);
                    setShown({ kind: 'time', minutes });
                }}
                onHoldEnd={() => {
                    holdEnds += 1;
                }}
                {...extra}
            />
        );
    };
    const handle = mountBody(Body, collectionScene('time-setter', {}, undefined));
    const { container } = handle;
    const [hour, minute] = container.querySelectorAll<HTMLElement>('[role="spinbutton"]');
    return {
        hour,
        minute,
        key: (field, direction) =>
            container.querySelector<HTMLButtonElement>(`[data-datetime-step-${field}="${direction}"]`)!,
        steps,
        pressedSteps,
        holdEnds: () => holdEnds,
        text: () => container.querySelector('[data-datetime-time-setter]')!.textContent ?? '',
        container,
        set: next => act(() => update(next)),
        unmount: handle.unmount,
    };
}

const press = (element: Element, key: string): void =>
    void act(() => {
        element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    });

const tap = (button: HTMLButtonElement): void =>
    void act(() => {
        button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
        button.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));
        button.click();
    });

describe('TimeSetter', () => {
    afterEach(() => {
        vi.useRealTimers();
        speak('en');
    });

    it('steps with carry: 06:55 + 5 is 07:00, 23:55 + 5 is 00:00', () => {
        speakIn('de');
        const setter = mountSetter({ kind: 'time', minutes: at(6, 55) });
        tap(setter.key('minute', 'up'));
        expect(setter.steps).toEqual([at(7, 0)]);
        expect(setter.text()).toContain('07:00');

        const late = mountSetter({ kind: 'time', minutes: at(23, 55) });
        tap(late.key('minute', 'up'));
        expect(late.steps).toEqual([at(0, 0)]);
    });

    it('shows a value off the grid as it is and steps it to the next grid value in that direction', () => {
        speakIn('de');
        const up = mountSetter({ kind: 'time', minutes: at(6, 32) });
        expect(up.text()).toContain('06:32');
        tap(up.key('minute', 'up'));
        const down = mountSetter({ kind: 'time', minutes: at(6, 32) });
        tap(down.key('minute', 'down'));
        expect([up.steps, down.steps]).toEqual([[at(6, 35)], [at(6, 30)]]);
    });

    it('steps the hour by one round all 24 hours', () => {
        speakIn('de');
        const setter = mountSetter({ kind: 'time', minutes: at(23, 30) });
        tap(setter.key('hour', 'up'));
        tap(setter.key('hour', 'down'));
        tap(setter.key('hour', 'down'));
        expect(setter.steps).toEqual([at(0, 30), at(23, 30), at(22, 30)]);
    });

    it('starts the first step from the start value while nothing is set or the value is unreadable', () => {
        speakIn('de');
        const empty = mountSetter({ kind: 'leer' });
        expect(empty.text()).toContain('––:––');
        expect(empty.steps).toEqual([]);
        tap(empty.key('minute', 'up'));
        const unreadable = mountSetter({ kind: 'unlesbar' });
        tap(unreadable.key('hour', 'down'));
        expect([empty.steps, unreadable.steps]).toEqual([[at(14, 10)], [at(13, 5)]]);
    });

    it('takes no step below the lower bound: the key is disabled, the arrow does nothing', () => {
        speakIn('de');
        const setter = mountSetter({ kind: 'time', minutes: at(14, 10) }, { min: at(14, 7) });
        expect(setter.key('minute', 'down').disabled).toBe(true);
        expect(setter.key('hour', 'down').disabled).toBe(true);
        expect(setter.key('minute', 'up').disabled).toBe(false);
        press(setter.minute, 'ArrowDown');
        expect(setter.steps).toEqual([]);
    });

    it('shows 12 hours with AM and PM and runs the hour through all 24, without an AM/PM key', () => {
        speak('en');
        const setter = mountSetter({ kind: 'time', minutes: at(11, 30) }, { hours: 'h12', lang: 'en' });
        expect(setter.text()).toMatch(/11:30\s*AM/);
        tap(setter.key('hour', 'up'));
        expect(setter.text()).toMatch(/12:30\s*PM/);
        tap(setter.key('hour', 'up'));
        expect(setter.text()).toMatch(/1:30\s*PM/);
        expect(setter.steps).toEqual([at(12, 30), at(13, 30)]);
        expect(setter.container.querySelectorAll('button')).toHaveLength(4);
    });

    it('keeps two Ziffernplätze for the hour under 12 hours, so nothing moves from 9 to 10', () => {
        const setter = mountSetter({ kind: 'time', minutes: at(9, 5) }, { hours: 'h12', lang: 'en' });
        const hourDigits = setter.hour.querySelectorAll('[data-datetime-digit]');
        expect(hourDigits).toHaveLength(1);
        expect(setter.hour.firstElementChild?.getAttribute('style') ?? '').toContain('min-width: 1.2em');
    });

    it('steps by the keyboard: arrows one step, Home and End to the ends', () => {
        speakIn('de');
        const setter = mountSetter({ kind: 'time', minutes: at(6, 32) });
        press(setter.minute, 'ArrowUp');
        press(setter.hour, 'ArrowDown');
        press(setter.minute, 'End');
        press(setter.hour, 'Home');
        press(setter.hour, 'End');
        press(setter.minute, 'Home');
        expect(setter.steps).toEqual([at(6, 35), at(5, 35), at(5, 55), at(0, 55), at(23, 55), at(23, 0)]);
    });

    it('leaves the ± out of the tab order and keeps the two spinbuttons in it', () => {
        const setter = mountSetter({ kind: 'time', minutes: at(6, 30) });
        for (const button of setter.container.querySelectorAll('button')) {
            expect(button.tabIndex).toBe(-1);
        }
        expect([setter.hour.tabIndex, setter.minute.tabIndex]).toEqual([0, 0]);
    });

    it.each([
        // The hour as `Intl` writes it alone: ICU gives German 24 hours two digits.
        ['de', 'h24', 'Stunde', 'Minute', '06 Uhr', '30 Minuten', 'Eine Stunde früher', '5 Minuten später'],
        ['en', 'h12', 'Hour', 'Minute', '6 AM', '30 minutes', 'One hour earlier', '5 minutes later'],
    ])('reads out in %s: names, value texts and the names of the ±', (lang, hours, ...expected) => {
        speakIn(lang);
        const setter = mountSetter({ kind: 'time', minutes: at(6, 30) }, { lang, hours });
        expect([
            setter.hour.getAttribute('aria-label'),
            setter.minute.getAttribute('aria-label'),
            setter.hour.getAttribute('aria-valuetext'),
            setter.minute.getAttribute('aria-valuetext'),
            setter.key('hour', 'down').getAttribute('aria-label'),
            setter.key('minute', 'up').getAttribute('aria-label'),
        ]).toEqual(expected);
        expect([setter.hour.getAttribute('aria-valuenow'), setter.minute.getAttribute('aria-valuenow')]).toEqual([
            '6',
            '30',
        ]);
        expect([setter.hour.getAttribute('aria-valuemin'), setter.hour.getAttribute('aria-valuemax')]).toEqual([
            '0',
            '23',
        ]);
    });

    it.each([
        ['de', 'leer', 'nicht gesetzt'],
        ['de', 'unlesbar', 'unlesbar'],
        ['en', 'leer', 'not set'],
        ['en', 'unlesbar', 'unreadable'],
    ] as const)('says in %s what an unset or unreadable value is, without aria-valuenow (%s)', (lang, kind, text) => {
        speakIn(lang);
        const setter = mountSetter({ kind }, { lang });
        for (const spin of [setter.hour, setter.minute]) {
            expect(spin.getAttribute('aria-valuetext')).toBe(text);
            expect(spin.hasAttribute('aria-valuenow')).toBe(false);
        }
    });

    it('names the minute keys by the Minutenschritt', () => {
        speakIn('de');
        const setter = mountSetter({ kind: 'time', minutes: at(6, 30) }, { step: 1 });
        expect(setter.key('minute', 'down').getAttribute('aria-label')).toBe('1 Minute früher');
    });

    it('repeats while held, first after 500 ms, then every 150 ms, and reports the end exactly once', () => {
        vi.useFakeTimers();
        const setter = mountSetter({ kind: 'time', minutes: at(6, 0) });
        const plus = setter.key('minute', 'up');
        act(() => void plus.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })));
        expect(setter.steps).toEqual([at(6, 5)]);
        act(() => void vi.advanceTimersByTime(499));
        expect(setter.steps).toHaveLength(1);
        act(() => void vi.advanceTimersByTime(1));
        expect(setter.steps).toEqual([at(6, 5), at(6, 10)]);
        act(() => void vi.advanceTimersByTime(149));
        expect(setter.steps).toHaveLength(2);
        act(() => void vi.advanceTimersByTime(1));
        act(() => void vi.advanceTimersByTime(300));
        expect(setter.steps).toEqual([at(6, 5), at(6, 10), at(6, 15), at(6, 20), at(6, 25)]);
        expect(setter.holdEnds()).toBe(0);

        act(() => {
            plus.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));
            plus.click();
        });
        act(() => void vi.advanceTimersByTime(1000));
        expect(setter.steps).toHaveLength(5);
        expect(setter.holdEnds()).toBe(1);
        expect(vi.getTimerCount()).toBe(0);
    });

    it('says of each step whether a pointer press or hold made it: those end with the hold, the others do not', () => {
        vi.useFakeTimers();
        const setter = mountSetter({ kind: 'time', minutes: at(6, 0) });
        const plus = setter.key('minute', 'up');
        act(() => void plus.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })));
        act(() => void vi.advanceTimersByTime(500));
        act(() => {
            plus.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));
            plus.click();
        });
        // A click without a press (a screen reader) and a key step by themselves.
        act(() => void plus.click());
        press(setter.minute, 'ArrowUp');

        expect(setter.steps).toEqual([at(6, 5), at(6, 10), at(6, 15), at(6, 20)]);
        expect(setter.pressedSteps).toEqual([true, true, false, false]);
    });

    it('ends a hold when the pointer leaves or is cancelled, and when the Steller goes', () => {
        vi.useFakeTimers();
        for (const end of ['pointercancel', 'unmount'] as const) {
            const setter = mountSetter({ kind: 'time', minutes: at(6, 0) });
            const minus = setter.key('hour', 'down');
            act(() => void minus.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })));
            act(() => void vi.advanceTimersByTime(650));
            if (end === 'unmount') {
                act(() => setter.unmount());
            } else {
                act(() => void minus.dispatchEvent(new PointerEvent(end, { bubbles: true })));
            }
            expect(setter.steps).toEqual([at(5, 0), at(4, 0), at(3, 0)]);
            expect(setter.holdEnds()).toBe(1);
            expect(vi.getTimerCount()).toBe(0);
        }
    });

    it('ends a hold whose next step falls below the lower bound', () => {
        vi.useFakeTimers();
        const setter = mountSetter({ kind: 'time', minutes: at(14, 20) }, { min: at(14, 7) });
        act(
            () =>
                void setter
                    .key('minute', 'down')
                    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })),
        );
        act(() => void vi.advanceTimersByTime(2000));
        expect(setter.steps).toEqual([at(14, 15), at(14, 10)]);
        expect(setter.holdEnds()).toBe(1);
        expect(vi.getTimerCount()).toBe(0);
    });

    it('steps once on a click without a pointer before it, as a screen reader clicks', () => {
        const setter = mountSetter({ kind: 'time', minutes: at(6, 0) });
        act(() => setter.key('minute', 'up').click());
        expect(setter.steps).toEqual([at(6, 5)]);
        expect(setter.holdEnds()).toBe(0);
    });

    it('runs no timer of its own except while held', () => {
        vi.useFakeTimers();
        const setter = mountSetter({ kind: 'time', minutes: at(6, 0) });
        press(setter.minute, 'ArrowUp');
        tap(setter.key('hour', 'up'));
        expect(vi.getTimerCount()).toBe(0);
    });

    it('locks for a while: no step by key or pointer, the focus stays, a hold that began ends', () => {
        vi.useFakeTimers();
        const setter = mountSetter({ kind: 'time', minutes: at(6, 0) });
        const plus = setter.key('minute', 'up');
        act(() => void plus.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })));
        act(() => setter.minute.focus());
        setter.set({ locked: true });
        act(() => void vi.advanceTimersByTime(1000));
        expect(setter.steps).toEqual([at(6, 5)]);
        expect(setter.holdEnds()).toBe(1);

        press(setter.minute, 'ArrowUp');
        tap(plus);
        expect(setter.steps).toEqual([at(6, 5)]);
        expect(document.activeElement).toBe(setter.minute);
        expect(setter.minute.getAttribute('aria-disabled')).toBe('true');
        expect(plus.getAttribute('aria-disabled')).toBe('true');
    });

    it('makes the ± pointer targets of at least 44 px', () => {
        const setter = mountSetter({ kind: 'time', minutes: at(6, 0) }, { sizes: { ...SIZES, key: 30 } });
        for (const button of setter.container.querySelectorAll('button')) {
            expect(getComputedStyle(button).width).toBe('44px');
            expect(getComputedStyle(button).height).toBe('44px');
        }
    });
});
