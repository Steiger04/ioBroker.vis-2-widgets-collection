/**
 * TypographySection — the closed font-family select and the corner radii.
 *
 * @module widgets/collection/ThemeConfigWizard/sections/TypographySection.test
 * @remarks
 * Without `typography.fontFamily` the default entry (value `''`) is active; the closed select
 * must still show its label instead of rendering empty. The corner radius is one slider while
 * linked and a 2x2 grid of bounded number fields while unlinked. The fine-tuning weights carry
 * a help hint. Undo-related behaviour (one step per font change, state derived from the draft)
 * is pinned with the real session in ThemeStudioPanel.test.tsx.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { act } from 'react';

import { renderComponent, type RenderComponentHandle } from '@/testing/testHarness';
import type { GoogleFontsMap } from '@/core/theme/themeTypes';
import { CORNER_RADIUS_MAX, THEME_CONTROL_RANGES } from '@/core/theme/themeUtils';
import type { TypographySectionProps } from './TypographySection';
import TypographySection from './TypographySection';

let handle: RenderComponentHandle<TypographySectionProps> | null = null;

afterEach(() => {
    handle?.unmount();
    handle = null;
});

describe('TypographySection font family', () => {
    it('shows the default label in the closed select when no font family is set', () => {
        const mounted = renderComponent<TypographySectionProps>(TypographySection, {
            theme: {},
            onChange: () => {},
            onApply: () => {},
            expanded: true,
        });
        handle = mounted;

        const select = mounted.container.querySelector('.MuiSelect-select');
        expect(select?.textContent).toBe('theme_wizard_typography_font_family_default');
    });
});

describe('TypographySection Google font field', () => {
    it('names the field, shows an example and explains the fetch with a help hint', () => {
        const mounted = renderComponent<TypographySectionProps>(TypographySection, {
            theme: {},
            onChange: () => {},
            onApply: () => {},
            expanded: true,
        });
        handle = mounted;

        const group = mounted.container.querySelector('[data-google-font-group]');
        const input = group?.querySelector<HTMLInputElement>('input[type="text"]');
        expect(input?.closest('.MuiFormControl-root')?.parentElement?.firstElementChild?.textContent).toBe(
            'theme_wizard_typography_google_font_hint',
        );
        expect(input?.placeholder).toBe('theme_studio_google_font_placeholder');
        expect(group?.querySelector('button[aria-label="theme_studio_help_google_font"]')).not.toBeNull();
    });

    it('puts the Load button and the help hint on one row beside the field, below an aligning caption', () => {
        const mounted = renderComponent<TypographySectionProps>(TypographySection, {
            theme: {},
            onChange: () => {},
            onApply: () => {},
            expanded: true,
        });
        handle = mounted;

        const row = mounted.container.querySelector('[data-google-font-group] [data-field-hint-row]');
        expect(
            Array.from(row?.querySelectorAll('button') ?? []).map(b => b.getAttribute('aria-label') ?? b.textContent),
        ).toEqual(['theme_wizard_typography_google_font_load', 'theme_studio_help_google_font']);
        // The invisible caption above the row matches the field's caption, so the row sits on the input.
        expect(row?.previousElementSibling?.getAttribute('aria-hidden')).toBe('true');
    });

    /** Google's answer for one latin face; the woff2 URL names the file. */
    const latinFace = (weight: number, file: string): string =>
        `/* latin */
@font-face {
  font-weight: ${weight};
  src: url(https://fonts.gstatic.com/${file}.woff2) format('woff2');
}
`;

    /** Loads a font through the field against a stubbed Google; returns the fetches and the stored faces. */
    const loadFont = async (
        name: string,
        answer: (url: string) => string,
    ): Promise<{ files: string[]; faces: GoogleFontsMap[string] }> => {
        const fetched = vi.fn((url: string) =>
            Promise.resolve(
                url.endsWith('.woff2') ? new Response(new Uint8Array([1, 2, 3]).buffer) : new Response(answer(url)),
            ),
        );
        vi.stubGlobal('fetch', fetched);
        const onApply = vi.fn();
        const mounted = renderComponent<TypographySectionProps>(TypographySection, {
            theme: {},
            onChange: () => {},
            onApply,
            expanded: true,
        });
        handle = mounted;

        const group = mounted.container.querySelector('[data-google-font-group]');
        const input = group?.querySelector<HTMLInputElement>('input[type="text"]');
        act(() => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, name);
            input?.dispatchEvent(new Event('input', { bubbles: true }));
        });
        const load = Array.from(group?.querySelectorAll('button') ?? []).find(
            button => button.textContent === 'theme_wizard_typography_google_font_load',
        );
        await act(async () => {
            load?.click();
            await vi.waitFor(() => expect(onApply).toHaveBeenCalledOnce());
        });
        vi.unstubAllGlobals();

        const applied = (onApply.mock.calls[0][0] as (prev: object) => { googleFonts: GoogleFontsMap })({});
        return {
            files: fetched.mock.calls.map(([url]) => url).filter(url => url.endsWith('.woff2')),
            faces: applied.googleFonts[name],
        };
    };

    it('embeds Regular and Bold of a loaded font, as the help hint promises', async () => {
        // Google's CSS2 endpoint answers with the regular face only, unless the weights are named.
        const { files, faces } = await loadFont('Lato', url =>
            url.includes('wght@400;700')
                ? latinFace(400, 'regular') + latinFace(700, 'bold')
                : latinFace(400, 'regular'),
        );
        expect(faces.map(({ weight }) => weight)).toEqual([400, 700]);
        expect(files).toHaveLength(2);
    });

    it('embeds the one file of a variable font once, and Bold still draws from it', async () => {
        // A variable font answers both named weights with the same file.
        const { files, faces } = await loadFont('Inter', () => latinFace(400, 'inter') + latinFace(700, 'inter'));
        expect(files).toHaveLength(1);
        expect(faces).toHaveLength(1);

        handle?.unmount();
        handle = renderComponent<TypographySectionProps>(TypographySection, {
            theme: { googleFonts: { Inter: faces } },
            onChange: () => {},
            onApply: () => {},
            expanded: true,
        });
        const css = document.querySelector('style[data-collection-google-fonts]')?.textContent;
        expect(css).toContain('font-weight:400 700;');
    });
});

