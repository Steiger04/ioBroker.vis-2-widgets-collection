/**
 * The entry box with its tap surface at its interface (ADR-0122 Nr. 10, Nachtrag 2026-11-29 K6).
 *
 * @module widgets/families/heating/shared/EntrySurface.test
 * @remarks
 * Pinned: the box positions itself and opens a stacking context of its own, whatever frame the
 * caller hands it; the surface is the box's last child, named by the entry and opening the dialog
 * with itself as the opener; an entry's own control stands raised above the surface, dimmed on its
 * raised layer as well (ADR-0124 Nachtrag 2026-11-29). The places
 * that use it (entry card, compact card, zone row) keep their body scenes as regression guard.
 */
import { act, type ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Theme } from '@iobroker/gui-components';
import { ThemeProvider } from '@mui/material';

import { resolveCollectionTheme } from '@/core/theme/resolveCollectionTheme';
import { createTestRoot } from '@/testing/testRoots';
import EntrySurface, { Raised, type EntrySurfaceProps } from './EntrySurface';

const theme = resolveCollectionTheme(Theme('light'), undefined, {});

/**
 * Mount an entry box with a raised control and a plain child in the collection theme.
 *
 * @param props - The box's props apart from its children.
 * @returns The box's element.
 */
function mount(props: Omit<EntrySurfaceProps, 'children'>, dimmed = false): HTMLElement {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const element: ReactElement = (
        <ThemeProvider theme={theme}>
            <EntrySurface {...props}>
                <span data-child="">Wohnzimmer</span>
                <Raised dimmed={dimmed}>
                    <button
                        type="button"
                        data-control=""
                    >
                        +
                    </button>
                </Raised>
            </EntrySurface>
        </ThemeProvider>
    );
    act(() => {
        createTestRoot(container).render(element);
    });
    return container.querySelector<HTMLElement>('[data-entry-box]')!;
}

describe('EntrySurface: the entry box', () => {
    it('positions the box and gives it a stacking context of its own, whatever frame the caller hands it', () => {
        const box = mount({
            name: 'Wohnzimmer',
            open: false,
            onOpen: () => {},
            sx: { position: 'static', isolation: 'auto', borderRadius: '12px' },
            'data-entry-box': '',
        });
        const style = getComputedStyle(box);

        expect([style.position, style.isolation, style.borderRadius]).toEqual(['relative', 'isolate', '12px']);
    });

    it('puts the children in the box directly and the surface last, named by the entry', () => {
        const box = mount({ name: 'Wohnzimmer', open: true, onOpen: () => {}, 'data-entry-box': '' });
        const surface = box.lastElementChild!;

        expect(box.firstElementChild!.hasAttribute('data-child')).toBe(true);
        expect(surface.hasAttribute('data-heating-entry-open')).toBe(true);
        expect(surface.getAttribute('aria-label')).toBe('Wohnzimmer');
        expect(surface.getAttribute('aria-haspopup')).toBe('dialog');
        expect(surface.getAttribute('aria-expanded')).toBe('true');
    });

    it('stands an entry’s own control above the surface', () => {
        const box = mount({ name: 'Wohnzimmer', open: false, onOpen: () => {}, 'data-entry-box': '' });
        const surface = getComputedStyle(box.lastElementChild!);
        const raised = getComputedStyle(box.querySelector('[data-control]')!.parentElement!);

        expect([surface.position, raised.position]).toEqual(['absolute', 'relative']);
        expect(Number(raised.zIndex)).toBeGreaterThan(Number(surface.zIndex));
    });

    it('draws a dimmed control at the Abblendung on its raised layer, so it stays above the surface', () => {
        const box = mount({ name: 'Wohnzimmer', open: false, onOpen: () => {}, 'data-entry-box': '' }, true);
        const raised = box.querySelector<HTMLElement>('[data-control]')!.parentElement!;
        const style = getComputedStyle(raised);

        expect(raised.parentElement).toBe(box);
        expect([style.opacity, style.position]).toEqual(['0.4', 'relative']);
        expect(Number(style.zIndex)).toBeGreaterThan(Number(getComputedStyle(box.lastElementChild!).zIndex));
    });

    it('opens the dialog on a tap with the surface as the opener', () => {
        const onOpen = vi.fn();
        const box = mount({ name: 'Wohnzimmer', open: false, onOpen, 'data-entry-box': '' });
        const surface = box.querySelector<HTMLElement>('[data-heating-entry-open]')!;

        act(() => surface.click());

        expect(onOpen).toHaveBeenCalledExactlyOnceWith(surface);
    });
});
