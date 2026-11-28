/**
 * StateChangeDialog — the props-driven value dialog, rendered.
 *
 * @module widgets/StateCollectionWidget/StateChangeDialog.test
 * @remarks
 * Pure prop-level rendering on the renderComponent seam (the CollectionValueDisplay
 * pattern): the state list, commits through `onCommit` (the body's single write
 * chain), the slider gate, the title prop and the close affordance. No context,
 * no socket — everything the dialog knows arrives as props, so the dialog mounts
 * without a provider. The MUI Dialog portals into document.body, hence the
 * `document` queries instead of the mount container.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, type FC } from 'react';
import { createTheme, ThemeProvider } from '@mui/material/styles';

import type { StateStyleData } from '../hooks/useData/types';
import { resolveCollectionTheme } from '../lib/theme/resolveCollectionTheme';
import { paddingSides } from '../lib/testing/paddingSides';
import type { UserTheme } from '../lib/theme/themeTypes';
import { renderComponent, type RenderComponentHandle } from '../lib/testing/testHarness';
import StateChangeDialog, { type StateChangeDialogProps } from './StateChangeDialog';

/** One resolved state row the way useData publishes it; its Feldnummer follows its position here. */
const row = (position: number, value: StateStyleData['value'], label: string): StateStyleData => ({
    fieldNumber: position + 1,
    active: false,
    value,
    label,
});

/** The resolved rows for `[value, label]` pairs, in the order they are given. */
const rows = (...entries: [StateStyleData['value'], string][]): StateStyleData[] =>
    entries.map(([value, label], position) => row(position, value, label));

/** Mounts the dialog fully prop-typed; defaults mirror a two-state boolean widget. */
const mount = (overrides: Partial<StateChangeDialogProps> = {}): RenderComponentHandle<StateChangeDialogProps> => {
    const props: StateChangeDialogProps = {
        states: rows([0, 'OFF'], [1, 'ON']),
        closeHandler: vi.fn(),
        closeLabel: 'close',
        title: 'Wert ändern',
        currentValue: 1,
        onCommit: vi.fn(),
        ...overrides,
    };

    return renderComponent(StateChangeDialog, props);
};

const listItems = (): Element[] => Array.from(document.querySelectorAll('.MuiListItemButton-root'));

