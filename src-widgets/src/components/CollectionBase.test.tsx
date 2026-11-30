/**
 * CollectionBase — the frame header and the Content-Box, rendered.
 *
 * @module components/CollectionBase.test
 * @remarks
 * DOM contract of the frame on the preview context: a host's `hideHeader` keeps the header out
 * of the frame exactly like the widget's own `noHeader` — the same collapsed header box, its text
 * slot left empty. Header and footer (CONTEXT "Rahmen-Kopfzeile"/"Rahmen-Fußzeile") carry their text
 * from the moment they appear — also when they mount late, after an invalid type turned valid with
 * the text already known (the editor's OID pick stores `oid` before `oidObject`). The frame owns the corner icon (CONTEXT "Eck-Icon"): rendered from its data as
 * the content slot's first element, substituted by a `cornerIcon` override, absent for
 * `cornerIcon={false}`, `noHeaderIcon` and an invalid type. The frame publishes its Content-Box (ADR-0098) to its children: the injected
 * box of the test scene, else the measured inner paper (BASE-PAPER-1); `undefined` until the
 * first measurement and outside the frame. A widget's own notice takes the form of the OID hint,
 * which wins over it. A square surface — the widget's own `squaredCorner`, the Inhaltsfläche without
 * padding — stays square against the Theme-Ecken (ADR-0125 no. 8). With Theme-Ecken the contents keep
 * the Eckeneinzug and the published box lies inside it, the inset per side next to it (ADR-0125);
 * header and footer keep the inset of their corners on both axes, the corner icon that of the top
 * right, its offsets acting from there (ADR-0125 no. 5).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
    // An own `t` that uses the prefix: the text module hands over its own, so a correct call
    // carries the widget set's. Arguments are appended so the %s substitution stays visible.
    (window as unknown as { visRxWidget: unknown }).visRxWidget = class {
        static getI18nPrefix(): string {
            return '';
        }

        static t(this: { getI18nPrefix(): string }, key: string, ...args: string[]): string {
            return `${this.getI18nPrefix()}${key}${args.length ? `(${args.join(',')})` : ''}`;
        }
    };
});

import { act, createElement, useState, type ComponentProps, type FC } from 'react';
import { useTheme } from '@mui/material/styles';

import CollectionBase from './CollectionBase';
import useContentBox, { type ContentBox } from '../hooks/useContentBox';
import useData from '../hooks/useData/useData';
import type { StyleData } from '../hooks/useData/types';
import {
    collectionScene,
    installInertResizeObserver,
    measureElements,
    testScopedMount,
    withContentBox,
    type MountedCollectionBody,
} from '../lib/testing/collectionScene';
import type { PreviewScene } from '../preview/types';
import { clearDraftTheme, setDraftTheme } from '../lib/theme/draftThemeStore';
import type { UserTheme } from '../lib/theme/themeTypes';
import { ruleValue, shadowsOf } from '../lib/testing/cssRules';

installInertResizeObserver();

const OID = 'demo.0.frame';

const mountBody = testScopedMount();

const frameScene = (data: Record<string, unknown> = {}): PreviewScene =>
    collectionScene(
        'collection-base-test',
        { oid: OID, oidObject: { _id: OID, type: 'number' }, header: 'Küche', noFooter: true, ...data },
        0,
    );

/** Mounts the frame around the scene's widget, the host passing `hideHeader`. */
const mountFrame = (data: Record<string, unknown>, hideHeader?: boolean): MountedCollectionBody => {
    const Frame: FC = () => {
        const { data: styleData } = useData('oid');
        return createElement(CollectionBase, { data: styleData, hideHeader });
    };
    return mountBody(Frame, frameScene(data));
};

/** The frame header's box: the slot above the frame's content box. */
const headerBox = ({ container }: MountedCollectionBody): Element | null => container.querySelector('.BASE-HEADER');

describe('CollectionBase frame header', () => {
    it('shows the header text in the frame by default', () => {
        const frame = mountFrame({});

        expect(headerBox(frame)?.textContent).toBe('Küche');
    });

    it('hideHeader collapses the header like noHeader and leaves its text slot empty', () => {
        const hidden = mountFrame({}, true);
        const noHeader = mountFrame({ noHeader: true });
        const shown = mountFrame({});

        expect(headerBox(hidden)?.textContent).toBe('');
        expect(headerBox(hidden)?.outerHTML).toBe(headerBox(noHeader)?.outerHTML);
        expect(headerBox(hidden)?.className).not.toBe(headerBox(shown)?.className);
    });
});

describe('CollectionBase frame lines appearing with a valid type', () => {
    /** Switches the mounted frame's `isValidType`, standing in for the late `oidObject` of an OID pick. */
    let setValidType: (valid: boolean) => void = () => {};

    /**
     * Mounts the frame invalid first — the editor's state between the stored `oid` and the
     * arriving `oidObject` — with the OID value already present and constant.
     */
    const mountLateValidFrame = (): MountedCollectionBody => {
        const Frame: FC = () => {
            const { data: styleData } = useData('oid');
            const [isValidType, setIsValidType] = useState(false);
            setValidType = setIsValidType;
            return createElement(CollectionBase, { data: styleData, oidValue: 42, isValidType });
        };
        return mountBody(Frame, frameScene({ noFooter: false }));
    };

    /** The frame's lines: the header box first, the footer box last in the outer paper. */
    const lines = (frame: MountedCollectionBody): { header?: string | null; footer?: string | null } => ({
        header: headerBox(frame)?.textContent,
        footer: frame.container.querySelector('.BASE-PAPER-0')?.lastElementChild?.textContent,
    });

    it('the Rahmen-Fußzeile shows the current value as soon as it appears, without a value change', () => {
        const frame = mountLateValidFrame();

        act(() => setValidType(true));

        expect(lines(frame).footer).toBe('42');
    });

    it('the Rahmen-Kopfzeile shows its text as soon as it appears', () => {
        const frame = mountLateValidFrame();

        act(() => setValidType(true));

        expect(lines(frame).header).toBe('Küche');
    });
});

