/**
 * ViewDialog — the dialog title, rendered.
 *
 * @module widgets/DialogCollectionWidget/ViewDialog.test
 * @remarks
 * DOM contract of the open dialog on the preview context: with "header as title" the header
 * text is the dialog's title line and the frame header stays empty; without it the header
 * sits in the frame and the title line stays empty. The dialog frame carries no corner icon
 * (CONTEXT "Eck-Icon"): the style data it renders is the button's. The embedded view is vis-2's
 * `getWidgetView`, stubbed as a marker carrying the view name. The Modal portals into
 * `document.body`, so every query runs there.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { act, createElement, useContext, type FC } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import useData from '@/core/state/useData/useData';
import {
    collectionScene,
    installInertResizeObserver,
    testScopedMount,
    type MountedCollectionBody,
} from '@/testing/collectionScene';
import dialogFields from './dialogFields';
import { ruleValue } from '@/testing/cssRules';
import { clearDraftTheme, setDraftTheme } from '@/core/theme/draftThemeStore';
import type { UserTheme } from '@/core/theme/themeTypes';
import { fieldDefaultOf, readWidgetData } from '@/testing/widgetReading';
import ViewDialog from './ViewDialog';
import { DIALOG_OID, getWidgetView, sessionOidData } from './dialogTestFixture';
import type { DialogCollectionContextProps } from '@/types';

installInertResizeObserver();

/** The open dialog, wired the way DialogCollection wires it. */
const OpenViewDialog: FC = () => {
    const { widget, getWidgetView: renderView } = useContext(CollectionContext) as DialogCollectionContextProps;
    const { data } = useData('dialogId');
    return createElement(ViewDialog, {
        open: true,
        handleClose: () => {},
        widget,
        data,
        getWidgetView: renderView,
    });
};

const mountBody = testScopedMount();

/**
 * Mounts the open dialog over the data as the widget reads it (`readWidgetData`).
 *
 * @param data - Widget data over the dialog defaults.
 * @param style - The widget's vis-2 CSS (kebab-case keys, as vis-2 provides them).
 */
const mountDialog = (data: Record<string, unknown>, style: Record<string, string> = {}): MountedCollectionBody => {
    const scene = collectionScene(
        'view-dialog-test',
        readWidgetData(dialogFields(), {
            ...sessionOidData(),
            view: 'detail',
            header: 'Küche',
            dialogCloseButtonTop: true,
            noFooter: true,
            ...data,
        }),
        true,
        DIALOG_OID,
    );
    (scene.context.widget as { style?: Record<string, string> }).style = style;
    return mountBody(OpenViewDialog, scene, { getWidgetView });
};

/** The dialog's frame (CollectionBase's outer paper) inside the portalled Modal. */
const dialogFrame = (): Element | null => document.querySelector('.MuiModal-root .BASE-PAPER-0');

/** The frame header: CollectionBase's header box above the frame's content box. */
const frameHeader = (): Element | null | undefined => dialogFrame()?.querySelector('.BASE-HEADER');

/** The dialog's title line: the first text slot inside the frame's content. */
const titleLine = (): Element | null | undefined => dialogFrame()?.querySelector('.BASE-PAPER-1 p');

describe('ViewDialog title', () => {
    it('header as title shows the header in the title line and leaves the frame header empty', () => {
        mountDialog({ dialogHeaderAsTitle: true });

        expect(titleLine()?.textContent).toBe('Küche');
        expect(frameHeader()?.textContent).toBe('');
    });

    it('without header as title the header sits in the frame and the title line stays empty', () => {
        mountDialog({ dialogHeaderAsTitle: false });

        expect(frameHeader()?.textContent).toBe('Küche');
        expect(titleLine()).not.toBeNull();
        expect(titleLine()?.textContent).toBe('');
    });

    it('header as title shows the title even when the widget has no header', () => {
        mountDialog({ dialogHeaderAsTitle: true, noHeader: true });

        expect(titleLine()?.textContent).toBe('Küche');
        expect(frameHeader()?.textContent).toBe('');
    });

    it('embeds the configured view', () => {
        mountDialog({ dialogHeaderAsTitle: true });

        const views = document.querySelectorAll('.MuiModal-root [data-testid="dialog-view"]');
        expect([...views].map(view => view.getAttribute('data-view'))).toEqual(['detail']);
    });
});