const clickItem = (item: Element | undefined): void => {
    act(() => {
        item?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
};

const thumbValue = (): string | null =>
    document.querySelector('.MuiSlider-thumb input')?.getAttribute('aria-valuenow') ?? null;

describe('StateChangeDialog', () => {
    it('renders every state as a selectable list item', () => {
        const handle = mount({ states: rows([0, 'OFF'], [1, 'ON'], [50, 'Dim 50%']) });

        expect(listItems()).toHaveLength(3);
        const dialogText = document.querySelector('.MuiDialog-root')?.textContent ?? '';
        expect(dialogText).toContain('OFF');
        expect(dialogText).toContain('ON');
        expect(dialogText).toContain('Dim 50%');
        handle.unmount();
    });

    it('commits the value of the clicked state through onCommit', () => {
        const onCommit = vi.fn();
        const handle = mount({ onCommit });

        clickItem(listItems()[1]);

        expect(onCommit).toHaveBeenCalledTimes(1);
        expect(onCommit).toHaveBeenCalledWith(1);
        handle.unmount();
    });

    it('renders a slider only when the slider prop is present', () => {
        const withoutSlider = mount();
        expect(document.querySelector('.MuiSlider-root')).toBeNull();
        withoutSlider.unmount();

        const withSlider = mount({ slider: { min: 0, max: 100 } });
        expect(document.querySelector('.MuiSlider-root')).not.toBeNull();
        withSlider.unmount();
    });

    it('labels the slider marks with the passed bounds', () => {
        const handle = mount({ states: [], slider: { min: -20, max: 40 } });

        const dialogText = document.querySelector('.MuiDialog-root')?.textContent ?? '';
        expect(dialogText).toContain('-20');
        expect(dialogText).toContain('40');
        handle.unmount();
    });

    it('draws the title prop as the dialog title', () => {
        const handle = mount({ title: 'Wert ändern' });

        expect(document.querySelector('.MuiDialogTitle-root')?.textContent ?? '').toContain('Wert ändern');
        handle.unmount();
    });

    it('draws the HTML of an alias in its list entry, as the html field and the other list widgets do', () => {
        const handle = mount({ states: rows([1, '<b>Ein</b>']) });

        const bold = listItems()[0]?.querySelector('b');
        expect(bold?.textContent).toBe('Ein');
        expect(listItems()[0]?.textContent).toBe('Ein');
        handle.unmount();
    });

    it('draws the HTML of a header in the title, as the html field and the frame do', () => {
        const handle = mount({ title: '<b>Kopf</b>' });

        const title = document.querySelector('.MuiDialogTitle-root');
        expect(title?.querySelector('b')?.textContent).toBe('Kopf');
        expect(title?.textContent).toBe('Kopf');
        handle.unmount();
    });

    it('closes through the X button', () => {
        const closeHandler = vi.fn();
        const handle = mount({ closeHandler });

        act(() => {
            document
                .querySelector('button[aria-label="close"]')
                ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        });

        expect(closeHandler).toHaveBeenCalledTimes(1);
        handle.unmount();
    });

    it('closes when the backdrop is clicked', () => {
        const closeHandler = vi.fn();
        const handle = mount({ closeHandler });

        act(() => {
            // The backdrop carries MUI's own onClick (target === currentTarget check),
            // so the click must land on the backdrop element itself.
            document.querySelector('.MuiBackdrop-root')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        });

        expect(closeHandler).toHaveBeenCalledTimes(1);
        handle.unmount();
    });

    it('closes when Escape is pressed', () => {
        const closeHandler = vi.fn();
        const handle = mount({ closeHandler });

        act(() => {
            // MUI's keydown handler sits on the modal root; a bubbling Escape
            // from inside the dialog reaches it.
            document
                .querySelector('.MuiDialogTitle-root')
                ?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        });

        expect(closeHandler).toHaveBeenCalledTimes(1);
        handle.unmount();
    });

    it('seeds the slider with the value of a clicked numeric state', () => {
        const onCommit = vi.fn();
        const handle = mount({
            states: rows([80, 'Dim 80%']),
            slider: { min: 0, max: 100 },
            currentValue: 55,
            onCommit,
        });

        clickItem(listItems()[0]);

        expect(thumbValue()).toBe('80');
        expect(onCommit).toHaveBeenCalledWith(80);
        handle.unmount();
    });
});

describe('StateChangeDialog active rows (ticket 14)', () => {
    const marked = (): (string | null)[] =>
        listItems()
            .filter(item => item.classList.contains('Mui-selected'))
            .map(item => item.textContent);

    it('marks the entries whose state is active, duplicates included', () => {
        const [a, b, c] = rows([1, 'A'], [1, 'B'], [2, 'C']);
        const handle = mount({ states: [{ ...a, active: true }, { ...b, active: true }, c] });

        expect(marked()).toEqual(['A', 'B']);
        handle.unmount();
    });

    it('reads the flag and does not compare the current value itself', () => {
        const handle = mount({ states: rows([0, 'OFF'], [1, 'ON']), currentValue: 1 });

        expect(marked()).toEqual([]);
        handle.unmount();
    });
});

describe('StateChangeDialog list over the resolved states (ticket 13)', () => {
    it('draws the states in the order they arrive', () => {
        const handle = mount({ states: rows([100, 'hundert'], [50, 'fünfzig'], [0, 'null']) });

        expect(listItems().map(item => item.textContent)).toEqual(['hundert', 'fünfzig', 'null']);
        handle.unmount();
    });

    it('keeps duplicate values as entries of their own, each committing its value', () => {
        const onCommit = vi.fn();
        const handle = mount({ states: rows([1, 'A'], [1, 'B']), onCommit });

        expect(listItems().map(item => item.textContent)).toEqual(['A', 'B']);

        clickItem(listItems()[1]);

        expect(onCommit).toHaveBeenCalledTimes(1);
        expect(onCommit).toHaveBeenCalledWith(1);
        handle.unmount();
    });

    it.each([
        ['a text', 'an'],
        ['a boolean', true],
    ])('commits %s value as it is and leaves the slider where it was', (_case, value) => {
        const onCommit = vi.fn();
        const handle = mount({
            states: rows([value, 'A']),
            slider: { min: 0, max: 100 },
            currentValue: 55,
            onCommit,
        });

        clickItem(listItems()[0]);

        expect(thumbValue()).toBe('55');
        expect(onCommit).toHaveBeenCalledWith(value);
        handle.unmount();
    });

    it('a row on a number OID that is no number leaves the slider where it was', () => {
        const handle = mount({
            states: rows([NaN, 'A']),
            slider: { min: 0, max: 100 },
            currentValue: 55,
        });

        clickItem(listItems()[0]);

        expect(thumbValue()).toBe('55');
        handle.unmount();
    });
});

describe('StateChangeDialog colours (ticket 18)', () => {
    let handle: RenderComponentHandle<StateChangeDialogProps> | undefined;

    /** Unmounts after a failed expect as well: a dialog left behind would answer the next case's queries. */
    const open = (overrides: Partial<StateChangeDialogProps> = {}): void => {
        handle = mount(overrides);
    };

    afterEach(() => {
        handle?.unmount();
        handle = undefined;
    });

    const GRADIENT = 'linear-gradient(90deg, #ff0000 0%, #0000ff 100%)';
    /** The gradient's midpoint, documented on solidOf. */
    const GRADIENT_MIDPOINT = 'rgb(128, 0, 128)';

    const element = (selector: string): Element => {
        const found = document.querySelector(selector);
        if (!found) {
            throw new Error(`the dialog rendered no ${selector}`);
        }
        return found;
    };

    /** The colour a browser draws: happy-dom hands the `inherit` keyword down instead of resolving it. */
    const paintedColor = (element: Element): string => {
        const { color } = getComputedStyle(element);
        return color === 'inherit' && element.parentElement ? paintedColor(element.parentElement) : color;
    };

    const paper = (): Element => element('.MuiDialog-paper');
    const card = (): Element => element('.MuiDialogContent-root > .MuiPaper-root');
    const title = (): Element => element('.MuiDialogTitle-root');
    const list = (): Element => element('.MuiList-root');

    it('clips a gradient text colour through the title', () => {
        open({ textColor: GRADIENT });

        expect(paintedColor(title())).toBe('transparent');
        expect(getComputedStyle(title()).background).toContain('linear-gradient');
        expect(getComputedStyle(title()).backgroundClip).toBe('text');
    });

    it('paints the list in the Repräsentative Vollfarbe of a gradient text colour', () => {
        open({ textColor: GRADIENT });

        expect(paintedColor(list())).toBe(GRADIENT_MIDPOINT);
    });

    it('lets a solid text colour reach paper, card, title and list', () => {
        open({ textColor: '#0000aa' });

        expect(paintedColor(paper())).toBe('#0000aa');
        expect(paintedColor(card())).toBe('#0000aa');
        expect(paintedColor(title())).toBe('#0000aa');
        expect(paintedColor(list())).toBe('#0000aa');
    });

    it('keeps a colour name on the list, which has no Vollfarbe but can be drawn', () => {
        open({ textColor: 'red' });

        expect(paintedColor(list())).toBe('red');
    });

    it('shows the background through the card instead of covering it', () => {
        open({ backgroundColor: '#123456' });

        expect(getComputedStyle(paper()).backgroundColor).toBe('#123456');
        expect(getComputedStyle(card()).backgroundColor).toBe('transparent');
    });

    it('draws a gradient background on the paper', () => {
        open({ backgroundColor: GRADIENT });

        expect(getComputedStyle(paper()).background).toContain('linear-gradient');
        expect(getComputedStyle(card()).backgroundColor).toBe('transparent');
    });

    it('without colours leaves paper and card on the theme surface', () => {
        open();

        expect(getComputedStyle(paper()).backgroundColor).toBe('#fff');
        expect(getComputedStyle(card()).backgroundColor).toBe('#fff');
    });

    it('treats an empty background like an unset one', () => {
        open({ backgroundColor: '' });

        expect(getComputedStyle(paper()).backgroundColor).toBe('#fff');
        expect(getComputedStyle(card()).backgroundColor).toBe('#fff');
    });
});

describe('StateChangeDialog under the Sperre (review)', () => {
    let handle: RenderComponentHandle<StateChangeDialogProps> | undefined;

    afterEach(() => {
        handle?.unmount();
        handle = undefined;
    });

    it('disables the rows and the slider', () => {
        handle = mount({ locked: true, slider: { min: 0, max: 100 } });

        expect(listItems().map(item => item.getAttribute('aria-disabled'))).toEqual(['true', 'true']);
        expect(document.querySelector<HTMLInputElement>('.MuiSlider-thumb input')?.disabled).toBe(true);
    });

    it('commits nothing on a click: the row is no native button, React holds nothing back', () => {
        const onCommit = vi.fn();
        handle = mount({ locked: true, onCommit });

        clickItem(listItems()[1]);

        expect(onCommit).not.toHaveBeenCalled();
    });

    it('commits nothing on the space key of a row that kept the focus: ButtonBase fires it even disabled', () => {
        const onCommit = vi.fn();
        handle = mount({ locked: true, onCommit });

        act(() => {
            listItems()[1].dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
        });

        expect(onCommit).not.toHaveBeenCalled();
    });

    it('keeps the mark on the Aktiver Zustand', () => {
        const [off, on] = rows([0, 'OFF'], [1, 'ON']);
        handle = mount({ locked: true, states: [off, { ...on, active: true }] });

        expect(listItems()[1].classList.contains('Mui-selected')).toBe(true);
    });

    it('still closes through the X button', () => {
        const closeHandler = vi.fn();
        handle = mount({ locked: true, closeHandler });

        act(() => {
            document
                .querySelector('button[aria-label="close"]')
                ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        });

        expect(closeHandler).toHaveBeenCalledTimes(1);
    });
});

describe('StateChangeDialog accessibility (ticket 19)', () => {
    let handle: RenderComponentHandle<StateChangeDialogProps> | undefined;

    afterEach(() => {
        handle?.unmount();
        handle = undefined;
    });

    it('names the dialog by its title', () => {
        handle = mount({ title: 'Wert ändern' });

        const labelledBy = document.querySelector('[role="dialog"]')?.getAttribute('aria-labelledby') ?? '';

        expect(document.getElementById(labelledBy)?.textContent).toBe('Wert ändern');
    });

    it('labels the close button with the label it is given', () => {
        handle = mount({ closeLabel: 'Schließen' });

        expect(document.querySelector('.MuiDialog-root .MuiIconButton-root')?.getAttribute('aria-label')).toBe(
            'Schließen',
        );
    });
});

describe('StateChangeDialog under the Theme-Ecken (ADR-0125 no. 6)', () => {
    // On a host with the modernDark radius (10 px): 0.2929 · (96 − 10) ≈ 25.19 px. The title keeps
    // 16 px on its sides, the content 24 px at the sides and 20 px below — they count towards it:
    // the paper adds 9.19 px at the top and the sides, 5.19 px below.

    /** Theme-Ecken 96/0: top left and bottom right 96 px, the other two square. */
    const CORNERS_96_0: UserTheme = { corners: { topLeft: 96, topRight: 0, bottomRight: 96, bottomLeft: 0 } };

    let handle: RenderComponentHandle<StateChangeDialogProps & { userTheme: UserTheme }> | undefined;

    afterEach(() => {
        handle?.unmount();
        handle = undefined;
    });

    /** The dialog in the collection theme resolved from a 10 px host and the given user theme. */
    const InTheme: FC<StateChangeDialogProps & { userTheme: UserTheme }> = ({ userTheme, ...props }) => (
        <ThemeProvider theme={resolveCollectionTheme(createTheme({ shape: { borderRadius: 10 } }), {}, userTheme)}>
            <StateChangeDialog {...props} />
        </ThemeProvider>
    );

    const mountIn = (userTheme: UserTheme): void => {
        handle = renderComponent<StateChangeDialogProps & { userTheme: UserTheme }>(InTheme, {
            userTheme,
            states: rows([0, 'OFF'], [1, 'ON']),
            closeHandler: vi.fn(),
            closeLabel: 'close',
            title: 'Wert ändern',
            currentValue: 1,
            onCommit: vi.fn(),
        });
    };

    const paper = (): CSSStyleDeclaration => getComputedStyle(document.querySelector('.MuiDialog-paper')!);
    const closeButton = (): CSSStyleDeclaration =>
        getComputedStyle(document.querySelector('button[aria-label="close"]')!);

    it('keeps title, list and slider out of the four corners', () => {
        mountIn(CORNERS_96_0);

        expect(paper().borderRadius).toBe('96px 0px');
        const sides = paddingSides(paper().padding);
        [9.19, 9.19, 5.19, 9.19].forEach((expected, index) => expect(sides[index]).toBeCloseTo(expected, 2));
    });

    it('keeps title, list and slider out of the corners with CSS variables on (Theme Studio)', () => {
        // The title's p 2 reads `calc(2 * var(--vis2c-spacing))` there — still 16 px.
        mountIn({ ...CORNERS_96_0, cssVariables: true });

        const sides = paddingSides(paper().padding);
        [9.19, 9.19, 5.19, 9.19].forEach((expected, index) => expect(sides[index]).toBeCloseTo(expected, 2));
    });

    it('keeps the close button out of its corner: its own 8 px offsets act from the inset', () => {
        // The top right corner's 25.19 px on both axes, like the frame's corner icon (ADR-0125 no. 5).
        mountIn({ corners: { topLeft: 96, topRight: 96, bottomRight: 96, bottomLeft: 96 } });

        expect(parseFloat(closeButton().top)).toBeCloseTo(33.19, 2);
        expect(parseFloat(closeButton().right)).toBeCloseTo(33.19, 2);
    });

    it('leaves the close button at its own offsets where its corner is square (96/0)', () => {
        // The top right corner is 0 px: no arc reaches the button, whatever the top left corner asks for.
        mountIn(CORNERS_96_0);

        expect(closeButton().top).toBe('8px');
        expect(closeButton().right).toBe('8px');
    });

    it('draws as before without Theme-Ecken', () => {
        mountIn({});

        expect(paper().padding).toBe('');
        expect(closeButton().top).toBe('8px');
        expect(closeButton().right).toBe('8px');
    });

    /** A computed side in px; with CSS variables on happy-dom leaves `calc(k * 8px)` unevaluated. */
    const sidePx = (side: string): number => {
        const product = /^calc\(\s*([\d.]+)\s*\*\s*([\d.]+)px\s*\)$/.exec(side);
        return product ? parseFloat(product[1]) * parseFloat(product[2]) : parseFloat(side);
    };

    /** The computed padding of one dialog part, per side. */
    const partPadding = (part: 'Title' | 'Content'): number[] => {
        const style = getComputedStyle(document.querySelector(`.MuiDialog${part}-root`)!);
        return [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft].map(sidePx);
    };

    it.each<[string, UserTheme]>([
        ['without Theme-Ecken', {}],
        ['under the corners', CORNERS_96_0],
        ['with CSS variables on', { ...CORNERS_96_0, cssVariables: true }],
    ])('keeps the padding of its parts %s: the paper adds to it, never into it', (_case, userTheme) => {
        mountIn(userTheme);

        expect(partPadding('Title')).toEqual([16, 16, 16, 16]);
        // The close button sits between title and content: MUI's flush top after a title does not apply.
        expect(partPadding('Content')).toEqual([20, 24, 20, 24]);
    });
});
