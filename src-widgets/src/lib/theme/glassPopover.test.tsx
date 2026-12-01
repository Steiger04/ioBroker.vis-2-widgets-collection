/**
 * The widgets' menus and popovers under the Flächenmaterial Glas (ADR-0126 no. 4) — a MUI Menu
 * rendered in the collection theme.
 *
 * @module lib/theme/glassPopover.test
 * @remarks
 * Every Menu and the Select list render a Popover paper, so the collection theme gives that paper
 * the glass: the tint of the Widget-Fläche at the glass opacity, blurring and saturating what lies
 * behind, light rim and shadow; opaque without backdrop blur or with reduced transparency. Values
 * are the approved Vorlagen values, ADR-0126 (Klarglas: white at 66 %, rim and shadow of the light glass).
 */
import { act, createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { createTheme, Menu, MenuItem, ThemeProvider } from '@mui/material';

import { ruleValue, shadowsOf } from '../testing/cssRules';
import { paddingSides } from '../testing/paddingSides';
import { createTestRoot } from '../testing/testRoots';
import { resolveCollectionTheme } from './resolveCollectionTheme';
import type { UserTheme } from './themeTypes';

// React requires the act-environment flag when driving updates outside react-dom/test-utils.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** Klarglas as approved (ADR-0126). */
const KLARGLAS: UserTheme = {
    palette: { mode: 'light', background: { paper: '#ffffff' }, text: { primary: '#1d1d1f', secondary: '#3d3d41' } },
    surfaceMaterial: { kind: 'glass', opacity: 0.66, blur: 20 },
};

/** Renders an open Menu in the collection theme of `user`; returns its paper. */
const openMenu = (user: UserTheme): HTMLElement => {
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
                ),
            ),
        );
    });
    const papers = document.querySelectorAll<HTMLElement>('.MuiMenu-paper');
    return papers[papers.length - 1];
};

describe('a widget menu under Glas (ADR-0126 no. 4)', () => {
    it('paints the tint of the Widget-Fläche at the glass opacity and blurs and saturates what lies behind', () => {
        const paper = openMenu(KLARGLAS);

        expect(ruleValue(paper, 'background')).toBe('rgba(255, 255, 255, 0.66)');
        expect(ruleValue(paper, 'backdrop-filter')).toBe('blur(20px) saturate(180%)');
    });

    it('draws the light rim and the designed shadow of light glass', () => {
        expect(shadowsOf(openMenu(KLARGLAS))).toEqual([
            'inset 0 0 0 1px rgba(255, 255, 255, 0.75)',
            'inset 0 1px 0 rgba(255, 255, 255, 1)',
            'inset 0 -1px 0 rgba(255, 255, 255, 0.5)',
            'inset 0 24px 32px -16px rgba(255, 255, 255, 0.45)',
            '0 10px 30px rgba(0, 0, 0, 0.16)',
        ]);
    });

    it('paints the tint opaque without backdrop blur and with reduced transparency', () => {
        const paper = openMenu(KLARGLAS);

        expect(ruleValue(paper, 'background', 'not ((backdrop-filter')).toBe('#ffffff');
        expect(ruleValue(paper, 'background', 'prefers-reduced-transparency')).toBe('#ffffff');
        expect(ruleValue(paper, 'backdrop-filter', 'prefers-reduced-transparency')).toBe('none');
    });

    it('keeps the Eckeneinzug of the Theme-Ecken beside the glass', () => {
        const paper = openMenu({ ...KLARGLAS, corners: { topLeft: 96, topRight: 0, bottomRight: 96, bottomLeft: 0 } });
        const list = paper.querySelector<HTMLElement>('.MuiMenu-list')!;
        const outer = paddingSides(getComputedStyle(paper).padding);
        const inner = paddingSides(getComputedStyle(list).padding);

        outer.forEach((side, index) => expect(side + inner[index]).toBeCloseTo(25.19, 2));
    });

    it('stays opaque without Glas', () => {
        const paper = openMenu({ palette: KLARGLAS.palette });

        expect(ruleValue(paper, 'backdrop-filter')).toBeUndefined();
    });
});
