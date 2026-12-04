/**
 * The size-stage module in the body scene, with a stand-in type (ADR-0122 Nr. 3, 5; ADR-0124 Nr. 4).
 *
 * @module lib/heating/HeatingSizeStages.test
 * @remarks
 * A stand-in type hands the module its rule, its stages, its tile and its status through the
 * interface — no Raumthermostat logic. The scene injects the Content-Box the frame publishes.
 * Pinned: the empty content before the first measurement, the `ansicht` cap, the tile hull (whole
 * surface a button, name, open symbol, the warning triangle for a Meldung with the precedence
 * Störung > Hinweis and no sign without one (ADR-0124 Nachtrag 2), the status in the accessible name), motion under `prefers-reduced-motion` and the
 * Mini-Dialog (ADR-0122 Nr. 6, 7): its own measured box — fed here by a ResizeObserver fake, since
 * happy-dom lays nothing out — with the floor Einfach and no `ansicht` cap, open while the widget
 * grows out of Mini, closing back to the tile, in the collection theme — and the same one dialog opened
 * from a stage's trigger, with the focus back there and none offered inside (Nachtrag 2026-11-30
 * K6). With Theme-Ecken the
 * Inhaltsabstand counts towards the Eckeneinzug per side in Voll, Einfach, the tile and the
 * Mini-Dialog, whose hull holds title line and content out of its corners (ADR-0122 Nachtrag
 * 2026-11-28). The focus trap and the real
 * layout are left to the acceptance in the browser.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useTheme, type Theme } from '@mui/material';
import { act, type FC } from 'react';

import {
    collectionScene,
    installInertResizeObserver,
    testScopedMount,
    withContentBox,
} from '../testing/collectionScene';
import { installDialogBoxObserver } from '../testing/dialogBoxObserver';
import CollectionBase from '../../components/CollectionBase';
import useData from '../../hooks/useData';
import type { ContentBox } from '../../hooks/useContentBox';
import { clearDraftTheme, setDraftTheme } from '../theme/draftThemeStore';
import type { UserTheme } from '../theme/themeTypes';
import SizeStages, { type TileStatus } from './HeatingSizeStages';
import type { StageDialog } from '../widgetFamily/SizeStages';
import type { MeasuredBox, SizeStage } from '../widgetFamily/stageRule';

/** The box the ResizeObserver fake reports for the Mini-Dialog's content area; `undefined` reports nothing. */
let dialogBox: MeasuredBox | undefined;

/** The size the ResizeObserver fake reports for the Mini-Dialog's paper; `undefined` reports nothing. */
let dialogPaper: MeasuredBox | undefined;

installDialogBoxObserver({ box: () => dialogBox, paper: () => dialogPaper });
installInertResizeObserver();

/** The themes the stand-in's stages render under, where they render. */
const themesSeen: { where: 'widget' | 'dialog'; theme: Theme }[] = [];

/**
 * The stand-in's drawn stage: names its stage and records the theme it renders under.
 *
 * @param props - Component props.
 * @param props.stage - The drawn stage.
 * @param props.dialog - The widget's dialog the stage may open; none inside it.
 */
function StandInStage({ stage, dialog }: { stage: string; dialog?: StageDialog }): React.JSX.Element {
    const theme = useTheme();
    return (
        <span
            data-stand-in={stage}
            ref={element => {
                if (element) {
                    themesSeen.push({ where: element.closest('[role="dialog"]') ? 'dialog' : 'widget', theme });
                }
            }}
        >
            {stage}
            {dialog ? (
                <button
                    type="button"
                    data-stand-in="trigger"
                    aria-expanded={dialog.open}
                    onClick={event => dialog.onOpen(event.currentTarget)}
                >
                    open
                </button>
            ) : null}
        </span>
    );
}

const mountBody = testScopedMount();

/** The stand-in's rule: Voll from 300 px wide, Einfach from 150 px, else Mini. */
const standInRule = (box: MeasuredBox): SizeStage =>
    box.width >= 300 ? 'voll' : box.width >= 150 ? 'einfach' : 'mini';

/** What the stand-in type hands the module. */
interface StandIn {
    status?: TileStatus;
    name?: string;
    ansicht?: unknown;
    /** The stored Inhaltsabstand; 0 keeps the boxes of the tests that do not look at it. */
    inset?: unknown;
    /** The factor the type names for the tile's head row; none by default. */
    headScale?: number;
    /** The type's reaction to the dialog closing. */
    onDialogClose?: () => void;
}