describe('CollectionBase Rahmen-Fußzeile', () => {
    /** The footer's text over the given widget data and OID value. */
    const footerOf = (data: Record<string, unknown>, oidValue: unknown): string | null | undefined => {
        const Frame: FC = () => {
            const { data: styleData } = useData('oid');
            return createElement(CollectionBase, { data: styleData, oidValue: oidValue as ioBroker.StateValue });
        };
        return mountBody(Frame, frameScene({ noFooter: false, ...data })).container.querySelector('.BASE-PAPER-0')
            ?.lastElementChild?.textContent;
    };

    const WITH_UNIT = { oidObject: { _id: OID, type: 'number', unit: '°C' } };

    it.each([
        ['an object', { a: 1 }],
        ['an array', [1, 2]],
        ['NaN', NaN],
    ])('shows no text for %s', (_what, value) => {
        expect(footerOf(WITH_UNIT, value)).toBe('');
    });

    it.each([
        ['a number', 21, '21°C'],
        ['a zero', 0, '0°C'],
        ['a string', 'warm', 'warm°C'],
        ['a true', true, 'true°C'],
        ['a false', false, 'false°C'],
        ['an empty string', '', ''],
        ['null', null, ''],
    ])('shows %s with its unit', (_what, value, text) => {
        expect(footerOf(WITH_UNIT, value)).toBe(text);
    });

    it('shows a false as text without a unit, too', () => {
        expect(footerOf({}, false)).toBe('false');
    });

    // The scene's state is 0, so `value1: 0` is the matching row; the frame's own `oidValue` differs.
    const MATCHING_ROW = { values_count: 1, value1: 0 };

    it('lets the footer text win over the alias and the row value', () => {
        expect(footerOf({ ...MATCHING_ROW, alias1: 'warm', footer1: 'Fuß' }, 21)).toBe('Fuß');
    });

    it('lets the alias of the matching row win over its value', () => {
        expect(footerOf({ ...MATCHING_ROW, alias1: 'warm' }, 21)).toBe('warm');
    });

    it('shows the current value instead of the lone unit of an empty value', () => {
        expect(footerOf({ ...WITH_UNIT, value: '' }, 21)).toBe('21°C');
    });

    it('shows the value for an alias of only spaces', () => {
        expect(footerOf({ ...MATCHING_ROW, alias1: '   ' }, 21)).toBe('0');
    });

    it('falls through a footer text of only spaces: its chain skips it before the frame reads it', () => {
        expect(footerOf({ ...MATCHING_ROW, footer1: '   ' }, 21)).toBe('0');
    });

    it('lets the value of the matching row win over the current value', () => {
        expect(footerOf({ ...WITH_UNIT, ...MATCHING_ROW }, 21)).toBe('0°C');
    });
});

describe('CollectionBase invalid object hint', () => {
    const PREFIX = 'vis_2_widgets_collection_';

    /** The frame's text with an invalid type reported by its widget. */
    const hint = (data: Record<string, unknown>): string | null | undefined => {
        const Frame: FC = () => {
            const { data: styleData } = useData('oid');
            return createElement(CollectionBase, { data: styleData, isValidType: false });
        };
        return mountBody(Frame, frameScene({ noHeader: true, ...data })).container.querySelector('.MuiTypography-root')
            ?.textContent;
    };

    it('names the bound object through the translation', () => {
        expect(hint({})).toBe(`${PREFIX}collection_base_invalid_type(${OID})`);
    });

    it('asks for an object through the translation while none is bound', () => {
        expect(hint({ oid: '', oidObject: undefined })).toBe(`${PREFIX}collection_base_select_oid`);
    });
});

describe('CollectionBase widget notice', () => {
    /** The frame's HTML, its widget reporting the type and handing a notice. */
    const frameHtml = (
        props: Partial<ComponentProps<typeof CollectionBase>>,
        data: Record<string, unknown> = {},
    ): string => {
        const Frame: FC = () => {
            const { data: styleData } = useData('oid');
            return createElement(
                CollectionBase,
                { data: styleData, ...props },
                createElement('span', { 'data-testid': 'frame-child' }),
            );
        };
        return mountBody(Frame, frameScene({ noHeader: true, ...data })).container.innerHTML;
    };

    // A widget that is not configured beyond its OID says so in the frame's one hint form: the
    // shape of the OID hint, with its own text — no header, footer, corner icon or children.
    it('shows the notice in the form of the OID hint, instead of the content', () => {
        const oidHint = frameHtml({ isValidType: false }, { oid: '', oidObject: undefined });
        const notice = frameHtml({ notice: 'Pick a type' });

        expect(notice).toBe(oidHint.replace('vis_2_widgets_collection_collection_base_select_oid', 'Pick a type'));
        expect(notice).not.toContain('frame-child');
    });

    it('lets the OID hint win over the notice', () => {
        const html = frameHtml({ isValidType: false, notice: 'Pick a type' }, { oid: '', oidObject: undefined });

        expect(html).toContain('collection_base_select_oid');
        expect(html).not.toContain('Pick a type');
    });
});

describe('CollectionBase corner icon (Eck-Icon)', () => {
    /** The widget's common icon fields: source, size (percent of 24 px) and offsets. */
    const ICON_FIELDS = { icon: 'corner.svg', iconSize: 50, iconXOffset: '5px', iconYOffset: '7px' };

    /**
     * Mounts the frame around a marker child, fed from the widget data; `props` derives the
     * frame's further props from the resolved style data (e.g. a `cornerIcon` override).
     */
    const mountIconFrame = (
        data: Record<string, unknown> = {},
        props: (styleData: StyleData) => Partial<ComponentProps<typeof CollectionBase>> = () => ({}),
    ): MountedCollectionBody => {
        const Frame: FC = () => {
            const { data: styleData } = useData('oid');
            return createElement(
                CollectionBase,
                { data: styleData, ...props(styleData) },
                createElement('span', { className: 'frame-child' }),
            );
        };
        return mountBody(Frame, frameScene({ ...ICON_FIELDS, ...data }));
    };

    /** The corner icon: the only image in the frame (its child is a plain marker). */
    const cornerIcon = ({ container }: MountedCollectionBody): HTMLImageElement | null =>
        container.querySelector('img');

    it('renders the icon from the frame data: source, height and offsets', () => {
        const icon = cornerIcon(mountIconFrame());

        expect(icon?.getAttribute('src')).toBe('corner.svg');
        expect(icon?.style.position).toBe('absolute');
        expect(icon?.style.height).toBe('calc(24px * 50 / 100)');
        expect(icon?.style.top).toBe('calc(0px - 7px)');
        expect(icon?.style.right).toBe('calc(0px - 5px)');
    });

    it('a cornerIcon override substitutes the icon data', () => {
        const icon = cornerIcon(mountIconFrame({}, styleData => ({ cornerIcon: { ...styleData, icon: 'zone.svg' } })));

        expect(icon?.getAttribute('src')).toBe('zone.svg');
    });

    it('cornerIcon={false} renders no icon', () => {
        expect(cornerIcon(mountIconFrame({}, () => ({ cornerIcon: false })))).toBeNull();
    });

    it('noHeaderIcon renders no icon', () => {
        expect(cornerIcon(mountIconFrame({ noHeaderIcon: true }))).toBeNull();
    });

    it('an invalid type renders no icon', () => {
        expect(cornerIcon(mountIconFrame({}, () => ({ isValidType: false })))).toBeNull();
    });

    it('sits as the first element of the content slot, before the children', () => {
        const frame = mountIconFrame();
        const slot = frame.container.querySelector('.BASE-PAPER-1');

        expect(slot?.firstElementChild).toBe(cornerIcon(frame));
        expect(slot?.firstElementChild?.nextElementSibling?.className).toBe('frame-child');
    });
});

