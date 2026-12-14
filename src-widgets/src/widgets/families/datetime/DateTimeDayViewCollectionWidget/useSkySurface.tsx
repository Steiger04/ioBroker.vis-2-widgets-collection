/**
 * The sky behind a widget that shows the sun as „Himmel im Hintergrund“.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/useSkySurface
 * @remarks
 * The one place above the parts that reads „now“, and only while the sky is shown (ADR-0129 Nachtrag
 * 2026-12-05 no. 1): a reader of its own, beside the frame, so that without the sky a new minute reaches the
 * parts alone. The frame draws again with it, as the card changes with the sun.
 */
import { useTheme } from '@mui/material';
import { useLayoutEffect, useMemo, useState, type ReactElement } from 'react';

import useCardSurface, { type CardSurface } from '@/core/widget/useCardSurface';
import { translate } from '@/core/util/translate';
import { readColor } from '@/widgets/families/shared/colorStepping';
import { useDaySun } from '@/widgets/families/datetime/shared/daySun';
import { useTellPanel } from '@/widgets/families/datetime/shared/panelReport';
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

/** The sky of a widget and what reads it. */
export interface SkySurface {
    /** The surface; nothing while it is not shown, and without a time or a place. */
    readonly sky: CardSurface | undefined;
    /** Reads the sun, and with it the time; to render beside the frame. Nothing while the sky is not shown. */
    readonly reader: ReactElement | null;
}

/** Props of {@link SkyReader}. */
interface SkyReaderProps {
    /** The text colour of the widget. */
    readonly color: string | undefined;
    /** Takes the sky there is now. */
    readonly onRead: (sky: CardSurface | undefined) => void;
}

/**
 * Reads the sky there is right now and hands it on before the card is painted.
 *
 * @param props - See {@link SkyReaderProps}.
 * @param props.color - The text colour of the widget.
 * @param props.onRead - Takes the sky.
 * @returns Nothing to draw.
 */
function SkyReader({ color, onRead }: SkyReaderProps): null {
    const theme = useTheme();
    // The one reading of the sun, and with it of the time, above the parts.
    const daySun = useDaySun();
    const card = useMemo(() => skyCard(theme, color), [theme, color]);
    const height = card && daySun ? daySun.height : undefined;
    const sky = useMemo(() => (height === undefined ? undefined : card?.(height)), [card, height]);
    useLayoutEffect(() => onRead(sky), [onRead, sky]);
    // Shown again later, the card starts from no sky rather than from the sky of then.
    useLayoutEffect(() => () => onRead(undefined), [onRead]);
    return null;
}

/**
 * The sky there is right now, for the widget's card and its Mini-Dialog.
 *
 * @param shown - Whether the widget shows its sun this way.
 * @param color - The text colour of the widget.
 * @returns The surface, and its reader: an element the caller renders beside its frame, else there is no sky.
 */
export function useSkySurface(shown: boolean, color: string | undefined): SkySurface {
    const [read, setRead] = useState<CardSurface>();
    return {
        // Hidden at once, not once the reader is gone.
        sky: shown ? read : undefined,
        reader: shown ? (
            <SkyReader
                color={color}
                onRead={setRead}
            />
        ) : null,
    };
}
