/**
 * Menus under the Theme-Ecken (ADR-0125 no. 6) — a MUI Menu rendered in the collection theme.
 *
 * @module lib/theme/menuCornerInset.test
 * @remarks
 * Host radius 10 px (modernDark): a 96 px corner insets 86 · 0.2929 ≈ 25.19 px. At 96/0/96/0 every
 * side borders one round corner. A Menu's list keeps MUI's 8 px above and below its entries.
 */
import { act, createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { createTheme, Menu, MenuItem, ThemeProvider } from '@mui/material';

import { paddingSides } from '../testing/paddingSides';
import { createTestRoot } from '../testing/testRoots';
import { resolveCollectionTheme } from './resolveCollectionTheme';
import type { UserTheme } from './themeTypes';

// React requires the act-environment flag when driving updates outside react-dom/test-utils.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** Theme-Ecken 96/0: top left and bottom right 96 px, the other two square. */
const CORNERS_96_0: UserTheme = { corners: { topLeft: 96, topRight: 0, bottomRight: 96, bottomLeft: 0 } };

/** Renders an open Menu with two entries in the collection theme of `user`; returns its paper and list. */
const openMenu = (user: UserTheme): { paper: HTMLElement; list: HTMLElement } => {
    const theme = resolveCollectionTheme(createTheme({ shape: { borderRadius: 10 } }), {}, user);
    const container = document.createElement('div');
    const anchor = document.createElement('button');
    container.appendChild(anchor);
    document.body.appendChild(container);
    act(() => {
        createTestRoot(container).render(
            createElement(
                ThemeProvider,
                { theme },
                createElement(
                    Menu,
                    { open: true, anchorEl: anchor, transitionDuration: 0 },
                    createElement(MenuItem, null, 'one'),
                    createElement(MenuItem, null, 'two'),
                ),
            ),
        );
    });
    return {
        paper: document.querySelector<HTMLElement>('.MuiMenu-paper')!,
        list: document.querySelector<HTMLElement>('.MuiMenu-list')!,
    };
};

/** The spacing above, right of, below and left of the entries: the paper's and the list's padding together. */
const spacingAround = ({ paper, list }: { paper: HTMLElement; list: HTMLElement }): number[] => {
    const outer = paddingSides(getComputedStyle(paper).padding);
    const inner = paddingSides(getComputedStyle(list).padding);
    return outer.map((side, index) => side + inner[index]);
};

describe('Menu under the Theme-Ecken (ADR-0125 no. 6)', () => {
    it('keeps the entries the Eckeneinzug from the edge — the list’s own 8 px counted, not added', () => {
        spacingAround(openMenu(CORNERS_96_0)).forEach(side => expect(side).toBeCloseTo(25.19, 2));
    });

    it('keeps the list’s own 8 px where the inset is smaller (24 px corners → 4.10 px)', () => {
        const [top, right, bottom, left] = spacingAround(
            openMenu({ corners: { topLeft: 24, topRight: 24, bottomRight: 24, bottomLeft: 24 } }),
        );

        expect(top).toBeCloseTo(8, 2);
        expect(bottom).toBeCloseTo(8, 2);
        expect(right).toBeCloseTo(4.1, 2);
        expect(left).toBeCloseTo(4.1, 2);
    });

    it('draws as before without Theme-Ecken: the list’s 8 px above and below, nothing at the sides', () => {
        expect(spacingAround(openMenu({}))).toEqual([8, 0, 8, 0]);
    });
});

describe('a long Menu under the Theme-Ecken scrolls inside the inset (ADR-0125 no. 6)', () => {
    it('with an inset the paper keeps still and the list scrolls inside its padding', () => {
        const { paper, list } = openMenu(CORNERS_96_0);

        expect(getComputedStyle(paper).overflowY).toBe('hidden');
        expect(getComputedStyle(list).overflowY).toBe('auto');
        // The list is the flex item that shrinks to the paper's height and scrolls.
        expect(getComputedStyle(paper).display).toBe('flex');
        expect(parseFloat(getComputedStyle(list).minHeight)).toBe(0);
    });

    it('scrolls as before without Theme-Ecken: the paper itself', () => {
        const { paper, list } = openMenu({});

        expect(getComputedStyle(paper).overflowY).toBe('auto');
        expect(getComputedStyle(list).overflowY).not.toBe('auto');
    });
});
