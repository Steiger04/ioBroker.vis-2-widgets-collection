/**
 * PaletteSection — the colour-mode toggle.
 *
 * @module widgets/collection/ThemeConfigWizard/sections/PaletteSection.test
 * @remarks
 * The default mode (Automatisch, follow the vis-2 host) comes first: Automatisch · Hell · Dunkel.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { act } from 'react';

import { renderComponent, type RenderComponentHandle } from '@/testing/testHarness';
import type { StudioSectionProps } from '@/core/theme/themeTypes';
import PaletteSection from './PaletteSection';

let handle: RenderComponentHandle<StudioSectionProps> | null = null;

afterEach(() => {
    handle?.unmount();
    handle = null;
});

/** The mode toggle's buttons in display order (the first toggle group; the Flächenmaterial has its own). */
const modeButtons = (container: HTMLElement): HTMLButtonElement[] =>
    Array.from(
        container.querySelectorAll<HTMLButtonElement>('.MuiToggleButtonGroup-root')[0].querySelectorAll('button'),
    );

describe('PaletteSection colour mode', () => {
    it('orders the modes Automatisch · Hell · Dunkel', () => {
        handle = renderComponent<StudioSectionProps>(PaletteSection, { theme: {}, onChange: () => {}, expanded: true });
        expect(modeButtons(handle.container).map(button => button.textContent)).toEqual([
            'theme_wizard_palette_mode_auto',
            'theme_wizard_palette_mode_light',
            'theme_wizard_palette_mode_dark',
        ]);
    });

    it('still writes the picked mode (and clears it for Automatisch)', () => {
        const onChange = vi.fn();
        handle = renderComponent<StudioSectionProps>(PaletteSection, {
            theme: { palette: { mode: 'light' } },
            onChange,
            expanded: true,
        });
        const [auto, , dark] = modeButtons(handle.container);
        act(() => dark.click());
        expect(onChange).toHaveBeenLastCalledWith('palette.mode', 'dark');
        act(() => auto.click());
        expect(onChange).toHaveBeenLastCalledWith('palette.mode', undefined);
    });
});

describe('PaletteSection Flächenmaterial without a resolved theme', () => {
    /** The number input beside a glass slider. */
    const numberInput = (container: HTMLElement, label: string): HTMLInputElement | null =>
        container.querySelector<HTMLInputElement>(`input[type="number"][aria-label="${label}"]`);

    it('shows an unset blur at its standard of 20 px and an unset opacity opaque, as the resolution does', () => {
        handle = renderComponent<StudioSectionProps>(PaletteSection, {
            theme: { surfaceMaterial: { kind: 'glass' } },
            onChange: () => {},
            expanded: true,
        });
        expect(numberInput(handle.container, 'theme_studio_glass_blur')?.value).toBe('20');
        expect(numberInput(handle.container, 'theme_studio_glass_opacity')?.value).toBe('100');
    });
});
