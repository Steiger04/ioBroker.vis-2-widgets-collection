/**
 * The Wochentag keys (ADR-0132, ADR-0136 no. 6, 9): seven toggles on the shared pill row in the order of the
 * Wochenbeginn, short names on the keys and full names for a screen reader, one tab stop with the arrows wandering, a
 * lock that keeps the focus, the last day deselectable, in one row or as 4 + 3, never under 44 px.
 *
 * @module widgets/families/datetime/shared/WeekdayKeys.test
 */
import '@/testing/hostWidgetClass';

import { act, useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { collectionScene, testScopedMount } from '@/testing/collectionScene';
import { speak } from '@/testing/hostLanguage';
import { pillSizes } from '@/widgets/families/shared/pillSizes';
import { weekStartOf } from './weekdays';
import WeekdayKeys, { weekdayKeysNeed, type WeekdayKeysProps } from './WeekdayKeys';

const mountBody = testScopedMount();

/** What a mounted row hands out: its keys, the sets it reported and a way to change its inputs. */
interface Mounted {
    readonly keys: () => HTMLButtonElement[];
    readonly group: HTMLElement;
    readonly grid: HTMLElement;
    readonly reported: number[][];
    readonly set: (props: Partial<WeekdayKeysProps>) => void;
}

/** Mounts a row whose days follow what it reports, as a type's optimistic value does. */
function mountKeys(days: readonly number[], props: Partial<WeekdayKeysProps> = {}): Mounted {
    const reported: number[][] = [];
    let update: (props: Partial<WeekdayKeysProps>) => void = () => {};
    const Body = (): ReactElement => {
        const [chosen, setChosen] = useState(days);
        const [extra, setExtra] = useState<Partial<WeekdayKeysProps>>(props);
        update = next => setExtra(previous => ({ ...previous, ...next }));
        return (
            <WeekdayKeys
                days={chosen}
                start={1}
                lang="de"
                sizes={pillSizes(1)}
                form="row"
                onChange={next => {
                    reported.push([...next]);
                    setChosen(next);
                }}
                {...extra}
            />
        );
    };
    const { container } = mountBody(Body, collectionScene('weekday-keys', {}, undefined));
    return {
        keys: () => [...container.querySelectorAll<HTMLButtonElement>('[data-widget-family-pill]')],
        group: container.querySelector<HTMLElement>('[role="group"]')!,
        grid: container.querySelector<HTMLElement>('[data-widget-family-pills]')!,
        reported,
        set: next => act(() => update(next)),
    };
}

const press = (element: Element, key: string): void =>
    void act(() => {
        element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    });

const labels = (keys: HTMLButtonElement[]): string[] => keys.map(key => key.textContent ?? '');

describe('WeekdayKeys', () => {
    afterEach(() => {
        speak('en');
    });

    it.each([
        [{ firstDayOfWeek: 'monday' }, 'en', ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']],
        [{ firstDayOfWeek: 'sunday' }, 'de', ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']],
        [{}, 'de', ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']],
        [{}, 'en', ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']],
    ])('orders the keys by the Wochenbeginn (%j, %s), short names without a dot', (system, lang, expected) => {
        const row = mountKeys([], { lang, start: weekStartOf(system, lang) });
        expect(labels(row.keys())).toEqual(expected);
    });

    it('drops the dot of a short name', () => {
        expect(labels(mountKeys([], { lang: 'fr' }).keys())[0]).toBe('lun');
    });

    it('names each key by its full name, says whether it is chosen, and names the row', () => {
        const row = mountKeys([1, 2, 3, 4, 5]);
        const keys = row.keys();
        expect(keys.map(key => key.getAttribute('aria-label'))).toEqual([
            'Montag',
            'Dienstag',
            'Mittwoch',
            'Donnerstag',
            'Freitag',
            'Samstag',
            'Sonntag',
        ]);
        expect(keys.map(key => key.getAttribute('aria-pressed'))).toEqual([
            'true',
            'true',
            'true',
            'true',
            'true',
            'false',
            'false',
        ]);
        expect(row.group.getAttribute('aria-label')).toBe('Weekdays');
    });

    it('toggles a day by a tap and reports the days ascending', () => {
        const row = mountKeys([1, 5]);
        act(() => row.keys()[6].click());
        act(() => row.keys()[0].click());
        expect(row.reported).toEqual([
            [0, 1, 5],
            [0, 5],
        ]);
        expect(row.keys().map(key => key.getAttribute('aria-pressed'))[6]).toBe('true');
    });

    it('lets the last day go and reports the empty set', () => {
        const row = mountKeys([3]);
        act(() => row.keys()[2].click());
        expect(row.reported).toEqual([[]]);
        expect(row.keys().every(key => key.getAttribute('aria-pressed') === 'false')).toBe(true);
    });

    it('is one tab stop; the arrows wander round the row and take the tab stop along; the keys are buttons', () => {
        const row = mountKeys([3]);
        const tabStops = (): number[] => row.keys().flatMap((key, index) => (key.tabIndex === 0 ? [index] : []));
        // The tab stop starts on the first chosen day.
        expect(tabStops()).toEqual([2]);
        act(() => row.keys()[2].focus());
        press(document.activeElement!, 'ArrowRight');
        expect([document.activeElement, tabStops()]).toEqual([row.keys()[3], [3]]);
        press(document.activeElement!, 'End');
        press(document.activeElement!, 'ArrowRight');
        expect([document.activeElement, tabStops()]).toEqual([row.keys()[0], [0]]);
        press(document.activeElement!, 'ArrowLeft');
        expect(document.activeElement).toBe(row.keys()[6]);
        press(document.activeElement!, 'Home');
        expect(document.activeElement).toBe(row.keys()[0]);
        expect(row.keys().every(key => key.tagName === 'BUTTON')).toBe(true);
        expect(row.reported).toEqual([]);
    });

    it('starts its tab stop on the first key without a chosen day, and follows a tap', () => {
        const row = mountKeys([]);
        expect(row.keys().map(key => key.tabIndex)).toEqual([0, -1, -1, -1, -1, -1, -1]);
        act(() => row.keys()[4].focus());
        expect(row.keys().map(key => key.tabIndex)[4]).toBe(0);
    });

    it('locks with aria-disabled: the focus stays, a tap does nothing, the arrows still wander', () => {
        const row = mountKeys([1]);
        act(() => row.keys()[0].focus());
        row.set({ locked: true });
        expect(document.activeElement).toBe(row.keys()[0]);
        expect(row.keys().every(key => key.getAttribute('aria-disabled') === 'true' && !key.disabled)).toBe(true);
        act(() => row.keys()[0].click());
        expect(row.reported).toEqual([]);
        press(document.activeElement!, 'ArrowRight');
        expect(document.activeElement).toBe(row.keys()[1]);
    });

    it('fills a chosen key in the Bedienakzent, in the Neutralstufe while its Tageszeit does not hold, and leaves the others without a surface', () => {
        const row = mountKeys([1]);
        const [chosen, other] = row.keys();
        const lit = getComputedStyle(chosen).backgroundColor;
        expect(getComputedStyle(other).backgroundColor).toBe('transparent');
        expect(lit).not.toBe('transparent');

        row.set({ off: true });
        expect(getComputedStyle(chosen).backgroundColor).not.toBe('transparent');
        expect(getComputedStyle(chosen).backgroundColor).not.toBe(lit);
    });

    it.each([
        ['row', 7],
        ['split', 4],
    ] as const)(
        'draws %s in %d columns of at least 44 px, its keys 44 px high even when scaled down',
        (form, columns) => {
            const row = mountKeys([], { form, sizes: pillSizes(0.8) });
            // The cascade, not the order of the rules: the row's columns are laid over the pill row's own.
            expect(getComputedStyle(row.grid).gridTemplateColumns).toBe(`repeat(${columns}, minmax(44px, 44px))`);
            for (const key of row.keys()) {
                expect(getComputedStyle(key).height).toBe('44px');
            }
        },
    );

    it('needs room for 7 keys in one row, or 4 and 3 in two rows, without overlap', () => {
        const sizes = pillSizes(1);
        expect(weekdayKeysNeed('row', sizes, 8)).toEqual({ width: 7 * 44 + 6 * 8, height: 44 });
        expect(weekdayKeysNeed('split', sizes, 8)).toEqual({ width: 4 * 44 + 3 * 8, height: 2 * 44 + 8 });
        expect(weekdayKeysNeed('split', pillSizes(1.5), 8)).toEqual({ width: 4 * 66 + 3 * 12, height: 2 * 66 + 12 });
    });
});