describe('ViewDialog corner icon', () => {
    it("carries no corner icon in the dialog frame — the button's icon data stays on the button", () => {
        mountDialog({ dialogHeaderAsTitle: true, noHeaderIcon: false, icon: 'button.svg' });

        expect(dialogFrame()).not.toBeNull();
        expect(dialogFrame()?.querySelector('img')).toBeNull();
    });
});

describe('ViewDialog dialog background', () => {
    /** The background the Modal root paints behind the dialog (the MUI backdrop is its child). */
    const modalBackground = (): string => {
        const root = document.querySelector('.MuiModal-root');
        expect(root).not.toBeNull();
        return getComputedStyle(root!).background;
    };

    it('without an own value paints nothing — transparent, no CSS inherit of the body background', () => {
        mountDialog({ dialogHeaderAsTitle: true });

        expect(modalBackground()).not.toContain('inherit');
        expect(modalBackground()).toBe('transparent');
    });

    it('an own value applies unchanged', () => {
        mountDialog({ dialogHeaderAsTitle: true, dialogBackgroundColor: 'rgba(16, 21, 34, 0.8)' });

        expect(modalBackground()).toBe('rgba(16, 21, 34, 0.8)');
    });

    it('keeps the MUI backdrop', () => {
        mountDialog({ dialogHeaderAsTitle: true });

        expect(document.querySelector('.MuiModal-root .MuiBackdrop-root')).not.toBeNull();
    });
});

describe('ViewDialog frame background', () => {
    it.each(['transparent', 'red', 'var(--x)'])(
        'renders with a vis-2 background-color %s no tint calculation can read',
        backgroundColor => {
            mountDialog({ dialogHeaderAsTitle: true }, { 'background-color': backgroundColor });

            expect(dialogFrame()).not.toBeNull();
            expect(titleLine()?.textContent).toBe('Küche');
        },
    );
});

describe('ViewDialog Theme-Verlauf of the Grundfläche (ADR-0126 no. 5)', () => {
    /** Red to blue; its Repräsentative Vollfarbe is rgb(128, 0, 128). */
    const RED_BLUE = 'linear-gradient(90deg, #ff0000 0%, #0000ff 100%)';

    /** Waits for the draft store's rAF flush and what it re-renders. */
    const nextFrame = (): Promise<void> =>
        act(
            () =>
                new Promise<void>(resolve => {
                    requestAnimationFrame(() => resolve());
                }),
        );

    /** Mounts the open dialog (close button top and bottom) under the theme put on the canvas. */
    const mountUnder = async (theme: UserTheme, style: Record<string, string> = {}): Promise<void> => {
        setDraftTheme(theme);
        await nextFrame();
        mountDialog({ dialogCloseButtonBottom: true }, style);
    };

    /** What the dialog's separator lines paint. */
    const linePaints = (): string[] =>
        [...document.querySelectorAll('.MuiModal-root .MuiDivider-root')].map(line => {
            const style = getComputedStyle(line);
            return style.background || style.backgroundColor;
        });

    /** The colour of the dialog's close buttons. */
    const closeColors = (): string[] =>
        [...document.querySelectorAll('.MuiModal-root [aria-label="close"]')].map(
            button => getComputedStyle(button).color,
        );

    afterEach(async () => {
        clearDraftTheme();
        await nextFrame();
    });

    it('paints the gradient where the dialog sets no frame colour; the close button takes its Vollfarbe', async () => {
        await mountUnder({ surfaceGradient: { default: RED_BLUE } });

        expect(linePaints()).toEqual([RED_BLUE, RED_BLUE]);
        expect(closeColors()).toEqual(['rgb(128, 0, 128)', 'rgb(128, 0, 128)']);
    });

    it('lets a frame colour of the dialog win over the gradient', async () => {
        await mountUnder({ surfaceGradient: { default: RED_BLUE } }, { 'background-color': '#336699' });

        expect(linePaints()).toEqual(['#336699', '#336699']);
    });

    it('paints the solid Grundfläche as before without a gradient', async () => {
        await mountUnder({ palette: { background: { default: '#123456' } } });

        expect(linePaints()).toEqual(['#123456', '#123456']);
    });
});