/** A stand-in type body in its frame. */
const standIn = (props: StandIn = {}): FC => {
    const { status = { tone: 'neutral' }, name = 'Wohnzimmer', ansicht = 'voll', headScale, onDialogClose } = props;
    // An explicit `inset: undefined` stays unset; a test that leaves it out gets 0.
    const inset = Object.hasOwn(props, 'inset') ? props.inset : 0;
    return function StandInBody() {
        const { data } = useData('');
        return (
            <CollectionBase
                data={data}
                cornerIcon={false}
            >
                <SizeStages
                    rule={standInRule}
                    data={{}}
                    ansicht={ansicht}
                    inset={inset}
                    renderStage={(stage, _box, dialog) => (
                        <StandInStage
                            stage={stage}
                            dialog={dialog}
                        />
                    )}
                    renderTile={() => ({
                        main: <span data-stand-in="main">21°</span>,
                        ...(headScale === undefined ? {} : { headScale }),
                    })}
                    name={name}
                    typeName="Raumthermostat"
                    status={status}
                    dialogSize={{ width: 420, height: 700 }}
                    {...(onDialogClose ? { onDialogClose } : {})}
                />
            </CollectionBase>
        );
    };
};

/** The scene, with a box when given — published as it is, its Eckeneinzug per side optional. */
const scene = (box?: ContentBox): ReturnType<typeof collectionScene> => {
    const plain = collectionScene('size-stages-test', { noHeader: true, noFooter: true }, undefined);
    return box ? withContentBox(plain, box) : plain;
};

/** The stage the module drew, if any. */
const stageIn = (container: HTMLElement): string | null =>
    container.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage') ?? null;

/** The tile's button. */
const tileButton = (container: HTMLElement): HTMLElement => {
    const button = container.querySelector<HTMLElement>('[data-widget-family-tile] button[aria-haspopup="dialog"]');
    if (!button) {
        throw new Error('tile button not rendered');
    }
    return button;
};

/** The status sign of the tile: its kind and its tone. */
const statusSign = (container: HTMLElement): { kind: string | null; tone: string | null } => {
    const sign = container.querySelector('[data-heating-status]');
    return { kind: sign?.getAttribute('data-heating-status') ?? null, tone: sign?.getAttribute('data-tone') ?? null };
};

describe('SizeStages: before the first measurement', () => {
    it('leaves the content area empty: no stage, no tile, no control', () => {
        const { container } = mountBody(standIn(), scene());

        expect(stageIn(container)).toBeNull();
        expect(container.querySelector('[data-stand-in]')).toBeNull();
        expect(container.querySelector('[data-widget-family-tile]')).toBeNull();
        expect(container.querySelector('button')).toBeNull();
    });
});

describe('SizeStages: the stage', () => {
    it.each([
        ['Voll', 320, 'voll'],
        ['Einfach', 200, 'einfach'],
        ['Mini', 100, 'mini'],
    ])('draws %s for the box the rule gives it', (_case, width, stage) => {
        const { container } = mountBody(standIn(), scene({ width, height: 200 }));

        expect(stageIn(container)).toBe(stage);
    });

    it('hands Voll and Einfach to the type, Mini to the tile', () => {
        const voll = mountBody(standIn(), scene({ width: 320, height: 200 }));
        expect(voll.container.querySelector('[data-stand-in="voll"]')).not.toBeNull();
        expect(voll.container.querySelector('[data-widget-family-tile]')).toBeNull();

        const mini = mountBody(standIn(), scene({ width: 100, height: 200 }));
        expect(mini.container.querySelector('[data-widget-family-tile] [data-stand-in="main"]')).not.toBeNull();
    });

    it('caps a Voll box at Einfach with `ansicht: einfach`', () => {
        const { container } = mountBody(standIn({ ansicht: 'einfach' }), scene({ width: 320, height: 200 }));

        expect(stageIn(container)).toBe('einfach');
        expect(container.querySelector('[data-stand-in="einfach"]')).not.toBeNull();
    });

    it('keeps a Mini box Mini with `ansicht: einfach` — the cap never raises', () => {
        const { container } = mountBody(standIn({ ansicht: 'einfach' }), scene({ width: 100, height: 200 }));

        expect(stageIn(container)).toBe('mini');
    });

    it('follows the box when it changes', () => {
        const handle = mountBody(standIn(), scene({ width: 320, height: 200 }));
        handle.rerender(scene({ width: 100, height: 200 }));

        expect(stageIn(handle.container)).toBe('mini');
    });
});

