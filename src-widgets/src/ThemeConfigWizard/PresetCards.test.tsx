/**
 * PresetCards — the card face stays readable on the chrome theme.
 *
 * @module ThemeConfigWizard/PresetCards.test
 * @remarks
 * A card is a native `<button>`: without an explicit colour and font it falls back to the
 * browser's button defaults (black system text), unreadable on the dark chrome theme.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { createElement, type FC } from 'react';
import { ThemeProvider } from '@mui/material';

import { createChromeTheme } from '../lib/theme/chromeTheme';
import { THEME_PRESETS, applyPreset, presetColors, presetGroups } from '../lib/theme/presets';
import type { UserTheme } from '../lib/theme/themeTypes';
import { renderComponent, type RenderComponentHandle } from '../lib/testing/testHarness';
import PresetCards from './PresetCards';

let handle: RenderComponentHandle<object> | null = null;

afterEach(() => {
    handle?.unmount();
    handle = null;
});

/** The cards on the dark chrome theme. */
const DarkCards: FC = () =>
    createElement(
        ThemeProvider,
        { theme: createChromeTheme('dark') },
        createElement(PresetCards, { theme: {}, onApply: () => {} }),
    );

/** A probe painted in the chrome theme's primary text colour, for comparison. */
const textColourOfTheme = (): string => {
    const probe = document.createElement('span');
    probe.style.color = createChromeTheme('dark').palette.text.primary;
    document.body.appendChild(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
};

describe('PresetCards', () => {
    it('paints the card text in the theme text colour and the inherited font, not the button defaults', () => {
        handle = renderComponent<object>(DarkCards, {});
        const card = handle.container.querySelector<HTMLButtonElement>('button[aria-pressed]');
        expect(card).not.toBeNull();
        const style = getComputedStyle(card!);
        expect(style.color).toBe(textColourOfTheme());
        expect(style.font).toBe('inherit');
    });
});

/** The cards on the dark chrome theme, with a given draft theme. */
const cardsFor = (theme: UserTheme): FC =>
    function Cards() {
        return createElement(
            ThemeProvider,
            { theme: createChromeTheme('dark') },
            createElement(PresetCards, { theme, onApply: () => {} }),
        );
    };

/** A colour as the browser computes it, for comparison. */
const computed = (property: 'color' | 'backgroundColor', colour: string): string => {
    const probe = document.createElement('span');
    probe.style[property] = colour;
    document.body.appendChild(probe);
    const value = getComputedStyle(probe)[property];
    probe.remove();
    return value;
};

describe('PresetCards — groups and card face', () => {
    it('groups the Vorlagen Hell, then Dunkel, each in catalogue order', () => {
        handle = renderComponent<object>(cardsFor({}), {});
        const groups = Array.from(handle.container.querySelectorAll<HTMLElement>('[role="group"]'));
        expect(groups.map(group => group.getAttribute('aria-label'))).toEqual([
            'theme_wizard_palette_mode_light',
            'theme_wizard_palette_mode_dark',
        ]);
        presetGroups().forEach((group, index) => {
            const names = Array.from(groups[index].querySelectorAll('button[aria-pressed]')).map(
                card => card.querySelector('.MuiTypography-caption')?.textContent,
            );
            expect(names).toEqual(group.presets.map(preset => preset.labelKey));
        });
    });

    it('shows an „Aa“ in the text colour of each Vorlage on its Widget-Fläche, with both accents', () => {
        handle = renderComponent<object>(cardsFor({}), {});
        for (const preset of THEME_PRESETS) {
            const colors = presetColors(preset);
            const card = Array.from(handle.container.querySelectorAll<HTMLElement>('button[aria-pressed]')).find(
                one => one.querySelector('.MuiTypography-caption')?.textContent === preset.labelKey,
            )!;
            const sample = Array.from(card.querySelectorAll<HTMLElement>('*')).find(
                node => node.textContent === 'Aa' && node.children.length === 0,
            );
            expect(sample, preset.id).toBeDefined();
            expect(getComputedStyle(sample!).color, preset.id).toBe(computed('color', colors.text!));
            const painted = Array.from(card.querySelectorAll<HTMLElement>('*')).map(
                node => getComputedStyle(node).backgroundColor,
            );
            // A glass Vorlage shows its Widget-Fläche as glass (next test).
            const paper = colors.paper!.glassOpacity === undefined ? [colors.paper!.paint] : [];
            for (const colour of [colors.background!.paint, ...paper, colors.primary!, colors.secondary!]) {
                expect(painted, `${preset.id} ${colour}`).toContain(computed('backgroundColor', colour));
            }
        }
    });

    it.each([
        ['klarglas', 'rgba(255, 255, 255, 0.53)', 'blur(4px) saturate(180%)'],
        ['rauchglas', 'rgba(44, 44, 46, 0.33)', 'blur(4px) saturate(180%) brightness(0.6)'],
    ])(
        'shows the glass of %s: its Widget-Fläche a tint at the glass opacity, blurring (dark glass: darkening) what lies behind',
        (id, tint, filter) => {
            handle = renderComponent<object>(cardsFor({}), {});
            const card = Array.from(handle.container.querySelectorAll<HTMLElement>('button[aria-pressed]')).find(
                one => one.querySelector('.MuiTypography-caption')?.textContent === `theme_studio_preset_${id}`,
            )!;
            const glass = Array.from(card.querySelectorAll<HTMLElement>('*')).find(
                node => getComputedStyle(node).backgroundColor === computed('backgroundColor', tint),
            );
            expect(glass).toBeDefined();
            expect(getComputedStyle(glass!).backdropFilter).toBe(filter);
        },
    );

    it('makes every card a button in the tab order', () => {
        handle = renderComponent<object>(cardsFor({}), {});
        const cards = Array.from(handle.container.querySelectorAll<HTMLButtonElement>('button[aria-pressed]'));
        expect(cards).toHaveLength(THEME_PRESETS.length);
        expect(cards.every(card => card.tabIndex === 0 && !card.disabled)).toBe(true);
    });

    it('marks the card of the Farbwelt the theme holds, and only it', () => {
        const fjord = THEME_PRESETS.find(preset => preset.id === 'fjord')!;
        handle = renderComponent<object>(cardsFor(applyPreset({ spacing: 4 }, fjord)), {});
        const pressed = Array.from(handle.container.querySelectorAll('button[aria-pressed="true"]')).map(
            card => card.querySelector('.MuiTypography-caption')?.textContent,
        );
        expect(pressed).toEqual(['theme_studio_preset_fjord']);
    });

    it('names every card by its Vorlage, the active one too — "active" is no name', () => {
        const fjord = THEME_PRESETS.find(preset => preset.id === 'fjord')!;
        handle = renderComponent<object>(cardsFor(applyPreset({}, fjord)), {});
        const cards = Array.from(handle.container.querySelectorAll<HTMLButtonElement>('button[aria-pressed]'));
        expect(cards.map(card => card.getAttribute('aria-label'))).toEqual(
            presetGroups().flatMap(group => group.presets.map(preset => preset.labelKey)),
        );
        // "Active" describes the active card (its tooltip as the description), and only it.
        const described = cards.filter(card => card.getAttribute('title') === 'theme_studio_preset_active');
        expect(described.map(card => card.getAttribute('aria-label'))).toEqual(['theme_studio_preset_fjord']);
    });
});
