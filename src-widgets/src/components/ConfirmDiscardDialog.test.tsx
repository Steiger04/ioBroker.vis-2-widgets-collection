/**
 * ConfirmDiscardDialog — the guard dialog under the Theme-Ecken (ADR-0125 no. 6).
 *
 * @module components/ConfirmDiscardDialog.test
 * @remarks
 * The dialog opens over an editor that runs in the collection theme; with Theme-Ecken its window
 * keeps title, text and buttons out of the corners. On a 10 px host 0.2929 · (96 − 10) ≈ 25.19 px.
 * The MUI Dialog portals into document.body.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FC } from 'react';
import { createTheme, ThemeProvider } from '@mui/material/styles';

import ConfirmDiscardDialog, { type ConfirmDiscardDialogProps } from './ConfirmDiscardDialog';
import { renderComponent, type RenderComponentHandle } from '../lib/testing/testHarness';
import { resolveCollectionTheme } from '../lib/theme/resolveCollectionTheme';
import type { UserTheme } from '../lib/theme/themeTypes';

type ThemedProps = ConfirmDiscardDialogProps & { userTheme: UserTheme };

/** The dialog in the collection theme resolved from a 10 px host and the given user theme. */
const InTheme: FC<ThemedProps> = ({ userTheme, ...dialogProps }) => (
    <ThemeProvider theme={resolveCollectionTheme(createTheme({ shape: { borderRadius: 10 } }), {}, userTheme)}>
        <ConfirmDiscardDialog {...dialogProps} />
    </ThemeProvider>
);

const mounted: RenderComponentHandle<ThemedProps>[] = [];
afterEach(() => {
    mounted.splice(0).forEach(handle => handle.unmount());
});

const mountIn = (userTheme: UserTheme): void => {
    mounted.push(
        renderComponent<ThemedProps>(InTheme, {
            open: true,
            text: 'Discard?',
            onCancel: vi.fn(),
            onConfirm: vi.fn(),
            userTheme,
        }),
    );
};

const paperPadding = (): string => getComputedStyle(document.body.querySelector('.MuiDialog-paper')!).padding;

describe('ConfirmDiscardDialog under the Theme-Ecken (ADR-0125 no. 6)', () => {
    it('keeps title, text and buttons out of the four corners', () => {
        mountIn({ corners: { topLeft: 96, topRight: 96, bottomRight: 96, bottomLeft: 96 } });

        expect(parseFloat(paperPadding())).toBeCloseTo(25.19, 2);
    });

    it('draws as before without Theme-Ecken', () => {
        mountIn({});

        expect(paperPadding()).toBe('');
    });
});
