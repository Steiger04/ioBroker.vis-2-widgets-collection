/**
 * Vorlagen cards for the studio panel (ADR-0020, ADR-0126 no. 1).
 *
 * @module ThemeConfigWizard/PresetCards
 * @remarks
 * One card per Vorlage ({@link THEME_PRESETS}), in two groups Hell and Dunkel
 * ({@link presetGroups}) on a grid that adds columns as the panel widens. The card face is a mini
 * UI of the Farbwelt — the Grundfläche holding a Widget-Fläche card with an „Aa“ in the text
 * colour, a primary bar and a secondary dot — so legibility and mood read before the click; the
 * mode icon names light or dark when the group heading has scrolled away. Applying a Vorlage
 * replaces the Farbwelt ({@link applyPreset}); the card whose Farbwelt the theme holds wears an
 * "active" badge ({@link isPresetActive}).
 */

import CheckIcon from '@mui/icons-material/Check';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import { Box, Tooltip, Typography } from '@mui/material';
import type React from 'react';

import Generic from '../Generic';
import { tintOf } from '../lib/helper/colorDerivation';
import { SubGroup } from '../components/controls';
import {
    FARBWELT_PATHS,
    THEME_PRESETS,
    isPresetActive,
    presetColors,
    presetGroups,
    type ThemePreset,
} from '../lib/theme/presets';
import { GLASS_DARKENING } from '../lib/theme/surfaceMaterial';
import type { UserTheme } from '../lib/theme/themeTypes';
import { getNestedValue } from '../lib/theme/themeUtils';

/** Props for {@link PresetCards}. */
interface PresetCardsProps {
    /** Current draft theme (drives the active-card badge). */
    theme: UserTheme;
    /** Applies a Vorlage (replaces the Farbwelt; the panel records one undo step). */
    onApply: (preset: ThemePreset) => void;
}

/**
 * The presets section's summary line: the active preset's name, "custom colours" once the
 * palette or the rest of the Farbwelt ({@link FARBWELT_PATHS}: a Theme-Verlauf, the Flächenmaterial)
 * leaves every preset, and "default" while the theme sets neither.
 */
export function presetsSummary(theme: UserTheme): string {
    const active = THEME_PRESETS.find(preset => isPresetActive(theme, preset));
    if (active) {
        return Generic.t('theme_studio_presets_active', Generic.t(active.labelKey));
    }
    const palette = theme.palette as Record<string, unknown> | undefined;
    const setsColours =
        (palette ? Object.keys(palette).some(key => key !== 'mode') : false) ||
        FARBWELT_PATHS.some(path => path !== 'palette.mode' && getNestedValue<unknown>(theme, path) !== undefined);
    return Generic.t(setsColours ? 'theme_studio_presets_custom' : 'theme_studio_default_value');
}

/**
 * The mini UI: Grundfläche holding a Widget-Fläche card with „Aa“ in the text colour and both accents.
 * A glass Vorlage shows its card as glass (ADR-0126 no. 1): the tint at the glass opacity — a
 * Theme-Verlauf tinted stop by stop ({@link tintOf}) — blurring two blots of the accents on the
 * Grundfläche behind it, dark glass darkening them ({@link GLASS_DARKENING}); glass needs something
 * behind it to show.
 */
function PresetThumb({ preset }: { preset: ThemePreset }): React.JSX.Element {
    const { background, paper, text, primary, secondary } = presetColors(preset);
    const glassOpacity = paper?.glassOpacity;
    const glass = glassOpacity !== undefined;
    return (
        <Box
            aria-hidden
            sx={{
                height: 52,
                borderRadius: 1,
                background: background?.paint,
                ...(glass && {
                    backgroundImage: `radial-gradient(circle at 24% 32%, ${primary} 0 14%, transparent 15%), radial-gradient(circle at 76% 70%, ${secondary} 0 18%, transparent 19%)`,
                }),
                border: 1,
                borderColor: 'divider',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
            }}
        >
            <Box
                sx={{
                    width: '72%',
                    height: 32,
                    borderRadius: 0.75,
                    background: glass ? tintOf(paper?.paint, glassOpacity) : paper?.paint,
                    ...(glass && {
                        backdropFilter: `blur(4px) saturate(180%)${preset.theme.palette?.mode === 'dark' ? ` brightness(${GLASS_DARKENING})` : ''}`,
                    }),
                    boxShadow: 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.75,
                    px: 0.75,
                }}
            >
                <Box
                    component="span"
                    sx={{ color: text, fontSize: 13, fontWeight: 600, lineHeight: 1, flexShrink: 0 }}
                >
                    Aa
                </Box>
                <Box sx={{ flex: 1, height: 4, borderRadius: 2, background: primary }} />
                <Box sx={{ width: 7, height: 7, borderRadius: '50%', background: secondary, flexShrink: 0 }} />
            </Box>
        </Box>
    );
}

