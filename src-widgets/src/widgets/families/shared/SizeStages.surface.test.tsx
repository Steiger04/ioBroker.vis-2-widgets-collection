/**
 * A type's own surface behind its tile and its Mini-Dialog.
 *
 * @module widgets/families/shared/SizeStages.surface.test
 * @remarks
 * A stand-in type of no family that is always Mini hands the surface to its frame and its size stages.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Typography } from '@mui/material';
import { act, type FC } from 'react';

import { collectionScene, testScopedMount, withContentBox } from '@/testing/collectionScene';
import { installDialogBoxObserver } from '@/testing/dialogBoxObserver';
import { ruleValue } from '@/testing/cssRules';
import { mockReducedMotion } from '@/testing/reducedMotion';
import CollectionBase from '@/core/widget/CollectionBase';
import useData from '@/core/state/useData';
import useCardSurface, { type CardSurface } from '@/core/widget/useCardSurface';
import SizeStages from './SizeStages';

installDialogBoxObserver({ box: () => ({ width: 320, height: 480 }) });

const mountBody = testScopedMount();

const SURFACE: CardSurface = {
    paint: 'linear-gradient(180deg, #00ff00 0%, #00ffff 100%)',
    glassOpacity: 0.7,
    text: 'rgb(1, 2, 3)',
};

/** The dialog's contents: they name the surface they lie on. */
function DialogContent(): React.JSX.Element {
    return <Typography data-stand-in={useCardSurface()?.paint ?? 'none'}>12:30</Typography>;
}

/** The surface the dialog's contents lie on. */
const contentSurface = (dialog: HTMLElement): string | null =>
    dialog.querySelector('[data-stand-in]')!.getAttribute('data-stand-in');

/** Mounts the stand-in's tile; the card and the dialog get their surface each. */
const mountTile = (surfaces: { card?: CardSurface; dialog?: CardSurface }, data = {}): HTMLElement => {
    const StandIn: FC = () => {
        const { data: styleData } = useData('');
        return (
            <CollectionBase
                data={styleData}
                cornerIcon={false}
                surface={surfaces.card}
            >
                <SizeStages
                    rule={() => 'mini'}
                    data={{}}
                    ansicht="voll"
                    inset={2}
                    renderStage={() => <DialogContent />}
                    renderTile={() => <span>12:30</span>}
                    name="Flur"
                    typeName="Uhr"
                    dialogSize={{ width: 420, height: 700 }}
                    surface={surfaces.dialog}
                />
            </CollectionBase>
        );
    };
    return mountBody(
        StandIn,
        withContentBox(collectionScene('surface-test', { noHeader: true, noFooter: true, ...data }, undefined), {
            width: 120,
            height: 60,
        }),
    ).container.querySelector<HTMLElement>('[data-widget-family-tile] button')!;
};

/** Opens the tile's Mini-Dialog. */
const openDialog = (tile: HTMLElement): HTMLElement => {
    act(() => tile.click());
    return document.body.querySelector<HTMLElement>('[role="dialog"]')!;
};

const colorOf = (root: HTMLElement, selector: string): string => getComputedStyle(root.querySelector(selector)!).color;

describe('SizeStages: a surface of the type’s own', () => {
    it('lies behind title line and content of the Mini-Dialog, its colour on every text there', () => {
        const dialog = openDialog(mountTile({ card: SURFACE, dialog: SURFACE }));

        expect(ruleValue(dialog, 'background')).toBe(SURFACE.paint);
        expect(contentSurface(dialog)).toBe(SURFACE.paint);
        for (const text of ['[data-widget-family-dialog-title]', '[data-stand-in]', 'button']) {
            expect([text, colorOf(dialog, text)]).toEqual([text, SURFACE.text]);
        }
    });

    it('shows in the Mini-Dialog also where the widget’s own background hides it on the card', () => {
        const dialog = openDialog(mountTile({ card: SURFACE, dialog: SURFACE }, { background: '#00aa00' }));

        expect(ruleValue(dialog, 'background')).toBe(SURFACE.paint);
    });

    it('stays on the card where the Mini-Dialog gets none', () => {
        const dialog = openDialog(mountTile({ card: SURFACE }));

        expect(contentSurface(dialog)).toBe('none');
    });

    it('marks the tile’s keyboard focus in the surface’s text colour, which reads on it', () => {
        const focusRing = (tile: HTMLElement): string | undefined => {
            tile.classList.add('Mui-focusVisible');
            return ruleValue(tile, 'outline-color');
        };

        expect(focusRing(mountTile({ card: SURFACE }))).toBe(SURFACE.text);
        expect(focusRing(mountTile({ dialog: SURFACE }))).not.toBe(SURFACE.text);
    });
});

describe('SizeStages: the Mini-Dialog’s close button under prefers-reduced-motion', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    /** The ring the close button shows with the keyboard focus on it. */
    const closeButtonRing = (surfaces: Parameters<typeof mountTile>[0]): (string | undefined)[] => {
        const close = openDialog(mountTile(surfaces)).querySelector('button')!;
        act(() => close.focus());
        return [ruleValue(close, 'outline-style'), ruleValue(close, 'outline-color')];
    };

    it('shows its keyboard focus without the ripple', () => {
        mockReducedMotion(true);

        expect(closeButtonRing({})[0]).toBe('solid');
    });

    it('shows it in the text colour of the type’s own surface, which reads on it', () => {
        mockReducedMotion(true);

        expect(closeButtonRing({ dialog: SURFACE })).toEqual(['solid', SURFACE.text]);
    });
});
