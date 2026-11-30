/**
 * The Flächenmaterial of the Widget-Fläche in the Theme Studio (ADR-0126 no. 4).
 *
 * @module ThemeConfigWizard/sections/SurfaceMaterialField
 * @remarks
 * Sits in the surface group of the Farben section, after the surface colours: a switch Deckend /
 * Glas, under Glas the glass opacity (in %, the contrast-safe lower bound marked on the track) and
 * the blur (px), and the notice that glass only shows over a picture or a gradient as the view
 * background. The sliders show the glass as the canvas paints it: an unset opacity at its lower
 * bound, an unset blur at its standard ({@link module:lib/theme/surfaceMaterial}). Deckend removes
 * the key; each control reports the error of its value, like the frame settings.
 */

import { Box, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import type React from 'react';

import { FieldLabel, FieldWithHint, InfoBox, SliderField } from '../../components/controls';
import Generic from '../../Generic';
import { GLASS_BLUR_STANDARD, glassLowerBound, surfaceMaterialOf } from '../../lib/theme/surfaceMaterial';
import type { StudioSectionProps } from '../../lib/theme/themeTypes';
import { THEME_CONTROL_RANGES, getNestedValue } from '../../lib/theme/themeUtils';

/** The paths whose validation errors the Flächenmaterial reports at its controls. */
export const SURFACE_MATERIAL_ERROR_PATHS: readonly string[] = [
    'surfaceMaterial',
    'surfaceMaterial.kind',
    'surfaceMaterial.opacity',
    'surfaceMaterial.blur',
];

/** A share 0..1 as a whole percentage. */
const percent = (share: number): number => Math.round(share * 100);

/**
 * The parameters of a validation issue as the Flächenmaterial's controls show them: the opacity is
 * stored as a share but its slider shows percent, so the bounds of an out-of-range opacity read in
 * percent too (30–100, not 0.3–1). Other issues keep theirs.
 *
 * @param path - The issue's path.
 * @param params - The issue's parameters.
 * @returns The parameters to show.
 */
export function surfaceMaterialIssueParams(path: string, params: readonly string[]): string[] {
    if (path !== 'surfaceMaterial.opacity') {
        return [...params];
    }
    return params.map(param => {
        const share = Number(param);
        return Number.isFinite(share) ? String(percent(share)) : param;
    });
}

/** A control with the error of its value below it — also the scroll-to-error target. */
function WithError({ error, children }: { error: string | undefined; children: React.ReactNode }): React.JSX.Element {
    return (
        <Box
            data-theme-error={error ? true : undefined}
            sx={{ mt: 1.5 }}
        >
            {children}
            {error ? (
                <Typography
                    variant="caption"
                    color="error"
                    sx={{ display: 'block' }}
                >
                    {error}
                </Typography>
            ) : null}
        </Box>
    );
}

/** The Flächenmaterial controls: Deckend / Glas, and under Glas opacity, blur and the notice. */
function SurfaceMaterialField({
    theme,
    onChange,
    resolved,
    errorFor,
}: Pick<StudioSectionProps, 'theme' | 'onChange' | 'resolved' | 'errorFor'>): React.JSX.Element {
    const isGlass = getNestedValue<unknown>(theme, 'surfaceMaterial.kind') === 'glass';
    const glass = surfaceMaterialOf(resolved);
    const { glassOpacity, glassBlur } = THEME_CONTROL_RANGES;
    const opacityMin = percent(glassOpacity.min);
    const opacityMax = percent(glassOpacity.max);
    // The contrast-safe lower bound, marked where it lies on the slider (Kontrastprüfung).
    const lowerBound = resolved ? glassLowerBound(resolved) : undefined;
    const safe = lowerBound === undefined ? undefined : percent(lowerBound);
    const marks =
        safe !== undefined && safe >= opacityMin && safe <= opacityMax
            ? [{ value: safe, label: Generic.t('theme_studio_glass_safe') }]
            : undefined;

    const handleMaterial = (_event: React.MouseEvent<HTMLElement>, value: string | null): void => {
        if (value === 'glass') {
            onChange('surfaceMaterial', { kind: 'glass' });
        } else if (value === 'opaque') {
            onChange('surfaceMaterial', undefined);
        }
    };

    return (
        <Box data-surface-material>
            <WithError error={errorFor?.('surfaceMaterial.kind') ?? errorFor?.('surfaceMaterial')}>
                <FieldWithHint hint={Generic.t('theme_studio_hint_surface_material')}>
                    <FieldLabel>{Generic.t('theme_studio_surface_material')}</FieldLabel>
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
            </WithError>
            {isGlass ? (
                <>
                    <WithError error={errorFor?.('surfaceMaterial.opacity')}>
                        <FieldWithHint hint={Generic.t('theme_studio_hint_glass_opacity')}>
                            <SliderField
                                label={Generic.t('theme_studio_glass_opacity')}
                                value={percent(glass?.opacity ?? glassOpacity.max)}
                                min={opacityMin}
                                max={opacityMax}
                                marks={marks}
                                onChange={value => onChange('surfaceMaterial.opacity', value / 100)}
                            />
                        </FieldWithHint>
                    </WithError>
                    <WithError error={errorFor?.('surfaceMaterial.blur')}>
                        <FieldWithHint hint={Generic.t('theme_studio_hint_glass_blur')}>
                            <SliderField
                                label={Generic.t('theme_studio_glass_blur')}
                                value={glass?.blur ?? GLASS_BLUR_STANDARD}
                                min={glassBlur.min}
                                max={glassBlur.max}
                                onChange={value => onChange('surfaceMaterial.blur', value)}
                            />
                        </FieldWithHint>
                    </WithError>
                    <InfoBox text={Generic.t('theme_studio_glass_needs_background')} />
                </>
            ) : null}
        </Box>
    );
}

export default SurfaceMaterialField;