describe('ViewDialog Theme-Verlauf of the Widget-Fläche (ADR-0126 no. 5)', () => {
    /** Red to blue; its Repräsentative Vollfarbe is rgb(128, 0, 128). */
    const RED_BLUE = 'linear-gradient(90deg, #ff0000 0%, #0000ff 100%)';

    /** Waits for the draft store's rAF flush and what it re-renders. */
    const nextFrame = (): Promise<void> =>
        act(
            () =>
                new Promise<void>(resolve => {
                    requestAnimationFrame(() => resolve());
                }),
        );

    /** What the dialog's Inhaltsfläche (CollectionBase's inner paper) paints. */
    const contentPaint = (): string => {
        const style = getComputedStyle(document.querySelector('.MuiModal-root .BASE-PAPER-1')!);
        return style.background || style.backgroundColor;
    };

    afterEach(async () => {
        clearDraftTheme();
        await nextFrame();
    });

    it('paints the gradient on the inheriting Inhaltsfläche, like every card', async () => {
        setDraftTheme({ surfaceGradient: { paper: RED_BLUE } });
        await nextFrame();
        mountDialog({ dialogHeaderAsTitle: true });

        expect(contentPaint()).toBe(RED_BLUE);
    });

    it('lets an own content colour win over the gradient', async () => {
        setDraftTheme({ surfaceGradient: { paper: RED_BLUE } });
        await nextFrame();
        mountDialog({ dialogHeaderAsTitle: true, background: '#00aa00' });

        expect(contentPaint()).toBe('#00aa00');
    });

    it("keeps MUI's paper colour on the inheriting Inhaltsfläche without the card, as before the Theme-Verlauf", () => {
        mountDialog({ dialogHeaderAsTitle: true, noCard: true });

        expect(contentPaint()).toBe('#fff');
    });

    it('paints the gradient on the inheriting Inhaltsfläche without the card, where the paper has one', async () => {
        setDraftTheme({ surfaceGradient: { paper: RED_BLUE } });
        await nextFrame();
        mountDialog({ dialogHeaderAsTitle: true, noCard: true });

        expect(contentPaint()).toBe(RED_BLUE);
    });
});

describe('ViewDialog Flächenmaterial Glas (ADR-0126 no. 4)', () => {
    /** Waits for the draft store's rAF flush and what it re-renders. */
    const nextFrame = (): Promise<void> =>
        act(
            () =>
                new Promise<void>(resolve => {
                    requestAnimationFrame(() => resolve());
                }),
        );

    afterEach(async () => {
        clearDraftTheme();
        await nextFrame();
    });

    it('makes the dialog hull glass: the tint of the Widget-Fläche, blurring what lies behind', async () => {
        setDraftTheme({
            palette: { mode: 'light', background: { paper: '#ffffff' } },
            surfaceMaterial: { kind: 'glass', opacity: 0.66, blur: 20 },
        });
        await nextFrame();
        mountDialog({ dialogHeaderAsTitle: true });

        expect(ruleValue(dialogFrame()!, 'background')).toBe('rgba(255, 255, 255, 0.66)');
        expect(ruleValue(dialogFrame()!, 'backdrop-filter')).toBe('blur(20px) saturate(180%)');
    });

    it('paints its inheriting Inhaltsfläche as the inner tint without a blur of its own (glass on glass)', async () => {
        setDraftTheme({
            palette: { mode: 'light', background: { paper: '#ffffff' } },
            surfaceMaterial: { kind: 'glass', opacity: 0.66, blur: 20 },
        });
        await nextFrame();
        mountDialog({ dialogHeaderAsTitle: true });
        const content = document.querySelector('.MuiModal-root .BASE-PAPER-1')!;

        expect(ruleValue(content, 'background')).toBe('rgba(255, 255, 255, 0.42)');
        expect(ruleValue(content, 'backdrop-filter')).toBeUndefined();
    });
});

