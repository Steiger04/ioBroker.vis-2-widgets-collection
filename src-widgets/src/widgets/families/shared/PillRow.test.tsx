/**
 * The pill row's optional inputs: a lock for a while, a frame for the lit pill, a name per pill, one tab stop and
 * its columns.
 *
 * @module widgets/families/shared/PillRow.test
 */
import { act, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useTheme, type Theme } from '@mui/material';

import { collectionScene, testScopedMount } from '@/testing/collectionScene';
import { accentColors } from './accentColors';
import PillRow, { type PillRowProps } from './PillRow';
import { pillSizes } from './pillSizes';

const mountBody = testScopedMount();

/** A colour as the browser writes it, without spaces. */
const css = (color: string | null | undefined): string => (color ?? '').replace(/\s+/g, '');

/** A row of two pills, the first lit, in a scene; the theme the row draws in comes back too. */
function mountRow(props: Partial<PillRowProps> = {}): { pills: HTMLButtonElement[]; theme: Theme } {
    let theme: Theme | undefined;
    const Body = (): ReturnType<typeof PillRow> => {
        theme = useTheme();
        return (
            <PillRow
                pills={[
                    { key: 'a', label: 'A', active: true, onClick: () => {} },
                    { key: 'b', label: 'B', active: false, onClick: () => {} },
                ]}
                sizes={pillSizes(1)}
                {...props}
            />
        );
    };
    const { container } = mountBody(Body, collectionScene('pill-row', {}, undefined));
    return { pills: [...container.querySelectorAll<HTMLButtonElement>('[data-widget-family-pill]')], theme: theme! };
}

describe('PillRow', () => {
    it('fills the lit pill in the Bedienakzent, the others without a line, only when the caller asks for it', () => {
        const plain = mountRow();
        expect(css(getComputedStyle(plain.pills[0]).borderTopColor)).toBe('transparent');

        expect(css(getComputedStyle(plain.pills[1]).borderTopColor)).not.toBe('transparent');

        const solid = mountRow({ solid: 'accent' });
        expect(css(getComputedStyle(solid.pills[0]).backgroundColor)).toBe(css(accentColors(solid.theme).line));
        expect(css(getComputedStyle(solid.pills[1]).borderTopColor)).toBe('transparent');
    });

    it('locks for a while with aria-disabled: the focus stays and a tap does nothing', () => {
        const onClick = vi.fn();
        let lock: (locked: boolean) => void = () => {};
        const Body = (): ReturnType<typeof PillRow> => {
            const [locked, setLocked] = useState(false);
            lock = setLocked;
            return (
                <PillRow
                    pills={[{ key: 'a', label: 'A', active: false, onClick }]}
                    sizes={pillSizes(1)}
                    locked={locked}
                />
            );
        };
        const pill = mountBody(
            Body,
            collectionScene('pill-row', {}, undefined),
        ).container.querySelector<HTMLButtonElement>('[data-widget-family-pill]')!;
        act(() => pill.focus());
        act(() => lock(true));

        expect(document.activeElement).toBe(pill);
        expect([pill.getAttribute('aria-disabled'), pill.disabled]).toEqual(['true', false]);
        act(() => pill.click());
        expect(onClick).not.toHaveBeenCalled();
    });

    it('names a pill by the name the caller hands in, and leaves a pill without one to its label', () => {
        const { pills } = mountRow({
            pills: [
                { key: 'a', label: 'Mo', name: 'Monday', active: true, onClick: () => {} },
                { key: 'b', label: 'Tu', active: false, onClick: () => {} },
            ],
        });
        expect(pills.map(pill => pill.getAttribute('aria-label'))).toEqual(['Monday', null]);
    });

    it('keeps every pill a tab stop of its own unless the caller asks for one tab stop', () => {
        expect(mountRow().pills.map(pill => pill.tabIndex)).toEqual([0, 0]);
    });

    it('is one tab stop on request: it starts on the lit pill, the arrows wander round, Home and End go to the ends', () => {
        const press = (key: string): void =>
            act(() => {
                document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
            });
        const { pills } = mountRow({
            roving: true,
            pills: [
                { key: 'a', label: 'A', active: false, onClick: () => {} },
                { key: 'b', label: 'B', active: true, onClick: () => {} },
                { key: 'c', label: 'C', active: false },
                { key: 'd', label: 'D', active: false, onClick: () => {} },
            ],
        });
        const tabStops = (): number[] => pills.flatMap((pill, index) => (pill.tabIndex === 0 ? [index] : []));
        expect(tabStops()).toEqual([1]);
        act(() => pills[1].focus());
        // A pill without an action is no stop of the round.
        press('ArrowRight');
        expect([document.activeElement, tabStops()]).toEqual([pills[3], [3]]);
        press('ArrowRight');
        expect([document.activeElement, tabStops()]).toEqual([pills[0], [0]]);
        press('ArrowLeft');
        expect(document.activeElement).toBe(pills[3]);
        press('Home');
        expect(document.activeElement).toBe(pills[0]);
        press('End');
        expect(document.activeElement).toBe(pills[3]);
        press('ArrowDown');
        expect(document.activeElement).toBe(pills[3]);
    });

    it('starts the one tab stop on the first pill without a lit one, and follows the focus', () => {
        const { pills } = mountRow({
            roving: true,
            pills: [
                { key: 'a', label: 'A', active: false, onClick: () => {} },
                { key: 'b', label: 'B', active: false, onClick: () => {} },
            ],
        });
        expect(pills.map(pill => pill.tabIndex)).toEqual([0, -1]);
        act(() => pills[1].focus());
        expect(pills.map(pill => pill.tabIndex)).toEqual([-1, 0]);
    });

    it('lays its pills in one column each unless the caller sets the columns and their least width; more pills wrap', () => {
        const columnsOf = (props: Partial<PillRowProps>): string =>
            getComputedStyle(mountRow(props).pills[0].parentElement!).gridTemplateColumns;
        const seven = Array.from({ length: 7 }, (_, index) => ({
            key: String(index),
            label: String(index),
            active: false,
        }));
        expect(columnsOf({})).toBe('repeat(2, minmax(0, 1fr))');
        expect(columnsOf({ pills: seven, columns: 4 })).toBe('repeat(4, minmax(0, 1fr))');
        expect(columnsOf({ pills: seven, columns: 4, columnMin: 44 })).toBe('repeat(4, minmax(44px, 1fr))');
    });

    it('draws no ripple on a locked pill, as on a pill without an action', () => {
        // MUI mounts the ripple on its first use: press, then look.
        const rippleOnPress = (pill: HTMLButtonElement): Element | null => {
            act(() => {
                pill.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
            });
            return pill.querySelector('.MuiTouchRipple-root');
        };
        expect(rippleOnPress(mountRow().pills[1])).not.toBeNull();
        expect(rippleOnPress(mountRow({ locked: true }).pills[1])).toBeNull();
    });
});
