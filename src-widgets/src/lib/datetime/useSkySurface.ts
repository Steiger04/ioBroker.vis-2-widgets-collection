/**
 * The sky behind a widget that shows the sun as „Himmel im Hintergrund“.
 *
 * @module lib/datetime/useSkySurface
 */
import { useTheme } from '@mui/material';
import { useMemo } from 'react';

import useCardSurface, { type CardSurface } from '../../hooks/useCardSurface';
import { translate } from '../translate';
import { readColor } from '../widgetFamily/colorStepping';
import { useDaySun } from './daySun';
import { useTellPanel } from './panelReport';
import { skyCard } from './skyCard';

/**
 * Tells the panel that the text colour of the widget gives way to the sky; that of the theme may. Called
 * inside the frame: not every card is sky.
 *
 * @param color - The text colour of the widget.
 */
export function useTellTextColor(color: string | undefined): void {
    const { palette } = useTheme();
    const surface = useCardSurface();
    const gaveWay = surface && color !== palette.text.primary && surface.text !== readColor(color);
    useTellPanel('schriftfarbe', !!gaveWay && translate('datetime_schriftfarbe_angepasst'));
}

/**
 * The sky there is right now, for the widget's card and its Mini-Dialog.
 *
 * @param shown - Whether the widget shows its sun this way.
 * @param color - The text colour of the widget.
 * @returns The surface; nothing without a time or a place.
 */
export function useSkySurface(shown: boolean, color: string | undefined): CardSurface | undefined {
    const theme = useTheme();
    // The one reading of the sun, and with it of the time, above the parts.
    const sun = useDaySun();
    const card = useMemo(() => (shown ? skyCard(theme, color) : undefined), [shown, theme, color]);
    const height = card && sun ? sun.height : undefined;
    return useMemo(() => (height === undefined ? undefined : card?.(height)), [card, height]);
}
