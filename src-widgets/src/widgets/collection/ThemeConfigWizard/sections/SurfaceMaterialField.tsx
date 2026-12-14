/**
 * The Flächenmaterial of the Widget-Fläche in the Theme Studio (ADR-0126 no. 4).
 *
 * @module widgets/collection/ThemeConfigWizard/sections/SurfaceMaterialField
 * @remarks
 * Sits in the surface group of the Farben section, after the surface colours: a switch Deckend /
 * Glas, under Glas the glass opacity (in %, the contrast-safe lower bound marked on the track) and
 * the blur (px), and the notice that glass only shows over a picture or a gradient as the view
 * background. The sliders show the glass as the canvas paints it: an unset opacity at its lower
 * bound, an unset blur at its standard ({@link module:core/theme/surfaceMaterial}). Path, range, unit,
 * label, writer and error paths of each control are the glass settings table's
 * ({@link module:widgets/collection/ThemeConfigWizard/glassSettings}); each control reports the error of its value, like the
 * frame settings.
 */

import { Box, ToggleButton, ToggleButtonGroup } from '@mui/material';
import type React from 'react';

import { ErrorFrame, FieldLabel, FieldWithHint, InfoBox, SliderField } from '@/core/ui/controls';
import Generic from '@/core/widget/Generic';
import {
    GLASS_SETTINGS,
    glassErrorOf,
    glassWrite,
    shownGlassRange,
    shownGlassValue,
    type GlassSettingKey,
} from '../glassSettings';
import { GLASS_BLUR_STANDARD, glassLowerBound, isGlassMaterial, surfaceMaterialOf } from '@/core/theme/surfaceMaterial';
import type { StudioSectionProps } from '@/core/theme/themeTypes';

/** The Flächenmaterial controls: Deckend / Glas, and under Glas opacity, blur and the notice. */
function SurfaceMaterialField({
    theme,
    onChange,
    resolved,
    errorFor,
}: Pick<StudioSectionProps, 'theme' | 'onChange' | 'resolved' | 'errorFor'>): React.JSX.Element {
    const isGlass = isGlassMaterial(theme.surfaceMaterial);
    const glass = surfaceMaterialOf(resolved);
    const opacity = shownGlassRange('glassOpacity');
    const blur = shownGlassRange('glassBlur');
    // The contrast-safe lower bound, marked where it lies on the slider (Kontrastprüfung).
    const lowerBound = resolved ? glassLowerBound(resolved) : undefined;
    const safe = lowerBound === undefined ? undefined : shownGlassValue('glassOpacity', lowerBound);
    const marks =
        safe !== undefined && safe >= opacity.min && safe <= opacity.max
            ? [{ value: safe, label: Generic.t('theme_studio_glass_safe') }]
            : undefined;

    /** Writes a glass setting as its control shows the value, through the table's one writer. */
    const write = (key: GlassSettingKey, value: unknown): void => {
        const change = glassWrite(theme, key, value);
        if (change) {
            onChange(change.path, change.value);
        }
    };

    // The switch reports `null` for a click on its active value: nothing to write.
    const handleMaterial = (_event: React.MouseEvent<HTMLElement>, value: string | null): void => {
        if (value !== null) {
            write('surfaceMaterial', value);
        }
    };

    return (
        <Box data-surface-material>
            <ErrorFrame
                sx={{ mt: 1.5 }}
                error={glassErrorOf('surfaceMaterial', errorFor)}
            >
                <FieldWithHint hint={Generic.t('theme_studio_hint_surface_material')}>
                    <FieldLabel>{Generic.t(GLASS_SETTINGS.surfaceMaterial.label)}</FieldLabel>
                    <ToggleButtonGroup
                        exclusive
                        size="small"
                        value={isGlass ? 'glass' : 'opaque'}
                        onChange={handleMaterial}
                    >
                        <ToggleButton value="opaque">{Generic.t('theme_studio_surface_material_opaque')}</ToggleButton>
                        <ToggleButton value="glass">{Generic.t('theme_studio_surface_material_glass')}</ToggleButton>
                    </ToggleButtonGroup>
                </FieldWithHint>
            </ErrorFrame>
            {isGlass ? (
                <>
                    <ErrorFrame
                        sx={{ mt: 1.5 }}
                        error={glassErrorOf('glassOpacity', errorFor)}
                    >
                        <FieldWithHint hint={Generic.t('theme_studio_hint_glass_opacity')}>
                            <SliderField
                                label={Generic.t(GLASS_SETTINGS.glassOpacity.label)}
                                value={shownGlassValue(
                                    'glassOpacity',
                                    glass?.opacity ?? GLASS_SETTINGS.glassOpacity.range.max,
                                )}
                                min={opacity.min}
                                max={opacity.max}
                                marks={marks}
                                onChange={value => write('glassOpacity', value)}
                            />
                        </FieldWithHint>
                    </ErrorFrame>
                    <ErrorFrame
                        sx={{ mt: 1.5 }}
                        error={glassErrorOf('glassBlur', errorFor)}
                    >
                        <FieldWithHint hint={Generic.t('theme_studio_hint_glass_blur')}>
                            <SliderField
                                label={Generic.t(GLASS_SETTINGS.glassBlur.label)}
                                value={shownGlassValue('glassBlur', glass?.blur ?? GLASS_BLUR_STANDARD)}
                                min={blur.min}
                                max={blur.max}
                                onChange={value => write('glassBlur', value)}
                            />
                        </FieldWithHint>
                    </ErrorFrame>
                    <InfoBox text={Generic.t('theme_studio_glass_needs_background')} />
                </>
            ) : null}
        </Box>
    );
}

export default SurfaceMaterialField;