describe('TypographySection corner radii', () => {
    /** Mounts the expanded section over `theme`; returns the container and the change spy. */
    const mount = (
        theme: TypographySectionProps['theme'],
    ): { container: HTMLElement; onChange: ReturnType<typeof vi.fn> } => {
        const onChange = vi.fn();
        handle = renderComponent<TypographySectionProps>(TypographySection, {
            theme,
            onChange,
            onApply: vi.fn(),
            expanded: true,
        });
        return { container: handle.container, onChange };
    };

    /** The corner link toggle (the button carrying the link / link-off icon). */
    const linkToggle = (container: HTMLElement): HTMLButtonElement => {
        const icon = container.querySelector('[data-testid="LinkIcon"], [data-testid="LinkOffIcon"]');
        const toggle = icon?.closest('button');
        if (!toggle) {
            throw new Error('corner link toggle not found');
        }
        return toggle;
    };

    /** The corner number inputs in DOM order, keyed by their caption. */
    const cornerInputs = (container: HTMLElement): Array<[string, HTMLInputElement]> =>
        Array.from(container.querySelectorAll<HTMLInputElement>('[data-corner-grid] input[type="number"]')).map(
            input => [input.closest('[data-corner]')?.getAttribute('data-corner') ?? '', input],
        );

    /** Types a value like a user would: React listens to the native input event. */
    const type = (input: HTMLInputElement, value: string): void => {
        act(() => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value);
            input.dispatchEvent(new Event('input', { bubbles: true }));
        });
    };

    const rangeSliders = (container: HTMLElement): number => container.querySelectorAll('input[type="range"]').length;

    it('drives all four corners with one slider while linked', () => {
        const { container } = mount({});
        expect(container.querySelector('[data-corner-grid]')).toBeNull();
        // Base font size + the linked radius.
        expect(rangeSliders(container)).toBe(2);
    });

    // A Theme-Auftrag takes what these sliders offer, and the KI-Leitfaden promises it.
    it('offers the font size and the linked radius in the ranges written for the studio', () => {
        const { container } = mount({});
        const ranges = Array.from(container.querySelectorAll<HTMLInputElement>('input[type="range"]')).map(slider => ({
            min: Number(slider.min),
            max: Number(slider.max),
        }));
        expect(ranges).toEqual([THEME_CONTROL_RANGES.fontSize, THEME_CONTROL_RANGES.cornerRadius]);
    });

    it('lays the unlinked corners out as a 2x2 grid of number fields, without sliders', () => {
        const { container } = mount({ corners: { topLeft: 1, topRight: 2, bottomRight: 3, bottomLeft: 4 } });
        // Non-uniform radii open unlinked.
        expect(cornerInputs(container).map(([corner, input]) => [corner, input.value])).toEqual([
            ['topLeft', '1'],
            ['topRight', '2'],
            ['bottomLeft', '4'],
            ['bottomRight', '3'],
        ]);
        // Only the base font size remains a slider.
        expect(rangeSliders(container)).toBe(1);
    });

    it('writes the typed radius to its own corner path', () => {
        const { container, onChange } = mount({});
        act(() => linkToggle(container).click());
        const inputs = new Map(cornerInputs(container));
        type(inputs.get('bottomLeft')!, '12');
        expect(onChange).toHaveBeenLastCalledWith('corners.bottomLeft', 12);
        type(inputs.get('topRight')!, '7.5');
        expect(onChange).toHaveBeenLastCalledWith('corners.topRight', 7.5);
    });

    it('keeps a typed radius within 0 … CORNER_RADIUS_MAX', () => {
        const { container, onChange } = mount({});
        act(() => linkToggle(container).click());
        const inputs = new Map(cornerInputs(container));
        type(inputs.get('topLeft')!, String(CORNER_RADIUS_MAX + 50));
        expect(onChange).toHaveBeenLastCalledWith('corners.topLeft', CORNER_RADIUS_MAX);
        type(inputs.get('topLeft')!, '-3');
        expect(onChange).toHaveBeenLastCalledWith('corners.topLeft', 0);
    });

    it('names every corner field for assistive technology', () => {
        const { container } = mount({ corners: { topLeft: 1, topRight: 2, bottomRight: 3, bottomLeft: 4 } });
        expect(cornerInputs(container).map(([, input]) => input.getAttribute('aria-label'))).toEqual([
            'theme_studio_corner_top_left',
            'theme_studio_corner_top_right',
            'theme_studio_corner_bottom_left',
            'theme_studio_corner_bottom_right',
        ]);
    });

    /** The collapsed section's summary line. */
    const summaryOf = (theme: TypographySectionProps['theme']): string | null | undefined => {
        handle = renderComponent<TypographySectionProps>(TypographySection, {
            theme,
            onChange: vi.fn(),
            onApply: vi.fn(),
            expanded: false,
        });
        return handle.container.querySelector('.MuiTypography-caption')?.textContent;
    };

    it('summarises even corners with one radius', () => {
        expect(summaryOf({ corners: { topLeft: 8, topRight: 8, bottomRight: 8, bottomLeft: 8 } })).toBe(
            'theme_wizard_typography_font_family_default · 14px · r=8',
        );
    });

    it('summarises unequal corners with all four radii, in CSS order', () => {
        expect(summaryOf({ corners: { topLeft: 24, topRight: 96, bottomRight: 2, bottomLeft: 24 } })).toBe(
            'theme_wizard_typography_font_family_default · 14px · r=24/96/2/24',
        );
    });

    it('labels the link toggle by what a click does and exposes its state as pressed', () => {
        const { container } = mount({});
        const toggle = linkToggle(container);
        expect(toggle.getAttribute('aria-pressed')).toBe('true');
        expect(toggle.getAttribute('aria-label')).toBe('theme_studio_corners_unlink');
        // A MUI tooltip, not the native title.
        expect(toggle.hasAttribute('title')).toBe(false);

        act(() => toggle.click());
        const unlinked = linkToggle(container);
        expect(unlinked.getAttribute('aria-pressed')).toBe('false');
        expect(unlinked.getAttribute('aria-label')).toBe('theme_studio_corners_link');
    });
});

describe('TypographySection fine-tuning', () => {
    /** Mounts the expanded section and opens the fine-tuning disclosure. */
    const openFineTuning = (): HTMLElement => {
        handle = renderComponent<TypographySectionProps>(TypographySection, {
            theme: {},
            onChange: () => {},
            onApply: () => {},
            expanded: true,
        });
        const disclosure = Array.from(handle.container.querySelectorAll('button')).find(
            element => element.textContent === 'theme_studio_feintuning',
        );
        act(() => disclosure?.click());
        return handle.container;
    };

    it('shows the weights hint as an info box', () => {
        const container = openFineTuning();
        const hint = Array.from(container.querySelectorAll('[data-info-box]')).map(box => box.textContent);
        expect(hint).toEqual(['theme_studio_feintuning_hint']);
    });

    it('explains the weight roles with a help hint at the weights group', () => {
        const container = openFineTuning();
        const help = container.querySelector('button[aria-label="theme_studio_help_weights"]');
        expect(help).not.toBeNull();
        // The hint sits beside the weight selects, not elsewhere in the section.
        expect(help?.closest('[data-weights-group]')?.textContent).toContain('theme_wizard_typography_weight_light');
    });
});
