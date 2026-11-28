/**
 * FilterDialog — every opening starts from the column's current filter.
 *
 * @module widgets/JsonTableCollectionWidget/components/FilterDialog.test
 * @remarks
 * The dialog edits a draft; opening it (again) or a new current filter while it is open replaces
 * the draft with the current filter, so an abandoned edit never survives into the next opening.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, type FC } from 'react';
import { createTheme, ThemeProvider } from '@mui/material/styles';

import FilterDialog, { type FilterDialogProps } from './FilterDialog';
import { renderComponent, type RenderComponentHandle } from '../../lib/testing/testHarness';
import { paddingSides } from '../../lib/testing/paddingSides';
import { resolveCollectionTheme } from '../../lib/theme/resolveCollectionTheme';
import type { UserTheme } from '../../lib/theme/themeTypes';

const mounted: RenderComponentHandle<FilterDialogProps>[] = [];
afterEach(() => {
    mounted.splice(0).forEach(handle => handle.unmount());
});

const props = (open: boolean, currentValue: unknown): FilterDialogProps => ({
    open,
    onClose: vi.fn(),
    onApply: vi.fn(),
    currentValue,
    columnId: 'temperature',
    columnType: 'number',
});

const mount = (open: boolean, currentValue: unknown): RenderComponentHandle<FilterDialogProps> => {
    const handle = renderComponent(FilterDialog, props(open, currentValue));
    mounted.push(handle);
    return handle;
};

/** The dialog renders into a portal on the body. */
const valueField = (): HTMLInputElement | null => document.body.querySelector('input[type="number"]');

const typeInto = (input: HTMLInputElement, text: string): void => {
    act(() => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
        setter?.call(input, text);
        input.dispatchEvent(new Event('input', { bubbles: true }));
    });
};

describe('FilterDialog', () => {
    it('opens on the current filter', () => {
        mount(true, { operator: 'greaterThan', value: 5 });
        expect(valueField()?.value).toBe('5');
    });

    it('drops an abandoned edit when it opens again', () => {
        const handle = mount(true, { operator: 'greaterThan', value: 5 });
        typeInto(valueField()!, '9');
        expect(valueField()?.value).toBe('9');

        handle.rerender(props(false, { operator: 'greaterThan', value: 5 }));
        handle.rerender(props(true, { operator: 'greaterThan', value: 5 }));
        expect(valueField()?.value).toBe('5');
    });

    it('takes over a new current filter while open', () => {
        const handle = mount(true, { operator: 'greaterThan', value: 5 });
        typeInto(valueField()!, '9');

        handle.rerender(props(true, { operator: 'greaterThan', value: 7 }));
        expect(valueField()?.value).toBe('7');
    });
});

describe('FilterDialog under the Theme-Ecken (ADR-0125 no. 6)', () => {
    // On a host with the modernDark radius (10 px): 0.2929 · (96 − 10) ≈ 25.19 px. Title (16 px top,
    // 24 px sides), content (24 px sides) and actions (24 px sides, 16 px below) keep spacing that
    // counts towards it: the paper adds 9.19 px top and bottom, 1.19 px at the sides.

    /** Theme-Ecken 96 on every corner. */
    const CORNERS_96: UserTheme = { corners: { topLeft: 96, topRight: 96, bottomRight: 96, bottomLeft: 96 } };

    type ThemedProps = FilterDialogProps & { userTheme: UserTheme };

    const themedMounts: RenderComponentHandle<ThemedProps>[] = [];
    afterEach(() => {
        themedMounts.splice(0).forEach(handle => handle.unmount());
        vi.restoreAllMocks();
    });

    /** The dialog in the collection theme resolved from a 10 px host and the given user theme. */
    const InTheme: FC<ThemedProps> = ({ userTheme, ...dialogProps }) => (
        <ThemeProvider theme={resolveCollectionTheme(createTheme({ shape: { borderRadius: 10 } }), {}, userTheme)}>
            <FilterDialog {...dialogProps} />
        </ThemeProvider>
    );

    const mountIn = (userTheme: UserTheme): void => {
        themedMounts.push(renderComponent<ThemedProps>(InTheme, { ...props(true, undefined), userTheme }));
    };

    const paperPadding = (): string => getComputedStyle(document.querySelector('.MuiDialog-paper')!).padding;

    const expectSides = (actual: number[], expected: number[]): void => {
        expect(actual).toHaveLength(4);
        actual.forEach((side, index) => expect(side).toBeCloseTo(expected[index], 2));
    };

    it('keeps title, fields and actions out of the four corners', () => {
        mountIn(CORNERS_96);

        expectSides(paddingSides(paperPadding()), [9.19, 1.19, 9.19, 1.19]);
    });

    it('keeps title, fields and actions out of the corners with CSS variables on (Theme Studio)', () => {
        // The actions' px 3 / pb 2 read `calc(3 * var(--vis2c-spacing))` there — still 24 and 16 px.
        mountIn({ ...CORNERS_96, cssVariables: true });

        expectSides(paddingSides(paperPadding()), [9.19, 1.19, 9.19, 1.19]);
    });

    it('insets nothing full screen (narrow screens): the window has no corners there', () => {
        // useMediaQuery(theme.breakpoints.down('sm')) matches.
        vi.spyOn(window, 'matchMedia').mockImplementation(
            query =>
                ({
                    matches: true,
                    media: query,
                    onchange: null,
                    addListener: vi.fn(),
                    removeListener: vi.fn(),
                    addEventListener: vi.fn(),
                    removeEventListener: vi.fn(),
                    dispatchEvent: vi.fn(),
                }) as MediaQueryList,
        );
        mountIn(CORNERS_96);

        expect(document.querySelector('.MuiDialog-paperFullScreen')).not.toBeNull();
        expect(paperPadding()).toBe('');
    });

    it('draws as before without Theme-Ecken', () => {
        mountIn({});

        expect(paperPadding()).toBe('');
    });

    /** A computed side in px; with CSS variables on happy-dom leaves `calc(k * 8px)` unevaluated. */
    const sidePx = (side: string): number => {
        const product = /^calc\(\s*([\d.]+)\s*\*\s*([\d.]+)px\s*\)$/.exec(side);
        return product ? parseFloat(product[1]) * parseFloat(product[2]) : parseFloat(side);
    };

    /** The computed padding of one dialog part, per side. */
    const partPadding = (part: 'Title' | 'Content' | 'Actions'): number[] => {
        const style = getComputedStyle(document.querySelector(`.MuiDialog${part}-root`)!);
        return [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft].map(sidePx);
    };

    it.each<[string, UserTheme]>([
        ['without Theme-Ecken', {}],
        ['under the corners', CORNERS_96],
        ['with CSS variables on', { ...CORNERS_96, cssVariables: true }],
    ])('keeps the padding of its parts %s: the paper adds to it, never into it', (_case, userTheme) => {
        mountIn(userTheme);

        expect(partPadding('Title')).toEqual([16, 24, 16, 24]);
        expect(partPadding('Content')).toEqual([0, 24, 20, 24]);
        expect(partPadding('Actions')).toEqual([8, 24, 16, 24]);
    });
});