describe('SizeStages: the tile hull', () => {
    const MINI = { width: 100, height: 200 };

    it('is one button over the whole tile, operable by keyboard as a native button', () => {
        const { container } = mountBody(standIn(), scene(MINI));
        const button = tileButton(container);

        expect(button.tagName).toBe('BUTTON');
        expect(button.hasAttribute('disabled')).toBe(false);
        expect(button.getAttribute('aria-expanded')).toBe('false');

        act(() => {
            button.click();
        });
        expect(tileButton(container).getAttribute('aria-expanded')).toBe('true');
    });

    it('keeps its raised controls inside the tile: the tile is a stacking context of its own', () => {
        const { container } = mountBody(standIn(), scene(MINI));

        expect(getComputedStyle(container.querySelector<HTMLElement>('[data-widget-family-tile]')!).isolation).toBe(
            'isolate',
        );
    });

    it('shows the name and the open symbol, and no status sign without a Meldung', () => {
        const { container } = mountBody(standIn(), scene(MINI));
        const tile = container.querySelector('[data-widget-family-tile]')!;

        expect(tile.textContent).toContain('Wohnzimmer');
        expect(statusSign(container).kind).toBeNull();
        expect(tile.querySelector('[data-heating-open]')).not.toBeNull();
    });

    it('names the status in its accessible name', () => {
        const { container } = mountBody(standIn({ status: { tone: 'heizt', label: 'Heizt' } }), scene(MINI));

        expect(tileButton(container).getAttribute('aria-label')).toBe('Wohnzimmer, Heizt');
    });

    it('shows no name line without a name and falls back to the type name for assistive technology', () => {
        const { container } = mountBody(standIn({ name: '' }), scene(MINI));

        expect(container.querySelector('[data-heating-tile-name]')).toBeNull();
        expect(tileButton(container).getAttribute('aria-label')).toBe('Raumthermostat');
    });

    it.each<[string, TileStatus, { kind: string | null; tone: string | null }]>([
        [
            'a Störung over a Hinweis tone',
            { tone: 'heizt', message: 'störung', label: 'Nicht erreichbar' },
            { kind: 'triangle', tone: 'störung' },
        ],
        [
            'a Hinweis over the chip tone',
            { tone: 'kühl', message: 'hinweis', label: 'Batterie schwach' },
            { kind: 'triangle', tone: 'hinweis' },
        ],
        ['no sign for heizt without a Meldung', { tone: 'heizt', label: 'Heizt' }, { kind: null, tone: null }],
        ['no sign for kühl without a Meldung', { tone: 'kühl', label: 'Fenster offen' }, { kind: null, tone: null }],
        ['no sign for neutral without a Meldung', { tone: 'neutral' }, { kind: null, tone: null }],
    ])('takes %s for its status sign', (_case, status, sign) => {
        const { container } = mountBody(standIn({ status }), scene(MINI));

        expect(statusSign(container)).toEqual(sign);
    });

    it("draws its head row — name, open symbol and status sign — at the type's factor", () => {
        const status: TileStatus = { tone: 'neutral', message: 'störung' };
        const plain = mountBody(standIn({ status }), scene(MINI)).container;
        const grown = mountBody(standIn({ status, headScale: 1.25 }), scene(MINI)).container;
        const style = (container: HTMLElement, selector: string): CSSStyleDeclaration =>
            getComputedStyle(container.querySelector<HTMLElement>(selector)!);

        // The design: the theme's body2, a 16 px open symbol, a 10 × 9 px triangle.
        expect(style(plain, '[data-heating-tile-name]').fontSize).toBe('14px');
        expect(style(plain, '[data-heating-open]').fontSize).toBe('16px');
        expect(style(plain, '[data-heating-status]').width).toBe('10px');
        expect(style(grown, '[data-heating-tile-name]').fontSize).toBe('17.5px');
        expect(style(grown, '[data-heating-open]').fontSize).toBe('20px');
        expect([style(grown, '[data-heating-status]').width, style(grown, '[data-heating-status]').height]).toEqual([
            '12.5px',
            '11.25px',
        ]);
    });
});

describe('SizeStages: motion', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    /** Answers `prefers-reduced-motion: reduce` as given. */
    const reducedMotion = (reduce: boolean): void => {
        vi.spyOn(window, 'matchMedia').mockImplementation(
            query =>
                ({
                    matches: reduce && query.includes('prefers-reduced-motion: reduce'),
                    media: query,
                    onchange: null,
                    addListener: () => {},
                    removeListener: () => {},
                    addEventListener: () => {},
                    removeEventListener: () => {},
                    dispatchEvent: () => false,
                }) as MediaQueryList,
        );
    };

    const HEATING = { tone: 'heizt', label: 'Heizt' } as const;

    it('ripples the tile by default, and nothing pulses', () => {
        reducedMotion(false);
        const { container } = mountBody(standIn({ status: HEATING }), scene({ width: 100, height: 200 }));

        expect(container.querySelector('[data-pulse]')).toBeNull();
        act(() => {
            tileButton(container).dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        });
        expect(container.querySelector('[data-widget-family-tile] .MuiTouchRipple-root')).not.toBeNull();
        expect(getComputedStyle(tileButton(container)).transition).toContain('background');
    });

    it('runs no animation under prefers-reduced-motion: no ripple, no transition', () => {
        reducedMotion(true);
        const { container } = mountBody(standIn({ status: HEATING }), scene({ width: 100, height: 200 }));

        act(() => {
            tileButton(container).dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        });
        expect(container.querySelector('[data-widget-family-tile] .MuiTouchRipple-root')).toBeNull();
        expect(getComputedStyle(tileButton(container)).transition).not.toContain('background');
    });
});