describe('CollectionBase Content-Box (ADR-0098)', () => {
    /** The box the probe last read through useContentBox(). */
    let seen: ContentBox | undefined;

    const Probe: FC = () => {
        seen = useContentBox();
        return null;
    };

    /** The probe as the frame's child — where a widget body reads the box. */
    const FramedProbe: FC = () => {
        const { data } = useData('oid');
        return createElement(CollectionBase, { data }, createElement(Probe));
    };

    beforeEach(() => {
        seen = undefined;
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('publishes the box the test scene injects to its children', () => {
        mountBody(FramedProbe, withContentBox(frameScene(), { width: 300, height: 90 }));

        expect(seen).toStrictEqual({ width: 300, height: 90 });
    });

    it('leaves the box undefined until the first measurement', () => {
        mountBody(FramedProbe, frameScene());

        expect(seen).toStrictEqual({ width: undefined, height: undefined });
    });

    it('publishes the measured inner paper (BASE-PAPER-1), not the padded box around it', () => {
        // Reports each observed element at its own size: the inner paper differs from BASE-BOX-1.
        measureElements({ 'BASE-PAPER-1': { width: 300.4, height: 89.6 } }, { width: 480, height: 120 });

        mountBody(FramedProbe, frameScene());

        // Rounded to whole pixels, like every measurement of useElementDimensions.
        expect(seen).toStrictEqual({ width: 300, height: 90 });
    });

    it('is undefined outside the frame — an injected box stays inside CollectionBase', () => {
        mountBody(Probe, withContentBox(frameScene(), { width: 300, height: 90 }));

        expect(seen).toStrictEqual({ width: undefined, height: undefined });
    });
});

describe('CollectionBase content background (ADR-0004, ticket 12)', () => {
    /** The palette paper of the theme the frame renders in, read by a child of the frame. */
    let themePaper: string | undefined;

    const PaperProbe: FC = () => {
        themePaper = useTheme().palette.background.paper;
        return null;
    };

    /**
     * Mounts the frame on the scene's widget data, inside its card (`wrappedContent`) or not —
     * the provider derives `wrappedContent` from the effective `noCard` and the host's permission
     * (`hostAllowsCard`, Generic: not embedded), which the scene stands in for.
     */
    const mountBackgroundFrame = (data: Record<string, unknown>, hostAllowsCard: boolean): MountedCollectionBody => {
        const Frame: FC = () => {
            const { data: styleData } = useData('oid');
            return createElement(CollectionBase, { data: styleData }, createElement(PaperProbe));
        };
        const scene = frameScene(data);
        return mountBody(Frame, { ...scene, context: { ...scene.context, hostAllowsCard } });
    };

    /** The background the content slot (BASE-PAPER-1) paints. */
    const contentBackground = ({ container }: MountedCollectionBody): string => {
        const slot = container.querySelector('.BASE-PAPER-1');
        expect(slot).not.toBeNull();
        const style = getComputedStyle(slot!);
        return style.background || style.backgroundColor;
    };

    beforeEach(() => {
        themePaper = undefined;
    });

    /** The background the frame surface (BASE-PAPER-0) paints. */
    const frameSurfaceBackground = ({ container }: MountedCollectionBody): string => {
        const frame = container.querySelector('.BASE-PAPER-0');
        expect(frame).not.toBeNull();
        const style = getComputedStyle(frame!);
        return style.background || style.backgroundColor;
    };

    it('without the card (noCard / embedded), without a frame value, the frame surface paints transparent', () => {
        expect(frameSurfaceBackground(mountBackgroundFrame({ noCard: true }, false))).toBe('transparent');
    });

    it('without the card, an unset frame leaves the border colour to the vis-2 CSS', () => {
        const frame = mountBackgroundFrame({ noCard: true }, false);

        expect(getComputedStyle(frame.container.querySelector('.BASE-PAPER-0')!).borderColor).not.toBe(themePaper);
    });

    it.each([true, false])('an explicit frame value paints as set (card: %s)', hostAllowsCard => {
        expect(frameSurfaceBackground(mountBackgroundFrame({ frameBackground: '#aa0000' }, hostAllowsCard))).toBe(
            '#aa0000',
        );
    });

    it('in the card, without a frame value, the frame surface paints the theme paper', () => {
        const frame = mountBackgroundFrame({}, true);

        expect(themePaper).toBeTruthy();
        expect(frameSurfaceBackground(frame)).toBe(themePaper);
    });

    it('in the card, without a value, paints the theme paper (MUI Paper default) — the swatch terminal', () => {
        const frame = mountBackgroundFrame({}, true);

        expect(themePaper).toBeTruthy();
        expect(getComputedStyle(frame.container.querySelector('.BASE-PAPER-1')!).backgroundColor).toBe(themePaper);
    });

    it('in the card, the paper stays under a coloured frame background', () => {
        const frame = mountBackgroundFrame({ frameBackground: '#336699' }, true);

        expect(getComputedStyle(frame.container.querySelector('.BASE-PAPER-1')!).backgroundColor).toBe(themePaper);
    });

    it('without the card (noCard / embedded), without a value, paints transparent', () => {
        expect(contentBackground(mountBackgroundFrame({ noCard: true }, false))).toBe('transparent');
    });

    it.each([true, false])('an explicit value paints as set (card: %s)', hostAllowsCard => {
        expect(contentBackground(mountBackgroundFrame({ background: '#aa0000' }, hostAllowsCard))).toBe('#aa0000');
    });
});

describe('CollectionBase Theme-Verlauf of the Widget-Fläche (ADR-0126 no. 5)', () => {
    /** Red to blue; its Repräsentative Vollfarbe is rgb(128, 0, 128). */
    const RED_BLUE = 'linear-gradient(90deg, #ff0000 0%, #0000ff 100%)';
    const GRADIENT_THEME: UserTheme = { surfaceGradient: { paper: RED_BLUE } };

    /** The frame value the widget's readers get (the Select's menu, the Gauge). */
    let frameValue: string | undefined;

    /** Waits for the draft store's rAF flush and what it re-renders. */
    const nextFrame = (): Promise<void> =>
        act(
            () =>
                new Promise<void>(resolve => {
                    requestAnimationFrame(() => resolve());
                }),
        );

    /** Mounts the frame under the theme (put on the canvas as the Theme Studio's draft), in its card or not. */
    const mountUnder = async (
        theme: UserTheme,
        data: Record<string, unknown>,
        hostAllowsCard = true,
    ): Promise<MountedCollectionBody> => {
        setDraftTheme(theme);
        await nextFrame();
        const Frame: FC = () => {
            const { data: styleData } = useData('oid');
            frameValue = styleData.frameBackground;
            return createElement(CollectionBase, { data: styleData });
        };
        const scene = frameScene(data);
        return mountBody(Frame, { ...scene, context: { ...scene.context, hostAllowsCard } });
    };

    /** What a surface paints: its background (a gradient) or its background colour. */
    const paintOf = ({ container }: MountedCollectionBody, surface: 'BASE-PAPER-0' | 'BASE-PAPER-1'): string => {
        const style = getComputedStyle(container.querySelector(`.${surface}`)!);
        return style.background || style.backgroundColor;
    };

    afterEach(async () => {
        frameValue = undefined;
        clearDraftTheme();
        await nextFrame();
    });

    it('paints the gradient on the Rahmenfläche and the Inhaltsfläche of a card that inherits', async () => {
        const frame = await mountUnder(GRADIENT_THEME, {});

        expect(paintOf(frame, 'BASE-PAPER-0')).toBe(RED_BLUE);
        expect(paintOf(frame, 'BASE-PAPER-1')).toBe(RED_BLUE);
    });

    it('hands the readers of the frame value the Repräsentative Vollfarbe', async () => {
        await mountUnder(GRADIENT_THEME, {});

        expect(frameValue).toBe('rgb(128, 0, 128)');
    });

    it('lets an own frame and content colour win over the gradient', async () => {
        const frame = await mountUnder(GRADIENT_THEME, { frameBackground: '#aa0000', background: '#00aa00' });

        expect(paintOf(frame, 'BASE-PAPER-0')).toBe('#aa0000');
        expect(paintOf(frame, 'BASE-PAPER-1')).toBe('#00aa00');
    });

    it('paints the gradient on an inheriting Inhaltsfläche under an own frame colour', async () => {
        const frame = await mountUnder(GRADIENT_THEME, { frameBackground: '#aa0000' });

        expect(paintOf(frame, 'BASE-PAPER-1')).toBe(RED_BLUE);
    });

    it('paints nothing without the card (noCard / embedded)', async () => {
        const frame = await mountUnder(GRADIENT_THEME, { noCard: true }, false);

        expect(paintOf(frame, 'BASE-PAPER-0')).toBe('transparent');
        expect(paintOf(frame, 'BASE-PAPER-1')).toBe('transparent');
    });

    it('keeps the Theme-Ecken on the gradient surfaces', async () => {
        const frame = await mountUnder(
            { ...GRADIENT_THEME, corners: { topLeft: 96, topRight: 0, bottomRight: 96, bottomLeft: 0 } },
            { basePadding: 8 },
        );
        const { container } = frame;

        expect(getComputedStyle(container.querySelector('.BASE-PAPER-0')!).borderRadius).toBe('96px 0px');
        expect(getComputedStyle(container.querySelector('.BASE-PAPER-1')!).borderRadius).toBe('96px 0px');
    });
});

describe('CollectionBase square surfaces against the Theme-Ecken (ADR-0125 no. 8)', () => {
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

    /** Mounts the frame under the Theme-Ecken (put on the canvas as the open Theme Studio's draft) or none. */
    const mountCorneredFrame = async (
        data: Record<string, unknown>,
        theme: UserTheme | null,
    ): Promise<MountedCollectionBody> => {
        setDraftTheme(theme);
        await nextFrame();
        return mountFrame(data);
    };

    /** The corner radii the Rahmenfläche (BASE-PAPER-0) and the Inhaltsfläche (BASE-PAPER-1) are drawn with. */
    const radii = ({ container }: MountedCollectionBody): { frame: string; content: string } => ({
        frame: getComputedStyle(container.querySelector('.BASE-PAPER-0')!).borderRadius,
        content: getComputedStyle(container.querySelector('.BASE-PAPER-1')!).borderRadius,
    });

    afterEach(async () => {
        clearDraftTheme();
        await nextFrame();
    });

    it('with Theme-Ecken 96/0, the widget’s own squaredCorner squares the Rahmenfläche and the Inhaltsfläche', async () => {
        const frame = await mountCorneredFrame({ squaredCorner: true }, CORNERS_96_0);

        expect(radii(frame)).toEqual({ frame: '', content: '' });
    });

    it('with Theme-Ecken 96/0 and padding 0, the Inhaltsfläche is square and the Rahmenfläche stays round', async () => {
        const frame = await mountCorneredFrame({ basePadding: 0 }, CORNERS_96_0);

        expect(radii(frame)).toEqual({ frame: '96px 0px', content: '' });
    });

    it('with Theme-Ecken 96/0 and neither, both surfaces carry the Theme-Ecken', async () => {
        const frame = await mountCorneredFrame({ basePadding: 8 }, CORNERS_96_0);

        expect(radii(frame)).toEqual({ frame: '96px 0px', content: '96px 0px' });
    });

    it.each([
        ['squaredCorner', { squaredCorner: true }, { frame: '', content: '' }],
        ['padding 0', { basePadding: 0 }, { frame: '4px', content: '' }],
    ])('without Theme-Ecken, %s draws as before', async (_case, data, expected) => {
        const frame = await mountCorneredFrame(data, null);

        expect(radii(frame)).toEqual(expected);
    });
});

describe('CollectionBase Eckeneinzug (ADR-0125)', () => {
    // The decision itself is the Rahmen-Geometrie's, table-tested in components/frameGeometry.test;
    // these cases check the wiring: the frame feeds it what it measures, the theme's spacing and
    // the declared own padding, publishes its inset with the measured box and pads the
    // Inhaltsfläche by it. The preview host is gui-components' Theme('light'): no radius of its
    // own, so the vis-2 radius is MUI's 4 px here. Worked example of 0.2929 · (corner − 4): 96 →
    // 26.95 px. Unmeasured surfaces count their corners as set.

    /** Theme-Ecken 96/0: top left and bottom right 96 px, the other two square. */
    const CORNERS_96_0: UserTheme = { corners: { topLeft: 96, topRight: 0, bottomRight: 96, bottomLeft: 0 } };

    /** The Eckeneinzug of a 96 px corner over the 4 px vis-2 radius. */
    const INSET_96 = 26.95;

    /** The box the probe last read through useContentBox(). */
    let seen: ContentBox | undefined;

    const Probe: FC = () => {
        seen = useContentBox();
        return null;
    };

    /** Waits for the draft store's rAF flush and what it re-renders. */
    const nextFrame = (): Promise<void> =>
        act(
            () =>
                new Promise<void>(resolve => {
                    requestAnimationFrame(() => resolve());
                }),
        );

    /**
     * Mounts the frame with the probe as its child under the Theme-Ecken (the open Theme Studio's
     * draft) or none; `ownPadding` is the padding the widget declares on the Inhaltsfläche.
     */
    const mountInsetFrame = async (
        data: Record<string, unknown>,
        theme: UserTheme | null,
        { hostAllowsCard = true, ownPadding }: { hostAllowsCard?: boolean; ownPadding?: number } = {},
    ): Promise<MountedCollectionBody> => {
        setDraftTheme(theme);
        await nextFrame();
        const Frame: FC = () => {
            const { data: styleData } = useData('oid');
            return createElement(CollectionBase, { data: styleData, ownPadding }, createElement(Probe));
        };
        // The scene mounts without the frame settings: padding 1 (8 px), the standard, stated here.
        const scene = frameScene({ basePadding: 1, ...data });
        return mountBody(Frame, { ...scene, context: { ...scene.context, hostAllowsCard } });
    };

    /** The Inhaltsfläche's computed style. */
    const contentStyle = ({ container }: MountedCollectionBody): CSSStyleDeclaration =>
        getComputedStyle(container.querySelector('.BASE-PAPER-1')!);

    /** The spacing the Inhaltsfläche keeps around the contents, per side in px. */
    const contentPadding = (frame: MountedCollectionBody): number[] => {
        const style = contentStyle(frame);
        return [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft].map(value =>
            parseFloat(value || '0'),
        );
    };

    const radii = ({ container }: MountedCollectionBody): { frame: string; content: string } => ({
        frame: getComputedStyle(container.querySelector('.BASE-PAPER-0')!).borderRadius,
        content: getComputedStyle(container.querySelector('.BASE-PAPER-1')!).borderRadius,
    });

    /** Asserts the published inset per side (one decimal). */
    const expectInset = (inset: [number, number, number, number]): void => {
        const { top, right, bottom, left } = seen!.cornerInset!;
        [top, right, bottom, left].forEach((side, index) => expect(side).toBeCloseTo(inset[index], 1));
    };

    beforeEach(() => {
        seen = undefined;
    });

    afterEach(async () => {
        vi.unstubAllGlobals();
        clearDraftTheme();
        await nextFrame();
    });

    it('96/0: publishes the measured box with the Eckeneinzug per side; the Inhaltsfläche keeps it as padding', async () => {
        // In the browser the inner paper's padding is outside its measured content box.
        measureElements({ 'BASE-PAPER-1': { width: 426, height: 66 } });
        const frame = await mountInsetFrame({}, CORNERS_96_0);

        expect(seen).toMatchObject({ width: 426, height: 66 });
        expectInset([INSET_96, INSET_96, INSET_96, INSET_96]);
        contentPadding(frame).forEach(side => expect(side).toBeCloseTo(INSET_96, 1));
    });

    it('a small surface counts the corners the browser draws: the padding stays inside the surface', async () => {
        // RadioGroup 400 × 100 in its card, padding 1 (8 px), header 20 px high, no footer: the
        // Rahmenfläche measures 392 × 92, the Inhaltsfläche 376 × 36 (BASE-BOX-1's content area).
        // Inhaltsfläche: f = 36 / 96, drawn radius 36 → 32 · 0.2929 ≈ 9.37 px per side (vis-2 radius 4).
        // Rahmenfläche: f = 92 / 96, drawn radius 92 → 88 · 0.2929 ≈ 25.77 px; the padding holds 8 px
        // on the sides and below → 17.77 px remain. Box: 376 − 2 · 17.77 ≈ 340, 36 − 9.37 − 17.77 ≈ 9.
        measureElements({
            'BASE-PAPER-0': { width: 392, height: 92 },
            'BASE-BOX-1': { width: 376, height: 36 },
            'BASE-HEADER': { width: 392, height: 20 },
            'BASE-PAPER-1': { width: 340, height: 9 },
            'BASE-FOOTER': { width: 0, height: 0 },
        });
        const frame = await mountInsetFrame({}, CORNERS_96_0);

        expect(seen).toMatchObject({ width: 340, height: 9 });
        expectInset([9.37, 17.77, 17.77, 17.77]);
        const [top, , bottom] = contentPadding(frame);
        expect(top + bottom).toBeLessThan(36);
    });

    it('corners at the vis-2 radius change nothing', async () => {
        const frame = await mountInsetFrame(
            {},
            { corners: { topLeft: 4, topRight: 4, bottomRight: 4, bottomLeft: 4 } },
        );

        expect(seen).toStrictEqual({ width: undefined, height: undefined });
        expect(contentPadding(frame)).toEqual([0, 0, 0, 0]);
    });

    it('padding 0: the Inhaltsfläche is square and keeps the Eckeneinzug of the round Rahmenfläche', async () => {
        const frame = await mountInsetFrame({ basePadding: 0, noHeader: true }, CORNERS_96_0);

        expect(radii(frame)).toEqual({ frame: '96px 0px', content: '' });
        expectInset([INSET_96, INSET_96, INSET_96, INSET_96]);
    });

    it('an invisible card (no card, colour, shadow, outline) is not rounded and does not inset', async () => {
        const frame = await mountInsetFrame({ noCard: true, baseElevation: 0 }, CORNERS_96_0, {
            hostAllowsCard: false,
        });

        expect(radii(frame)).toEqual({ frame: '', content: '' });
        expect(seen).toStrictEqual({ width: undefined, height: undefined });
        expect(contentPadding(frame)).toEqual([0, 0, 0, 0]);
    });

    it('an invisible card under corners at the vis-2 radius keeps its rounding, as without Theme-Ecken', async () => {
        // Spec user story 10: corners set to the vis-2 radius give the picture without corners —
        // the invisible surfaces stay round (4 px here), only an inset would make them square.
        const frame = await mountInsetFrame(
            { noCard: true, baseElevation: 0 },
            { corners: { topLeft: 4, topRight: 4, bottomRight: 4, bottomLeft: 4 } },
            { hostAllowsCard: false },
        );

        expect(radii(frame)).toEqual({ frame: '4px', content: '4px' });
    });

    it('without the card, an Inhaltsfläche that paints a colour is round and insets', async () => {
        const frame = await mountInsetFrame({ noCard: true, baseElevation: 0, background: '#aa0000' }, CORNERS_96_0, {
            hostAllowsCard: false,
        });

        expect(radii(frame).content).toBe('96px 0px');
        expectInset([INSET_96, INSET_96, INSET_96, INSET_96]);
    });

    it('a background in the widget’s own sx is what the Inhaltsfläche paints', async () => {
        // The Dialog's view frame paints its own background on an otherwise invisible Inhaltsfläche.
        setDraftTheme(CORNERS_96_0);
        await nextFrame();
        const Frame: FC = () => {
            const { data: styleData } = useData('oid');
            return createElement(CollectionBase, { data: styleData, sx: { background: '#aa0000' } });
        };
        const scene = frameScene({ basePadding: 1, noCard: true, baseElevation: 0 });
        const frame = mountBody(Frame, { ...scene, context: { ...scene.context, hostAllowsCard: false } });

        expect(radii(frame).content).toBe('96px 0px');
    });

    it('with CSS variables on (Theme Studio), the padding still counts towards the inset', async () => {
        // The theme answers `var(--vis2c-spacing)` for the padding; its 8 px still lie between the
        // Rahmenfläche and the contents: 26.95 − 8 = 18.95 per side, as without CSS variables.
        await mountInsetFrame(
            { noCard: true, baseElevation: 0, frameBackground: '#336699', noHeader: true },
            { ...CORNERS_96_0, cssVariables: true },
            { hostAllowsCard: false },
        );

        expectInset([18.95, 18.95, 18.95, 18.95]);
    });

    it('a declared own padding counts towards the inset: the larger, not the sum', async () => {
        // Own padding 1 = 8 px (Slider): the contents sit 26.95 px in, not 34.95.
        const frame = await mountInsetFrame({}, CORNERS_96_0, { ownPadding: 1 });

        expectInset([INSET_96, INSET_96, INSET_96, INSET_96]);
        contentPadding(frame).forEach(side => expect(side).toBeCloseTo(INSET_96, 1));
    });

    it('a declared own padding larger than the inset stays as it is', async () => {
        // Own padding 5 = 40 px > 26.95 px: the Inhaltsfläche keeps its own padding.
        const frame = await mountInsetFrame({}, CORNERS_96_0, { ownPadding: 5 });

        expectInset([INSET_96, INSET_96, INSET_96, INSET_96]);
        expect(contentPadding(frame)).toEqual([40, 40, 40, 40]);
    });

    it('with CSS variables on, a declared own padding larger than the inset still stays as it is', async () => {
        // Read as px through the theme's variable: 40 px > 26.95 px, the own padding is not replaced.
        const frame = await mountInsetFrame({}, { ...CORNERS_96_0, cssVariables: true }, { ownPadding: 5 });

        expect(contentStyle(frame).paddingTop).not.toBe(`${INSET_96}px`);
        expect(contentPadding(frame)[0]).not.toBeCloseTo(INSET_96, 1);
    });

    it('without Theme-Ecken a declared own padding pads the Inhaltsfläche as given', async () => {
        const frame = await mountInsetFrame({}, null, { ownPadding: 2 });

        expect(contentPadding(frame)).toEqual([16, 16, 16, 16]);
    });

    it.each([['circle'], ['ellipse']])('the Geometrie form %s keeps its own round clip and no inset', async form => {
        const frame = await mountInsetFrame({ [form]: true }, CORNERS_96_0);

        expect(radii(frame).content).toBe('50%');
        expect(seen).toStrictEqual({ width: undefined, height: undefined });
        expect(contentPadding(frame)).toEqual([0, 0, 0, 0]);
    });
});

describe('CollectionBase Rahmen-Kopf-/-Fußzeile and Eck-Icon keep the Eckeneinzug (ADR-0125 no. 5)', () => {
    // The preview host is gui-components' Theme('light'): vis-2 radius 4 px. Worked examples of
    // 0.2929 · (corner − 4): 96 → 26.95 px, 24 → 5.86 px, 12 → 2.34 px. Padding 1 = 8 px: header and
    // footer already sit half of it, 4 px, from the Rahmenfläche's edge.

    /** Theme-Ecken 96/0: top left and bottom right 96 px, the other two square. */
    const CORNERS_96_0: UserTheme = { corners: { topLeft: 96, topRight: 0, bottomRight: 96, bottomLeft: 0 } };

    const uniform = (value: number): UserTheme => ({
        corners: { topLeft: value, topRight: value, bottomRight: value, bottomLeft: value },
    });

    /** The widget's common icon fields: source, size (percent of 24 px) and offsets. */
    const ICON_FIELDS = { icon: 'corner.svg', iconSize: 50, iconXOffset: '5px', iconYOffset: '7px' };

    /** The box the probe last read through useContentBox(). */
    let seen: ContentBox | undefined;

    const Probe: FC = () => {
        seen = useContentBox();
        return null;
    };

    /** Waits for the draft store's rAF flush and what it re-renders. */
    const nextFrame = (): Promise<void> =>
        act(
            () =>
                new Promise<void>(resolve => {
                    requestAnimationFrame(() => resolve());
                }),
        );

    /** Mounts the frame with header, footer and the probe under the Theme-Ecken (the Theme Studio's draft) or none. */
    const mountLinesFrame = async (
        data: Record<string, unknown>,
        theme: UserTheme | null,
        { hostAllowsCard = true }: { hostAllowsCard?: boolean } = {},
    ): Promise<MountedCollectionBody> => {
        setDraftTheme(theme);
        await nextFrame();
        const Frame: FC = () => {
            const { data: styleData } = useData('oid');
            return createElement(CollectionBase, { data: styleData, oidValue: 42 }, createElement(Probe));
        };
        // The scene mounts without the frame settings: padding 1 (8 px), the standard, stated here.
        const scene = frameScene({ basePadding: 1, noFooter: false, ...data });
        return mountBody(Frame, { ...scene, context: { ...scene.context, hostAllowsCard } });
    };

    /** Where a frame line's text starts: its distance from the Rahmenfläche's top or bottom edge and from its sides, px. */
    const placeOf = (
        { container }: MountedCollectionBody,
        line: 'header' | 'footer',
    ): { edge: number; left: number; right: number } => {
        const style = getComputedStyle(container.querySelector(line === 'header' ? '.BASE-HEADER' : '.BASE-FOOTER')!);
        const px = (value: string): number => parseFloat(value || '0') || 0;
        return {
            edge: px(line === 'header' ? style.marginTop : style.marginBottom),
            left: px(style.paddingLeft),
            right: px(style.paddingRight),
        };
    };

    /** Asserts a line's place to one decimal. */
    const expectPlace = (
        actual: { edge: number; left: number; right: number },
        edge: number,
        left: number,
        right: number,
    ): void => {
        expect(actual.edge).toBeCloseTo(edge, 1);
        expect(actual.left).toBeCloseTo(left, 1);
        expect(actual.right).toBeCloseTo(right, 1);
    };

    beforeEach(() => {
        seen = undefined;
    });

    afterEach(async () => {
        clearDraftTheme();
        await nextFrame();
    });

    it('without Theme-Ecken, header and footer sit half the padding from the edge, as before', async () => {
        const frame = await mountLinesFrame({}, null);

        expectPlace(placeOf(frame, 'header'), 4, 0, 0);
        expectPlace(placeOf(frame, 'footer'), 4, 0, 0);
    });

    it('96/0: the header keeps the inset of its round corner (top left) on both axes', async () => {
        const frame = await mountLinesFrame({}, CORNERS_96_0);

        expectPlace(placeOf(frame, 'header'), 26.95, 26.95, 0);
    });

    it('96/0: the footer keeps the inset of its round corner (bottom right) on both axes', async () => {
        const frame = await mountLinesFrame({}, CORNERS_96_0);

        expectPlace(placeOf(frame, 'footer'), 26.95, 0, 26.95);
    });

    it('24: header and footer move in on both axes, the half padding counted, not added', async () => {
        const frame = await mountLinesFrame({}, uniform(24));

        expectPlace(placeOf(frame, 'header'), 5.86, 5.86, 5.86);
        expectPlace(placeOf(frame, 'footer'), 5.86, 5.86, 5.86);
    });

    it('a small inset within the half padding keeps the line’s distance from the edge', async () => {
        const frame = await mountLinesFrame({}, uniform(12));

        expectPlace(placeOf(frame, 'header'), 4, 2.34, 2.34);
    });

    it('400 × 100 at 96/0: each line stays at its half padding, out of every arc at its height', async () => {
        // State 400 × 100 in its card, padding 1: the Rahmenfläche measures 392 × 92, the browser
        // draws its round corners at 92 px (f = 92 / 96; vis-2 radius 4). On the flat surface the
        // 20 px lines keep their Linienlage at half the padding (ADR-0125 addendum "lines on flat
        // surfaces"): the round end keeps out of its arc with the vis-2 radius's bound 1.17 px,
        // 92 − √(92² − (92 − 5.17)²) − 1.17 ≈ 60.42 px; 68 px from the other edge the opposite
        // 92 px arc reaches 92 − √(92² − 24²) ≈ 3.19 px in.
        measureElements(
            {
                'BASE-PAPER-0': { width: 392, height: 92 },
                'BASE-HEADER': { width: 392, height: 20 },
                'BASE-FOOTER': { width: 392, height: 20 },
            },
            { width: 376, height: 0 },
        );
        try {
            const frame = await mountLinesFrame({}, CORNERS_96_0);

            expectPlace(placeOf(frame, 'header'), 4, 60.42, 3.19);
            expectPlace(placeOf(frame, 'footer'), 4, 3.19, 60.42);
        } finally {
            vi.unstubAllGlobals();
        }
    });

    it.each([['circle'], ['ellipse']])(
        'the Geometrie form %s: header and footer keep the Rahmenfläche’s inset, the Inhaltsfläche none',
        async form => {
            const frame = await mountLinesFrame({ [form]: true }, CORNERS_96_0);

            expectPlace(placeOf(frame, 'header'), 26.95, 26.95, 0);
            expectPlace(placeOf(frame, 'footer'), 26.95, 0, 26.95);
            expect(seen).toStrictEqual({ width: undefined, height: undefined });
        },
    );

    /** The corner icon's distance from its anchor corner, from `calc(<inset>px - <offset>)`: [top, right] inset in px and offsets. */
    const iconPlace = ({ container }: MountedCollectionBody): { top: string[]; right: string[] } => {
        const icon = container.querySelector('img')!;
        const parts = (value: string): string[] => /^calc\((.+)px - (.+)\)$/.exec(value)?.slice(1) ?? [value];
        return { top: parts(icon.style.top), right: parts(icon.style.right) };
    };

    /** Asserts the icon's inset at its corner (one decimal) and that its own offsets act from there. */
    const expectIcon = (frame: MountedCollectionBody, inset: number): void => {
        const { top, right } = iconPlace(frame);
        expect(parseFloat(top[0])).toBeCloseTo(inset, 1);
        expect(parseFloat(right[0])).toBeCloseTo(inset, 1);
        expect([top[1], right[1]]).toEqual(['7px', '5px']);
    };

    it('without Theme-Ecken, the corner icon sits at its corner as before', async () => {
        const frame = await mountLinesFrame(ICON_FIELDS, null);

        expect(iconPlace(frame)).toEqual({ top: ['0', '7px'], right: ['0', '5px'] });
    });

    it('a round top-right corner: the icon keeps its inset, its own offsets act from there', async () => {
        const frame = await mountLinesFrame(ICON_FIELDS, { corners: { topRight: 96 } });

        expectIcon(frame, 26.95);
    });

    it('24: the icon keeps the inset of its 24 px corner', async () => {
        const frame = await mountLinesFrame(ICON_FIELDS, uniform(24));

        expectIcon(frame, 5.86);
    });

    it('96/0: the top-right corner is square, the icon stays at its corner', async () => {
        const frame = await mountLinesFrame(ICON_FIELDS, CORNERS_96_0);

        expectIcon(frame, 0);
    });

    it('on an invisible Rahmenfläche the icon keeps the inset of the painted Inhaltsfläche’s corner', async () => {
        const frame = await mountLinesFrame(
            { ...ICON_FIELDS, noCard: true, baseElevation: 0, background: '#aa0000' },
            { corners: { topRight: 96 } },
            { hostAllowsCard: false },
        );

        expectIcon(frame, 26.95);
    });

    it('the corner icon leaves the Content-Box unchanged', async () => {
        await mountLinesFrame({ noHeaderIcon: true }, CORNERS_96_0);
        const withoutIcon = seen;
        clearDraftTheme();
        await nextFrame();

        await mountLinesFrame(ICON_FIELDS, CORNERS_96_0);

        expect(seen).toStrictEqual(withoutIcon);
    });

    it('an invisible Rahmenfläche (no card, colour, shadow, outline) moves no line', async () => {
        const frame = await mountLinesFrame({ noCard: true, baseElevation: 0 }, CORNERS_96_0, {
            hostAllowsCard: false,
        });

        expectPlace(placeOf(frame, 'header'), 4, 0, 0);
        expectPlace(placeOf(frame, 'footer'), 4, 0, 0);
    });
});

describe('CollectionBase Flächenmaterial Glas on the Rahmenfläche (ADR-0126 no. 4)', () => {
    /** Klarglas as approved on the board: white at 66 %, blur 20 px. */
    const GLASS: UserTheme = {
        palette: {
            mode: 'light',
            background: { paper: '#ffffff' },
            text: { primary: '#1d1d1f', secondary: '#3d3d41' },
        },
        surfaceMaterial: { kind: 'glass', opacity: 0.66, blur: 20 },
    };

    /** Waits for the draft store's rAF flush and what it re-renders. */
    const nextFrame = (): Promise<void> =>
        act(
            () =>
                new Promise<void>(resolve => {
                    requestAnimationFrame(() => resolve());
                }),
        );

    /** Mounts the frame under the theme (the Theme Studio's draft on the canvas), in its card or not. */
    const mountUnder = async (
        theme: UserTheme,
        data: Record<string, unknown>,
        hostAllowsCard = true,
    ): Promise<MountedCollectionBody> => {
        setDraftTheme(theme);
        await nextFrame();
        const Frame: FC = () => {
            const { data: styleData } = useData('oid');
            return createElement(CollectionBase, { data: styleData });
        };
        const scene = frameScene(data);
        return mountBody(Frame, { ...scene, context: { ...scene.context, hostAllowsCard } });
    };

    /** A surface of the mounted frame. */
    const surfaceOf = ({ container }: MountedCollectionBody, surface: 'BASE-PAPER-0' | 'BASE-PAPER-1'): HTMLElement =>
        container.querySelector<HTMLElement>(`.${surface}`)!;

    afterEach(async () => {
        clearDraftTheme();
        await nextFrame();
    });

    it('paints the tint of the Widget-Fläche at the glass opacity on an inheriting card, blurring what lies behind', async () => {
        const frame = surfaceOf(await mountUnder(GLASS, {}), 'BASE-PAPER-0');

        expect(ruleValue(frame, 'background')).toBe('rgba(255, 255, 255, 0.66)');
        expect(ruleValue(frame, 'backdrop-filter')).toBe('blur(20px) saturate(180%)');
    });

    it('draws the light rim and the shadow of the card as glass', async () => {
        const frame = surfaceOf(await mountUnder(GLASS, {}), 'BASE-PAPER-0');

        expect(shadowsOf(frame)).toEqual([
            'inset 0 0 0 1px rgba(255, 255, 255, 0.55)',
            'inset 0 1px 0 rgba(255, 255, 255, 0.85)',
            'inset 0 -1px 0 rgba(0, 0, 0, 0.05)',
            '0 10px 30px rgba(0, 0, 0, 0.16)',
        ]);
    });

    it('paints the tint opaque without backdrop blur and with reduced transparency', async () => {
        const frame = surfaceOf(await mountUnder(GLASS, {}), 'BASE-PAPER-0');

        expect(ruleValue(frame, 'background', 'not ((backdrop-filter')).toBe('#ffffff');
        expect(ruleValue(frame, 'background', 'prefers-reduced-transparency')).toBe('#ffffff');
        expect(ruleValue(frame, 'backdrop-filter', 'prefers-reduced-transparency')).toBe('none');
    });

    it('keeps the Umrandung of an outlined frame instead of its own ring, and casts no shadow then', async () => {
        const frame = surfaceOf(await mountUnder(GLASS, { outlinedFrame: true }), 'BASE-PAPER-0');

        expect(frame.classList.contains('MuiPaper-outlined')).toBe(true);
        expect(shadowsOf(frame)).toEqual([
            'inset 0 1px 0 rgba(255, 255, 255, 0.85)',
            'inset 0 -1px 0 rgba(0, 0, 0, 0.05)',
        ]);
    });

    it('keeps the rounding of the Theme-Ecken', async () => {
        const frame = surfaceOf(
            await mountUnder({ ...GLASS, corners: { topLeft: 24, topRight: 24, bottomRight: 24, bottomLeft: 24 } }, {}),
            'BASE-PAPER-0',
        );

        expect(frame.classList.contains('MuiPaper-rounded')).toBe(true);
        expect(ruleValue(frame, 'backdrop-filter')).toBe('blur(20px) saturate(180%)');
    });

    it('paints the inheriting Inhaltsfläche as a lighter tint without a blur of its own (glass on glass)', async () => {
        const content = surfaceOf(await mountUnder(GLASS, {}), 'BASE-PAPER-1');

        expect(ruleValue(content, 'background')).toBe('rgba(255, 255, 255, 0.42)');
        expect(ruleValue(content, 'backdrop-filter')).toBeUndefined();
    });

    it('paints it as a darker tint under dark glass', async () => {
        const dark: UserTheme = {
            palette: {
                mode: 'dark',
                background: { paper: '#2c2c2e' },
                text: { primary: '#f5f5f7', secondary: '#d1d1d6' },
            },
            surfaceMaterial: { kind: 'glass', opacity: 0.78, blur: 20 },
        };
        const content = surfaceOf(await mountUnder(dark, {}), 'BASE-PAPER-1');

        expect(ruleValue(content, 'background')).toBe('rgba(0, 0, 0, 0.2)');
    });

    it('keeps the tint on the Inhaltsfläche under a Theme-Verlauf: the gradient tints the glass, not the content', async () => {
        const RED_BLUE = 'linear-gradient(90deg, #ff0000 0%, #0000ff 100%)';
        const content = surfaceOf(
            await mountUnder({ ...GLASS, surfaceGradient: { paper: RED_BLUE } }, {}),
            'BASE-PAPER-1',
        );

        expect(ruleValue(content, 'background')).toBe('rgba(255, 255, 255, 0.42)');
    });

    it('lets an own content colour win over the tint', async () => {
        const content = surfaceOf(await mountUnder(GLASS, { background: '#00aa00' }), 'BASE-PAPER-1');

        expect(getComputedStyle(content).background || getComputedStyle(content).backgroundColor).toBe('#00aa00');
    });

    it('leaves the Inhaltsfläche of a card that is no glass (own frame colour) on the paper', async () => {
        const content = surfaceOf(await mountUnder(GLASS, { frameBackground: '#aa0000' }), 'BASE-PAPER-1');

        expect(ruleValue(content, 'background')).toBeUndefined();
        expect(getComputedStyle(content).backgroundColor).toBe('#ffffff');
    });

    it('tints the glass with a Theme-Verlauf of the Widget-Fläche at the glass opacity, opaque in the fallbacks', async () => {
        const RED_BLUE = 'linear-gradient(90deg, #ff0000 0%, #0000ff 100%)';
        const frame = surfaceOf(
            await mountUnder({ ...GLASS, surfaceGradient: { paper: RED_BLUE } }, {}),
            'BASE-PAPER-0',
        );

        expect(ruleValue(frame, 'background')).toBe(
            'linear-gradient(90deg, rgba(255, 0, 0, 0.66) 0%, rgba(0, 0, 255, 0.66) 100%)',
        );
        expect(ruleValue(frame, 'backdrop-filter')).toBe('blur(20px) saturate(180%)');
        expect(ruleValue(frame, 'background', 'not ((backdrop-filter')).toBe(RED_BLUE);
        expect(ruleValue(frame, 'background', 'prefers-reduced-transparency')).toBe(RED_BLUE);
    });

    it('lets an own frame colour win over the glass', async () => {
        const frame = surfaceOf(await mountUnder(GLASS, { frameBackground: '#aa0000' }), 'BASE-PAPER-0');

        expect(getComputedStyle(frame).backgroundColor).toBe('#aa0000');
        expect(ruleValue(frame, 'backdrop-filter')).toBeUndefined();
    });

    it('paints nothing without the card (noCard / embedded)', async () => {
        const frame = surfaceOf(await mountUnder(GLASS, { noCard: true }, false), 'BASE-PAPER-0');

        expect(getComputedStyle(frame).background || getComputedStyle(frame).backgroundColor).toBe('transparent');
        expect(ruleValue(frame, 'backdrop-filter')).toBeUndefined();
    });

    it('stays opaque without Glas', async () => {
        const frame = surfaceOf(await mountUnder({ palette: GLASS.palette }, {}), 'BASE-PAPER-0');

        expect(ruleValue(frame, 'backdrop-filter')).toBeUndefined();
    });
});
