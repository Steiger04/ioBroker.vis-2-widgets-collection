/**
 * The pill row's optional inputs: a lock for a while and a frame for the lit pill.
 *
 * @module lib/widgetFamily/PillRow.test
 */
import { act, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useTheme, type Theme } from '@mui/material';

import { collectionScene, testScopedMount } from '../testing/collectionScene';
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
    it('frames the lit pill in the Bedienakzent only when the caller asks for it', () => {
        const plain = mountRow();
        expect(css(getComputedStyle(plain.pills[0]).borderTopColor)).toBe('transparent');

        const framed = mountRow({ framedLit: true });
        expect(css(getComputedStyle(framed.pills[0]).borderTopColor)).toBe(css(accentColors(framed.theme).line));
        expect(css(getComputedStyle(framed.pills[1]).borderTopColor)).toBe(
            css(getComputedStyle(plain.pills[1]).borderTopColor),
        );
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