describe('SizeStages: the Mini-Dialog', () => {
    const MINI = { width: 100, height: 200 };
    const VOLL = { width: 320, height: 200 };

    afterEach(() => {
        dialogBox = undefined;
        themesSeen.length = 0;
    });

    /** The open dialog (portalled into the document body), if any. */
    const dialog = (): HTMLElement | null => document.body.querySelector<HTMLElement>('[role="dialog"]');

    /** The stage drawn inside the dialog, if any. */
    const dialogStage = (): string | null =>
        dialog()?.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage') ?? null;

    /** Mounts the stand-in as Mini and taps its tile. */
    const openFromTile = (props: StandIn = {}): ReturnType<typeof mountBody> => {
        const handle = mountBody(standIn(props), scene(MINI));
        act(() => {
            tileButton(handle.container).click();
        });
        return handle;
    };

    /** Lets the dialog's exit transition run out. */
    const transitionOut = async (): Promise<void> => {
        await act(async () => {
            await new Promise(resolve => setTimeout(resolve, 400));
        });
    };

    it('opens from the tile, titled with the type name and labelled with the Bezeichnung', () => {
        dialogBox = { width: 388, height: 684 };
        const { container } = openFromTile();

        expect(dialog()).not.toBeNull();
        expect(dialog()!.querySelector('[data-widget-family-dialog-title]')!.textContent).toBe('Raumthermostat');
        expect(dialog()!.getAttribute('aria-label')).toBe('Wohnzimmer');
        expect(dialog()!.hasAttribute('aria-labelledby')).toBe(false);
        expect(tileButton(container).getAttribute('aria-expanded')).toBe('true');
    });

    it('falls back to the type name as the accessible name without a Bezeichnung', () => {
        dialogBox = { width: 388, height: 684 };
        openFromTile({ name: '' });

        expect(dialog()!.getAttribute('aria-label')).toBe('Raumthermostat');
    });

    it('shows nothing in the dialog before its area is measured', () => {
        openFromTile();

        expect(dialog()).not.toBeNull();
        expect(dialogStage()).toBeNull();
        expect(dialog()!.querySelector('[data-stand-in]')).toBeNull();
    });

    it('draws the stage the rule gives the dialog box (Voll)', () => {
        dialogBox = { width: 388, height: 684 };
        openFromTile();

        expect(dialogStage()).toBe('voll');
        expect(dialog()!.querySelector('[data-stand-in="voll"]')).not.toBeNull();
    });

    it('never goes below Einfach in the dialog: a small dialog box gives Einfach, no tile', () => {
        dialogBox = { width: 100, height: 200 };
        openFromTile();

        expect(dialogStage()).toBe('einfach');
        expect(dialog()!.querySelector('[data-widget-family-tile]')).toBeNull();
    });

    it('does not cap the dialog at `ansicht: einfach`', () => {
        dialogBox = { width: 388, height: 684 };
        openFromTile({ ansicht: 'einfach' });

        expect(dialogStage()).toBe('voll');
    });

    it('stays open when the widget grows out of Mini', () => {
        dialogBox = { width: 388, height: 684 };
        const handle = openFromTile();
        handle.rerender(scene(VOLL));

        expect(stageIn(handle.container)).toBe('voll');
        expect(dialog()).not.toBeNull();
        expect(dialogStage()).toBe('voll');
    });

    it('draws dialog and content in the collection theme', () => {
        dialogBox = { width: 388, height: 684 };
        const handle = openFromTile();
        handle.rerender(scene(VOLL));

        const widgetTheme = themesSeen.find(seen => seen.where === 'widget')?.theme;
        const dialogTheme = themesSeen.find(seen => seen.where === 'dialog')?.theme;
        expect(widgetTheme).toBeDefined();
        expect(dialogTheme).toBe(widgetTheme);
    });

    it("sets the collection theme's font on the content in widget and dialog, for text outside Typography too", () => {
        dialogBox = { width: 388, height: 684 };
        const handle = openFromTile();
        handle.rerender(scene(VOLL));

        // Quotes around family names are the one thing the computed value normalises.
        const unquoted = (family: string | undefined): string | undefined => family?.replace(/["']/g, '');
        const fontFamily = unquoted(themesSeen.find(seen => seen.where === 'widget')!.theme.typography.fontFamily);
        const widgetContent = handle.container.querySelector<HTMLElement>('[data-widget-family-stage]')!;
        const dialogContent = dialog()!.querySelector<HTMLElement>('[data-widget-family-stage]')!;
        expect(fontFamily).toBeTruthy();
        expect(unquoted(getComputedStyle(widgetContent).fontFamily)).toBe(fontFamily);
        expect(unquoted(getComputedStyle(dialogContent).fontFamily)).toBe(fontFamily);
    });

    it("hands the collection theme's font on to buttons, which do not inherit it by themselves", () => {
        // Browsers give <button> the system font (UA stylesheet), so pills, segments and the tile
        // (ButtonBase, no Typography) kept the system font after a theme font change. happy-dom has
        // no UA stylesheet: the browser's rule stands in here.
        const uaRule = document.createElement('style');
        uaRule.textContent = 'button { font-family: system-ui; }';
        document.head.prepend(uaRule);
        try {
            const handle = mountBody(standIn(), scene(VOLL));

            const unquoted = (family: string | undefined): string | undefined => family?.replace(/["']/g, '');
            const fontFamily = unquoted(themesSeen.find(seen => seen.where === 'widget')!.theme.typography.fontFamily);
            const trigger = handle.container.querySelector<HTMLElement>('[data-widget-family-stage] button')!;
            expect(fontFamily).toBeTruthy();
            expect(unquoted(getComputedStyle(trigger).fontFamily)).toBe(fontFamily);
        } finally {
            uaRule.remove();
        }
    });

    it.each<[string, () => void]>([
        [
            'the close button',
            () => dialog()!.querySelector<HTMLElement>('button[aria-label="widget_family_dialog_close"]')!.click(),
        ],
        [
            'Escape',
            () =>
                dialog()!.dispatchEvent(
                    new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
                ),
        ],
        [
            'a tap beside the dialog',
            () => {
                const backdrop = document.body.querySelector<HTMLElement>('.MuiDialog-container')!;
                backdrop.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
                backdrop.dispatchEvent(new MouseEvent('click', { bubbles: true }));
            },
        ],
    ])('closes on %s and returns the focus to the tile', async (_case, close) => {
        dialogBox = { width: 388, height: 684 };
        const { container } = openFromTile();
        expect(document.activeElement).not.toBe(tileButton(container));

        act(close);
        await transitionOut();

        expect(dialog()).toBeNull();
        expect(tileButton(container).getAttribute('aria-expanded')).toBe('false');
        expect(document.activeElement).toBe(tileButton(container));
    });
});

describe('SizeStages: the Mini-Dialog from a stage (ADR-0122 Nachtrag 2026-11-30, K6)', () => {
    const EINFACH = { width: 200, height: 200 };

    afterEach(() => {
        dialogBox = undefined;
        themesSeen.length = 0;
    });

    const dialog = (): HTMLElement | null => document.body.querySelector<HTMLElement>('[role="dialog"]');

    /** The stand-in stage's trigger in the widget. */
    const trigger = (container: HTMLElement): HTMLElement =>
        container.querySelector<HTMLElement>('[data-stand-in="trigger"]')!;

    const transitionOut = async (): Promise<void> => {
        await act(async () => {
            await new Promise(resolve => setTimeout(resolve, 400));
        });
    };

    it("opens the widget's one dialog from the stage's trigger, Voll inside", () => {
        dialogBox = { width: 388, height: 684 };
        const { container } = mountBody(standIn(), scene(EINFACH));
        expect(trigger(container).getAttribute('aria-expanded')).toBe('false');

        act(() => {
            trigger(container).click();
        });

        expect(document.body.querySelectorAll('[role="dialog"]')).toHaveLength(1);
        expect(dialog()?.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage')).toBe(
            'voll',
        );
        expect(trigger(container).getAttribute('aria-expanded')).toBe('true');
    });

    it('offers no stage inside the dialog a way to open another dialog (at most two levels)', () => {
        // A small dialog box draws Einfach inside — the stage that opens the dialog in the widget.
        dialogBox = { width: 200, height: 200 };
        const { container } = mountBody(standIn(), scene(EINFACH));
        act(() => {
            trigger(container).click();
        });

        expect(dialog()?.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage')).toBe(
            'einfach',
        );
        expect(dialog()?.querySelector('[data-stand-in="trigger"]')).toBeNull();
    });

    it('returns the focus to the trigger on closing and tells the type', async () => {
        dialogBox = { width: 388, height: 684 };
        const onDialogClose = vi.fn();
        const { container } = mountBody(standIn({ onDialogClose }), scene(EINFACH));
        act(() => {
            trigger(container).click();
        });
        expect(document.activeElement).not.toBe(trigger(container));

        act(() => {
            dialog()!.querySelector<HTMLElement>('button[aria-label="widget_family_dialog_close"]')!.click();
        });
        await transitionOut();

        expect(dialog()).toBeNull();
        expect(document.activeElement).toBe(trigger(container));
        expect(onDialogClose).toHaveBeenCalledTimes(1);
    });
});

describe('SizeStages: the Inhaltsabstand (ADR-0122 Nachtrag 2026-11-27)', () => {
    afterEach(() => {
        dialogBox = undefined;
    });

    /** The padding the module keeps around Voll and Einfach, if it draws the inset. */
    const insetOf = (container: HTMLElement): string | null => {
        const inset = container.querySelector<HTMLElement>('[data-widget-family-inset]');
        return inset ? getComputedStyle(inset).padding : null;
    };

    it('keeps the full Inhaltsabstand around Voll and Einfach, in the theme’s spacing units', () => {
        const voll = mountBody(standIn({ inset: 1.5 }), scene({ width: 400, height: 300 }));
        expect(stageIn(voll.container)).toBe('voll');
        expect(insetOf(voll.container)).toBe('12px');

        const einfach = mountBody(standIn({ inset: 2 }), scene({ width: 200, height: 300 }));
        expect(stageIn(einfach.container)).toBe('einfach');
        expect(insetOf(einfach.container)).toBe('16px');
    });

    it('counts the content without it: the rule sees the box minus twice the Inhaltsabstand', () => {
        // The stand-in is Voll from 300 px of width: 324 − 2 × 12 = 300, 323 − 24 = 299.
        expect(stageIn(mountBody(standIn({ inset: 1.5 }), scene({ width: 324, height: 300 })).container)).toBe('voll');
        expect(stageIn(mountBody(standIn({ inset: 1.5 }), scene({ width: 323, height: 300 })).container)).toBe(
            'einfach',
        );
        expect(stageIn(mountBody(standIn({ inset: 0 }), scene({ width: 300, height: 300 })).container)).toBe('voll');
    });

    it.each([
        ['unset', undefined],
        ['emptied', ''],
        ['non-numeric', 'viel'],
    ])('reads the standard 1.5 (12 px) for a value that is %s', (_case, inset) => {
        const { container } = mountBody(standIn({ inset }), scene({ width: 400, height: 300 }));

        expect(insetOf(container)).toBe('12px');
    });

    it('keeps no negative Inhaltsabstand: below 0 reads 0', () => {
        const { container } = mountBody(standIn({ inset: -2 }), scene({ width: 400, height: 300 }));

        expect(insetOf(container)).toBe('0px');
    });

    it('keeps half of it in the tile, and the tile’s button still covers the whole card', () => {
        const { container } = mountBody(standIn({ inset: 2 }), scene({ width: 100, height: 200 }));
        const tile = container.querySelector<HTMLElement>('[data-widget-family-tile]')!;

        expect(stageIn(container)).toBe('mini');
        expect(getComputedStyle(tile).padding).toBe('8px');
        expect(getComputedStyle(tileButton(container)).inset).toBe('0');
    });

    it('keeps the full Inhaltsabstand in the Mini-Dialog instead of a fixed one, and draws it once', () => {
        dialogBox = { width: 388, height: 684 };
        const { container } = mountBody(standIn({ inset: 2 }), scene({ width: 100, height: 200 }));
        act(() => {
            tileButton(container).click();
        });
        const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]')!;
        const area = getComputedStyle(dialog.querySelector<HTMLElement>('[data-widget-family-dialog-box]')!);

        expect([area.paddingLeft, area.paddingRight, area.paddingBottom]).toEqual(['16px', '16px', '16px']);
        expect(dialog.querySelector('[data-widget-family-inset]')).toBeNull();
    });
});

describe('SizeStages: the Inhaltsabstand counted towards the Eckeneinzug (ADR-0122 Nachtrag 2026-11-28)', () => {
    // The preview host is gui-components' Theme('light'): the vis-2 radius is MUI's 4 px here.
    // Worked example of the Eckeneinzug over it: a 96 px corner → 26.95 px; a 0 px corner → none.
    // The injected box is the one the frame publishes: inside the Eckeneinzug, which it carries per
    // side (a 339 px wide widget keeps 339 − 26.95 ≈ 312 with one round corner on a side).

    /** One round corner: top left 96 px, the other three square — insets only top and left. */
    const TOP_LEFT_96: UserTheme = { corners: { topLeft: 96, topRight: 0, bottomRight: 0, bottomLeft: 0 } };

    /** The Eckeneinzug of a 96 px corner over the 4 px vis-2 radius. */
    const INSET_96 = 26.95;

    /** The Eckeneinzug the frame publishes under {@link TOP_LEFT_96}: on top and left only. */
    const TOP_LEFT_96_INSET = { top: INSET_96, right: 0, bottom: 0, left: INSET_96 };

    /** Waits for the draft store's rAF flush and what it re-renders. */
    const nextFrame = (): Promise<void> =>
        act(
            () =>
                new Promise<void>(resolve => {
                    requestAnimationFrame(() => resolve());
                }),
        );

    /** Sets the Theme-Ecken as the open Theme Studio's draft. */
    const withCorners = async (theme: UserTheme): Promise<void> => {
        setDraftTheme(theme);
        await nextFrame();
    };

    /** Per side in px: top, right, bottom, left. */
    const sides = (element: Element): number[] => {
        const style = getComputedStyle(element);
        return [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft].map(value =>
            parseFloat(value || '0'),
        );
    };

    /** Asserts four sides in px, to two decimals. */
    const expectSides = (actual: number[], expected: [number, number, number, number]): void => {
        expect(actual).toHaveLength(4);
        actual.forEach((side, index) => expect(side).toBeCloseTo(expected[index], 1));
    };

    afterEach(async () => {
        dialogBox = undefined;
        dialogPaper = undefined;
        clearDraftTheme();
        await nextFrame();
    });

    it('Voll and Einfach: per side the larger of the Eckeneinzug and the Inhaltsabstand, never the sum', async () => {
        await withCorners(TOP_LEFT_96);
        const { container } = mountBody(
            standIn({ inset: 1.5 }),
            scene({ width: 373, height: 273, cornerInset: TOP_LEFT_96_INSET }),
        );

        expect(stageIn(container)).toBe('voll');
        // Top and left: 26.95 > 12 — the box lies inside the inset already, nothing more.
        expectSides(sides(container.querySelector('[data-widget-family-inset]')!), [0, 12, 12, 0]);

        // 200 − 26.95 ≈ 173, less 12 = 161: Einfach, with the same spacing.
        const einfach = mountBody(
            standIn({ inset: 1.5 }),
            scene({ width: 173, height: 273, cornerInset: TOP_LEFT_96_INSET }),
        );
        expect(stageIn(einfach.container)).toBe('einfach');
        expectSides(sides(einfach.container.querySelector('[data-widget-family-inset]')!), [0, 12, 12, 0]);
    });

    it('the rule reads the box less only what the Inhaltsabstand keeps beyond the Eckeneinzug', async () => {
        await withCorners(TOP_LEFT_96);

        // The stand-in is Voll from 300 px: 339 − 26.95 ≈ 312, less 12 on the right only = 300.
        expect(
            stageIn(
                mountBody(standIn({ inset: 1.5 }), scene({ width: 312, height: 273, cornerInset: TOP_LEFT_96_INSET }))
                    .container,
            ),
        ).toBe('voll');
        // 338 − 26.95 ≈ 311, less 12 = 299.
        expect(
            stageIn(
                mountBody(standIn({ inset: 1.5 }), scene({ width: 311, height: 273, cornerInset: TOP_LEFT_96_INSET }))
                    .container,
            ),
        ).toBe('einfach');
    });

    it('the tile: per side the larger of the Eckeneinzug and half the Inhaltsabstand', async () => {
        await withCorners(TOP_LEFT_96);
        const { container } = mountBody(
            standIn({ inset: 2 }),
            scene({ width: 73, height: 173, cornerInset: TOP_LEFT_96_INSET }),
        );

        expect(stageIn(container)).toBe('mini');
        // Half of 16 px is 8 px: kept on the square right and bottom sides only.
        expectSides(sides(container.querySelector('[data-widget-family-tile]')!), [0, 8, 8, 0]);
        expect(getComputedStyle(tileButton(container)).inset).toBe('0');
    });

    /** Opens the Mini-Dialog from the tile; its area is measured (inside its padding in the browser). */
    const openDialog = (inset: number): { title: HTMLElement; area: HTMLElement } => {
        dialogBox = { width: 388, height: 684 };
        const { container } = mountBody(standIn({ inset }), scene({ width: 100, height: 200 }));
        act(() => {
            tileButton(container).click();
        });
        const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]')!;
        return {
            title: dialog.querySelector<HTMLElement>('[data-widget-family-dialog-title]')!.parentElement!,
            area: dialog.querySelector<HTMLElement>('[data-widget-family-dialog-box]')!,
        };
    };

    it('the Mini-Dialog keeps title line and content out of its four Theme-Ecken', async () => {
        await withCorners({ corners: { topLeft: 96, topRight: 96, bottomRight: 96, bottomLeft: 96 } });
        const { title, area } = openDialog(0);

        // The title line's own 6 px on top, 8 px at the right, 12 px before the title count towards
        // the 26.95 px; it grows by what the top gains (56 − 6 + 26.95), so the close button keeps its row.
        expectSides(sides(title), [INSET_96, INSET_96, 0, INSET_96]);
        expect(parseFloat(getComputedStyle(title).height)).toBeCloseTo(76.95, 1);
        // The area below the title line: at the sides and below, so its measured box lies inside.
        expectSides(sides(area), [0, INSET_96, INSET_96, INSET_96]);
    });

    it('the Mini-Dialog keeps its window size: what the title line grows by comes off the area', async () => {
        const height = (element: HTMLElement): number => parseFloat(getComputedStyle(element).height);
        const plain = openDialog(0);
        // Without Theme-Ecken: the 56 px title line above the area of the Voll design height.
        expect(height(plain.title)).toBe(56);
        const designHeight = height(plain.area);
        act(() => {
            document.body.querySelector<HTMLElement>('[role="dialog"] button[aria-label]')!.click();
        });
        await withCorners({ corners: { topLeft: 96, topRight: 96, bottomRight: 96, bottomLeft: 96 } });

        const { title, area } = openDialog(0);

        // The title line grows to 76.95 px; the window stays 56 px + the design height.
        expect(height(title)).toBeCloseTo(76.95, 1);
        expect(height(title) + height(area)).toBeCloseTo(56 + designHeight, 1);
    });

    it('the Mini-Dialog counts the Inhaltsabstand towards the Eckeneinzug per side, never the sum', async () => {
        await withCorners(TOP_LEFT_96);
        const { title, area } = openDialog(2);

        // 16 px Inhaltsabstand: the title stands 16 + 12 = 28 px in (> 26.95); the square right keeps 8.
        expectSides(sides(title), [INSET_96, 8, 0, 28]);
        expect(parseFloat(getComputedStyle(title).height)).toBeCloseTo(76.95, 1);
        expectSides(sides(area), [0, 16, 16, INSET_96]);
    });

    it('the Mini-Dialog title line keeps no inset where only the corners below are round: no arc reaches it', async () => {
        await withCorners({ corners: { topLeft: 0, topRight: 0, bottomRight: 96, bottomLeft: 96 } });
        // A 404 × 740 paper: the 96 px arcs below reach up 96 px, the title line ends 56 px below the top.
        dialogPaper = { width: 404, height: 740 };
        const { title, area } = openDialog(0);

        // Its own 6 px on top, 8 px at the right, 12 px before the title — as without Theme-Ecken.
        expectSides(sides(title), [6, 8, 0, 12]);
        expect(parseFloat(getComputedStyle(title).height)).toBe(56);
        // The area still keeps out of the corners below.
        expectSides(sides(area), [0, INSET_96, INSET_96, INSET_96]);
    });

    it('at 96/0/96/0 each end of the title line keeps the inset of the corner at its height only', async () => {
        await withCorners({ corners: { topLeft: 96, topRight: 0, bottomRight: 96, bottomLeft: 0 } });
        dialogPaper = { width: 404, height: 740 };
        const { title, area } = openDialog(0);

        // The title at the round top left keeps 26.95 px; the close button at the square top right
        // its own 8 px — the round corner below it lies far below the line.
        expectSides(sides(title), [INSET_96, 8, 0, INSET_96]);
        expect(parseFloat(getComputedStyle(title).height)).toBeCloseTo(76.95, 1);
        expectSides(sides(area), [0, INSET_96, INSET_96, INSET_96]);
    });

    it('on a flat paper the title line takes its Linienlage: it rises, its round end keeps further in', async () => {
        await withCorners({ corners: { topLeft: 96, topRight: 0, bottomRight: 96, bottomLeft: 0 } });
        // A 700 × 350 paper (a low screen), twice as wide as high: the cost's slope 1/350 − reach'/700
        // vanishes where the 96 px arc's slope is 2. With the vis-2 radius's bound 0.2929 · 4 ≈ 1.17
        // px: 96 − d = 96 · 2/√5 → d ≈ 10.13, the line 8.96 px from the top (above its 26.95 px
        // Eckeneinzug, below its own 6 px); its round end 96 − √(96² − 85.87²) − 1.17 ≈ 51.90 px in.
        dialogPaper = { width: 700, height: 350 };
        const { title, area } = openDialog(0);

        expectSides(sides(title), [8.96, 8, 0, 51.9]);
        expect(parseFloat(getComputedStyle(title).height)).toBeCloseTo(58.96, 1);
        // The area keeps out of the corners as before.
        expectSides(sides(area), [0, INSET_96, INSET_96, INSET_96]);
    });

    it('a small Mini-Dialog counts the corners as the browser scales them down to fit its paper', async () => {
        await withCorners({ corners: { topLeft: 96, topRight: 96, bottomRight: 96, bottomLeft: 96 } });
        // A 200 × 150 paper scales its 96 px corners by 150 / 192: 75 px drawn, inset 0.2929 · (75 − 4) ≈ 20.8.
        dialogPaper = { width: 200, height: 150 };
        const { title, area } = openDialog(0);

        expectSides(sides(title), [20.8, 20.8, 0, 20.8]);
        expectSides(sides(area), [0, 20.8, 20.8, 20.8]);
    });
});