describe('ViewDialog size', () => {
    /** The default of a dialog field, from its definition. */
    const defaultOf = (name: string): unknown => fieldDefaultOf(dialogFields(), name);

    /** The size of the box that holds the dialog frame. */
    const dialogSize = (): { width: string; height: string } => {
        const box = dialogFrame()?.parentElement;
        expect(box).toBeTruthy();
        const style = getComputedStyle(box!);
        return { width: style.width, height: style.height };
    };

    it('opens at the configured size, in percent or in pixels', () => {
        mountDialog({ dialogWidth: 80, dialogHeight: '60' });
        expect(dialogSize()).toEqual({ width: '80%', height: '60%' });
    });

    // The palette stores the defaults, so an unset size comes only from raw data; emptied, the
    // number field keeps '' (widgets/collection/DialogCollectionWidget/dialogFields: emptiedReadsUnset). Each reads the default.
    it.each([
        ['unset', {}],
        ['stored as null', { dialogWidth: null, dialogHeight: null }],
        ['emptied', { dialogWidth: '', dialogHeight: '' }],
    ])('opens at the default size the panel shows for a size %s', (_case, size) => {
        mountDialog(size);
        expect(dialogSize()).toEqual({
            width: `${String(defaultOf('dialogWidth'))}%`,
            height: `${String(defaultOf('dialogHeight'))}%`,
        });
    });

    it('opens at the default size in pixels for an unset size in pixels', () => {
        mountDialog({ dialogInPixel: true });
        expect(dialogSize()).toEqual({
            width: `${String(defaultOf('dialogWidth'))}px`,
            height: `${String(defaultOf('dialogHeight'))}px`,
        });
    });
});

describe('ViewDialog window under the Theme-Ecken (ADR-0125 no. 6)', () => {
    // The window is a CollectionBase: it keeps the Eckeneinzug of the frame. The preview host is
    // gui-components' Theme('light') (vis-2 radius: MUI's 4 px); 0.2929 · (96 − 4) ≈ 26.95 px.

    /** Theme-Ecken 96/0: top left and bottom right 96 px, the other two square. */
    const CORNERS_96_0: UserTheme = { corners: { topLeft: 96, topRight: 0, bottomRight: 96, bottomLeft: 0 } };

    /** Waits for the draft store's rAF flush and what it re-renders. */
    const nextFrame = (): Promise<void> =>
        act(
            () =>
                new Promise<void>(resolve => {
                    requestAnimationFrame(() => resolve());
                }),
        );

    /** The window: the frame's Rahmenfläche inside the portalled Modal. */
    const windowFrame = (): Element => document.querySelector('.MuiModal-root .BASE-PAPER-0')!;

    /** The window's Inhaltsfläche, which holds the title line, the close button and the embedded view. */
    const windowContent = (): Element => document.querySelector('.MuiModal-root .BASE-PAPER-1')!;

    afterEach(async () => {
        clearDraftTheme();
        await nextFrame();
    });

    it('keeps the embedded view, the title line and the close button out of the four corners', async () => {
        setDraftTheme(CORNERS_96_0);
        await nextFrame();
        mountDialog({ dialogHeaderAsTitle: true });

        // The scene mounts without frame settings (padding 0): the Inhaltsfläche is square and
        // keeps the inset of the window's corners.
        expect(getComputedStyle(windowFrame()).borderRadius).toBe('96px 0px');
        const sides = getComputedStyle(windowContent()).padding.split(' ');
        expect(sides).toHaveLength(1);
        expect(parseFloat(sides[0])).toBeCloseTo(26.95, 2);
    });

    it('draws the window as before without Theme-Ecken', async () => {
        setDraftTheme(null);
        await nextFrame();
        mountDialog({ dialogHeaderAsTitle: true });

        expect(getComputedStyle(windowContent()).padding).toBe('');
    });
});
