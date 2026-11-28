/**
 * JsonTableColumnEditorModal — every opening starts from the stored columns.
 *
 * @module widgets/JsonTableCollectionWidget/components/JsonTableColumnEditorModal.test
 * @remarks
 * The modal edits a working copy. Opening it, or new stored columns while it is open, replaces the
 * working copy and selects the first column; nothing of an abandoned edit stays.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createTheme } from '@mui/material/styles';
import type { Connection } from '@iobroker/gui-components';

import JsonTableColumnEditorModal from './JsonTableColumnEditorModal';
import type { ColumnConfigEntry } from '../types';
import { renderComponent, type RenderComponentHandle } from '../../lib/testing/testHarness';
import { resolveCollectionTheme } from '../../lib/theme/resolveCollectionTheme';
import { paddingSides } from '../../lib/testing/paddingSides';

type Props = Parameters<typeof JsonTableColumnEditorModal>[0];

const theme = createTheme();

const props = (open: boolean, columns: ColumnConfigEntry[]): Props => ({
    open,
    onClose: vi.fn(),
    columns,
    onSave: vi.fn(),
    theme: theme as unknown as Props['theme'],
    // No OID: the discovery on open finds nothing and leaves the working copy alone.
    data: {},
    socket: { getState: vi.fn() } as unknown as Connection,
    inheritance: { theme, styleColor: undefined },
});

const mounted: RenderComponentHandle<Props>[] = [];
afterEach(() => {
    mounted.splice(0).forEach(handle => handle.unmount());
});

const mount = (open: boolean, columns: ColumnConfigEntry[]): RenderComponentHandle<Props> => {
    const handle = renderComponent(JsonTableColumnEditorModal, props(open, columns));
    mounted.push(handle);
    return handle;
};

const column = (path: string): ColumnConfigEntry => ({ path, visible: true, headerName: path });

/** The dialog renders into a portal on the body. */
const shows = (key: string): boolean => document.body.textContent?.includes(key) ?? false;

describe('JsonTableColumnEditorModal', () => {
    it('selects the first column when it opens', () => {
        const handle = mount(false, [column('a'), column('b')]);
        handle.rerender(props(true, [column('a'), column('b')]));
        expect(shows('json_table_select_column')).toBe(false);
        expect(shows('json_table_no_columns')).toBe(false);
    });

    it('selects nothing for an empty column list', () => {
        mount(true, []);
        expect(shows('json_table_no_columns')).toBe(true);
    });

    it('replaces the working copy with new stored columns while open', () => {
        const handle = mount(true, [column('a')]);
        handle.rerender(props(true, []));
        expect(shows('json_table_no_columns')).toBe(true);
    });
});

describe('JsonTableColumnEditorModal under the Theme-Ecken (ADR-0125 no. 6)', () => {
    // The editor runs in the collection theme; on a 10 px host 0.2929 · (96 − 10) ≈ 25.19 px. Title
    // and actions keep 12 px above and below, the content reaches the sides: the paper adds 13.19 px
    // above and below, 25.19 px at the sides. The reset confirmation (MUI's parts: 16 px top, 8 px
    // elsewhere) adds 9.19 / 17.19 px.
    const cornered = resolveCollectionTheme(
        createTheme({ shape: { borderRadius: 10 } }),
        {},
        {
            corners: { topLeft: 96, topRight: 96, bottomRight: 96, bottomLeft: 96 },
        },
    );

    const mountIn = (editorTheme: typeof theme): void => {
        mounted.push(
            renderComponent(JsonTableColumnEditorModal, {
                ...props(true, [column('a')]),
                theme: editorTheme as unknown as Props['theme'],
            }),
        );
    };

    const expectSides = (actual: number[], expected: number[]): void => {
        expect(actual).toHaveLength(4);
        actual.forEach((side, index) => expect(side).toBeCloseTo(expected[index], 2));
    };

    const paperPaddings = (): string[] =>
        Array.from(document.body.querySelectorAll('.MuiDialog-paper')).map(paper => getComputedStyle(paper).padding);

    it('keeps the editor window and its reset confirmation out of the four corners', () => {
        mountIn(cornered);
        expect(paperPaddings()).toHaveLength(1);
        expectSides(paddingSides(paperPaddings()[0]), [13.19, 25.19, 13.19, 25.19]);

        act(() => {
            document.body
                .querySelector('[aria-label="json_table_reset_all"]')
                ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        });
        expect(paperPaddings()).toHaveLength(2);
        expectSides(paddingSides(paperPaddings()[1]), [9.19, 17.19, 17.19, 17.19]);
    });

    it('draws as before without Theme-Ecken', () => {
        mountIn(theme);
        expect(paperPaddings()).toEqual(['']);
    });
});
