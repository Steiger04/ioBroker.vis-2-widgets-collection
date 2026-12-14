/**
 * The Uhrzeit-Steller (ADR-0136 no. 4, ADR-0138 no. 6): two wheels with a spinbutton each for hour and
 * minute, drawn by the pointer, their neighbours as pointer targets without a tab stop, steps with carry and to the grid, hold-to-repeat at a fixed rate, a lower bound, 12 hours with
 * AM/PM through all 24, a press or hold held by the Steller and reported once with its final value, and what a screen
 * reader hears.
 *
 * @module widgets/families/datetime/shared/TimeSetter.test
 */
import '@/testing/hostWidgetClass';

import { act, useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { collectionScene, testScopedMount } from '@/testing/collectionScene';
import { speak } from '@/testing/hostLanguage';
import { setterText } from '@/testing/setterText';
import TimeSetter, { type TimeSetterProps, type TimeSetterValue } from './TimeSetter';

const mountBody = testScopedMount();

/** A Tageszeit in minutes after midnight. */
const at = (hour: number, minute: number): number => hour * 60 + minute;

const WIDTHS = { digit: 0.6, digitLeft: 0, digitRight: 0, colon: 0.3, colonRise: 0.1, period: 1.7 };
const SIZES = { key: 44, neighbour: 20, digits: 48, period: 16, line: 1.1 };

/** What a mounted Steller hands out: its parts and the final values it reported. */
interface Mounted {
    readonly hour: HTMLElement;
    readonly minute: HTMLElement;
    readonly key: (field: 'hour' | 'minute', direction: 'down' | 'up') => HTMLButtonElement;
    readonly steps: number[];
    readonly text: () => string;
    readonly container: HTMLElement;
    readonly set: (props: Partial<TimeSetterProps>) => void;
    readonly unmount: () => void;
}

/**
 * Mounts a Steller whose value follows what it reports, as a type's optimistic value does.
 *
 * @param value - The first value.
 * @param props - Further inputs.
 */
function mountSetter(value: TimeSetterValue, props: Partial<TimeSetterProps> = {}): Mounted {
    const steps: number[] = [];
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
                onSet={minutes => {
                    steps.push(minutes);
                    setShown({ kind: 'time', minutes });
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
        text: () => setterText(container),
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
        speak('de');
        const setter = mountSetter({ kind: 'time', minutes: at(6, 55) });
        tap(setter.key('minute', 'up'));
        expect(setter.steps).toEqual([at(7, 0)]);
        expect(setter.text()).toContain('07:00');

        const late = mountSetter({ kind: 'time', minutes: at(23, 55) });
        tap(late.key('minute', 'up'));
        expect(late.steps).toEqual([at(0, 0)]);
    });

    it('shows a value off the grid as it is and steps it to the next grid value in that direction', () => {
        speak('de');
        const up = mountSetter({ kind: 'time', minutes: at(6, 32) });
        expect(up.text()).toContain('06:32');
        tap(up.key('minute', 'up'));
        const down = mountSetter({ kind: 'time', minutes: at(6, 32) });
        tap(down.key('minute', 'down'));
        expect([up.steps, down.steps]).toEqual([[at(6, 35)], [at(6, 30)]]);
    });

    it('steps the hour by one round all 24 hours', () => {
        speak('de');
        const setter = mountSetter({ kind: 'time', minutes: at(23, 30) });
        tap(setter.key('hour', 'up'));
        tap(setter.key('hour', 'down'));
        tap(setter.key('hour', 'down'));
        expect(setter.steps).toEqual([at(0, 30), at(23, 30), at(22, 30)]);
    });

    it('starts the first step from the start value while nothing is set or the value is unreadable', () => {
        speak('de');
        const empty = mountSetter({ kind: 'leer' });
        expect(empty.text()).toContain('––:––');
        expect(empty.steps).toEqual([]);
        tap(empty.key('minute', 'up'));
        const unreadable = mountSetter({ kind: 'unlesbar' });
        tap(unreadable.key('hour', 'down'));
        expect([empty.steps, unreadable.steps]).toEqual([[at(14, 10)], [at(13, 5)]]);
    });

    it('takes no step below the lower bound: the key is disabled, the arrow does nothing', () => {
        speak('de');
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
        const wheel = setter.container.querySelector<HTMLElement>('[data-datetime-wheel="hour"]')!;
        expect(wheel.querySelectorAll('[data-datetime-wheel-value] [data-datetime-digit]')).toHaveLength(1);
        const later = mountSetter({ kind: 'time', minutes: at(10, 5) }, { hours: 'h12', lang: 'en' });
        expect(getComputedStyle(wheel).width).toBe(
            getComputedStyle(later.container.querySelector('[data-datetime-wheel="hour"]')!).width,
        );
    });

    it('steps by the keyboard: arrows one step, Home and End to the ends', () => {
        speak('de');
        const setter = mountSetter({ kind: 'time', minutes: at(6, 32) });
        press(setter.minute, 'ArrowUp');
        press(setter.hour, 'ArrowDown');
        press(setter.minute, 'End');
        press(setter.hour, 'Home');
        press(setter.hour, 'End');
        press(setter.minute, 'Home');
        expect(setter.steps).toEqual([at(6, 35), at(5, 35), at(5, 55), at(0, 55), at(23, 55), at(23, 0)]);
    });

    it('leaves the neighbours out of the tab order and keeps the two spinbuttons in it', () => {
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
    ])('reads out in %s: names, value texts and the names of the neighbours', (lang, hours, ...expected) => {
        speak(lang);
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
        speak(lang);
        const setter = mountSetter({ kind }, { lang });
        for (const spin of [setter.hour, setter.minute]) {
            expect(spin.getAttribute('aria-valuetext')).toBe(text);
            expect(spin.hasAttribute('aria-valuenow')).toBe(false);
        }
    });

    it('names the minute keys by the Minutenschritt', () => {
        speak('de');
        const setter = mountSetter({ kind: 'time', minutes: at(6, 30) }, { step: 1 });
        expect(setter.key('minute', 'down').getAttribute('aria-label')).toBe('1 Minute früher');
    });

    it('repeats while held, first after 500 ms, then every 150 ms, shows it and reports the final value once', () => {
        vi.useFakeTimers();
        speak('de');
        const setter = mountSetter({ kind: 'time', minutes: at(6, 0) });
        const plus = setter.key('minute', 'up');
        act(() => void plus.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })));
        expect(setter.text()).toContain('06:05');
        act(() => void vi.advanceTimersByTime(499));
        expect(setter.text()).toContain('06:05');
        act(() => void vi.advanceTimersByTime(1));
        expect(setter.text()).toContain('06:10');
        act(() => void vi.advanceTimersByTime(149));
        expect(setter.text()).toContain('06:10');
        act(() => void vi.advanceTimersByTime(1));
        act(() => void vi.advanceTimersByTime(300));
        // The Steller holds what it stepped to itself: nothing is reported while held.
        expect(setter.text()).toContain('06:25');
        expect(setter.steps).toEqual([]);

        act(() => {
            plus.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));
            plus.click();
        });
        act(() => void vi.advanceTimersByTime(1000));
        expect(setter.steps).toEqual([at(6, 25)]);
        expect(setter.text()).toContain('06:25');
        expect(vi.getTimerCount()).toBe(0);
    });

    it('reports a press or hold once at its end; a click without a press and a key step stand by themselves', () => {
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

        expect(setter.steps).toEqual([at(6, 10), at(6, 15), at(6, 20)]);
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
            expect(setter.steps).toEqual([at(3, 0)]);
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
        expect(setter.steps).toEqual([at(14, 10)]);
        expect(vi.getTimerCount()).toBe(0);
    });

    it('steps once on a click without a pointer before it, as a screen reader clicks', () => {
        const setter = mountSetter({ kind: 'time', minutes: at(6, 0) });
        act(() => setter.key('minute', 'up').click());
        expect(setter.steps).toEqual([at(6, 5)]);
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
        // The lock ends the hold: what it stepped to is reported once.
        expect(setter.steps).toEqual([at(6, 5)]);

        press(setter.minute, 'ArrowUp');
        tap(plus);
        expect(setter.steps).toEqual([at(6, 5)]);
        expect(document.activeElement).toBe(setter.minute);
        expect(setter.minute.getAttribute('aria-disabled')).toBe('true');
        expect(plus.getAttribute('aria-disabled')).toBe('true');
    });

    it('makes the neighbours pointer targets of at least 44 px', () => {
        const setter = mountSetter({ kind: 'time', minutes: at(6, 0) }, { sizes: { ...SIZES, key: 30 } });
        for (const button of setter.container.querySelectorAll('button')) {
            expect(getComputedStyle(button).minWidth).toBe('44px');
            expect(getComputedStyle(button).height).toBe('44px');
        }
    });

    describe('a wheel drawn by the pointer', () => {
        /** One event of a pointer on the minute wheel, `up` px above where it came down, at a time in ms. */
        const pointer = (setter: Mounted, type: string, up: number, time: number): void => {
            const event = new PointerEvent(type, { bubbles: true, button: 0, pointerId: 1, clientY: 200 - up });
            Object.defineProperty(event, 'timeStamp', { value: 1 + time });
            act(() => void setter.minute.dispatchEvent(event));
        };

        it('turns up for later, shows each step at once and reports the final value once', () => {
            const setter = mountSetter({ kind: 'time', minutes: at(6, 50) });
            pointer(setter, 'pointerdown', 0, 0);
            pointer(setter, 'pointermove', 42, 400);
            expect(setter.text()).toBe('06:55');
            pointer(setter, 'pointermove', 82, 800);
            expect(setter.text()).toBe('07:00');
            expect(setter.steps).toEqual([]);

            // Held still before it is let go, it stays.
            pointer(setter, 'pointerup', 82, 2000);
            expect(setter.steps).toEqual([at(7, 0)]);
        });

        it('turns down for earlier and reports nothing when drawn back to where it began', () => {
            const setter = mountSetter({ kind: 'time', minutes: at(6, 30) });
            pointer(setter, 'pointerdown', 0, 0);
            pointer(setter, 'pointermove', -80, 400);
            expect(setter.text()).toBe('06:20');
            pointer(setter, 'pointermove', 0, 900);
            pointer(setter, 'pointerup', 0, 2000);
            expect(setter.text()).toBe('06:30');
            expect(setter.steps).toEqual([]);
        });

        it('runs on when it is let go in motion', () => {
            const setter = mountSetter({ kind: 'time', minutes: at(6, 0) });
            pointer(setter, 'pointerdown', 0, 0);
            for (let move = 1; move <= 8; move += 1) {
                pointer(setter, 'pointermove', 10 * move, 10 * move);
            }
            pointer(setter, 'pointerup', 80, 85);
            // Two steps drawn, and more from its speed.
            expect(setter.steps).toHaveLength(1);
            expect(setter.steps[0]).toBeGreaterThan(at(6, 10));
        });

        it('stops at the lower bound and stays under a lock', () => {
            const bound = mountSetter({ kind: 'time', minutes: at(14, 20) }, { min: at(14, 7) });
            pointer(bound, 'pointerdown', 0, 0);
            pointer(bound, 'pointermove', -400, 400);
            pointer(bound, 'pointerup', -400, 2000);
            expect(bound.steps).toEqual([at(14, 10)]);

            const locked = mountSetter({ kind: 'time', minutes: at(6, 0) }, { locked: true });
            pointer(locked, 'pointerdown', 0, 0);
            pointer(locked, 'pointermove', 80, 400);
            pointer(locked, 'pointerup', 80, 2000);
            expect(locked.steps).toEqual([]);
        });

        it('does not step for the click that follows a drag from a neighbour', () => {
            const setter = mountSetter({ kind: 'time', minutes: at(6, 0) });
            const later = setter.key('minute', 'up');
            const on = (type: string, up: number, time: number, Kind = PointerEvent): void => {
                const event = new Kind(type, { bubbles: true, button: 0, clientY: 200 - up });
                Object.defineProperty(event, 'timeStamp', { value: 1 + time });
                act(() => void later.dispatchEvent(event));
            };
            on('pointerdown', 0, 0);
            on('pointermove', 80, 400);
            on('pointerup', 80, 2000);
            on('click', 80, 2001, MouseEvent as typeof PointerEvent);
            expect(setter.steps).toEqual([at(6, 10)]);
        });
    });

    it('draws the neighbours beside the value: earlier above, later below, none below the lower bound', () => {
        const neighbours = (setter: Mounted): string[] =>
            [
                ...setter.container.querySelectorAll('[data-datetime-wheel="minute"] [data-datetime-wheel-neighbour]'),
            ].map(row => row.textContent ?? '');
        expect(neighbours(mountSetter({ kind: 'time', minutes: at(6, 55) }))).toEqual(['45', '50', '00', '05']);
        const bound = mountSetter({ kind: 'time', minutes: at(14, 10) }, { min: at(14, 7) });
        expect(neighbours(bound)).toEqual(['15', '20']);
    });
});