/** Vorlagen cards: Hell and Dunkel groups of mini-UI cards on a grid that follows the panel width. */
function PresetCards({ theme, onApply }: PresetCardsProps): React.JSX.Element {
    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {presetGroups().map(group => {
                const title = Generic.t(`theme_wizard_palette_mode_${group.mode}`);
                return (
                    <Box
                        key={group.mode}
                        role="group"
                        aria-label={title}
                    >
                        <SubGroup title={title}>
                            <Box
                                sx={{
                                    display: 'grid',
                                    // Two columns at the panel's narrowest, more as it widens.
                                    gridTemplateColumns: 'repeat(auto-fill, minmax(116px, 1fr))',
                                    gap: 1,
                                }}
                            >
                                {group.presets.map(preset => (
                                    <PresetCard
                                        key={preset.id}
                                        preset={preset}
                                        active={isPresetActive(theme, preset)}
                                        onApply={onApply}
                                    />
                                ))}
                            </Box>
                        </SubGroup>
                    </Box>
                );
            })}
        </Box>
    );
}

/** One Vorlage card: a native button with the mini UI, the mode icon and the name. */
function PresetCard({
    preset,
    active,
    onApply,
}: {
    preset: ThemePreset;
    active: boolean;
    onApply: (preset: ThemePreset) => void;
}): React.JSX.Element {
    const dark = preset.theme.palette?.mode === 'dark';
    const label = Generic.t(preset.labelKey);
    return (
        <Tooltip
            title={active ? Generic.t('theme_studio_preset_active') : label}
            // The card's name is its Vorlage; "active" only describes it.
            describeChild={active}
            arrow
        >
            <Box
                component="button"
                type="button"
                onClick={() => onApply(preset)}
                aria-label={label}
                aria-pressed={active}
                sx={{
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 0.5,
                    p: 1,
                    border: 1,
                    borderColor: active ? 'primary.main' : 'divider',
                    borderRadius: 1.5,
                    bgcolor: 'transparent',
                    // A native button paints the browser's own text colour and font
                    // (black system text — unreadable on the dark chrome theme).
                    color: 'text.primary',
                    font: 'inherit',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'border-color 150ms, background-color 150ms',
                    '&:hover': { bgcolor: 'action.hover' },
                    '&:focus-visible': { outline: 2, outlineColor: 'primary.main', outlineOffset: 1 },
                }}
            >
                <PresetThumb preset={preset} />
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, minWidth: 0 }}>
                    {dark ? (
                        <DarkModeIcon sx={{ fontSize: 13, color: 'text.secondary', flexShrink: 0 }} />
                    ) : (
                        <LightModeIcon sx={{ fontSize: 13, color: 'text.secondary', flexShrink: 0 }} />
                    )}
                    <Typography
                        variant="caption"
                        noWrap
                        sx={{ flex: 1, minWidth: 0, fontWeight: active ? 600 : 400 }}
                    >
                        {label}
                    </Typography>
                </Box>
                {active ? (
                    <Box
                        sx={{
                            position: 'absolute',
                            top: -6,
                            right: -6,
                            width: 18,
                            height: 18,
                            borderRadius: '50%',
                            bgcolor: 'primary.main',
                            color: 'primary.contrastText',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: 1,
                        }}
                    >
                        <CheckIcon sx={{ fontSize: 12 }} />
                    </Box>
                ) : null}
            </Box>
        </Tooltip>
    );
}

export default PresetCards;
