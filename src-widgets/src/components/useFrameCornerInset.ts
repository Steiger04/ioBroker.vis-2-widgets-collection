/**
 * The frame's Eckeneinzug (ADR-0125): measures CollectionBase's surfaces and lines and feeds the
 * Rahmen-Geometrie.
 *
 * @module components/useFrameCornerInset
 * @remarks
 * The decision itself — square surfaces, the contents' inset, the lines' places, the corner icon's
 * inset — is the pure {@link module:components/frameGeometry}. This hook only measures the sizes the
 * browser draws the surfaces at (the browser scales large corners down to fit a small surface, and
 * the Eckeneinzug counts the radius it draws) and reads the theme's corners and spacing. Without
 * Theme-Ecken nothing is measured.
 */
import { useMemo } from 'react';
import { useTheme } from '@mui/material/styles';

import useElementDimensions from '../hooks/useElementDimensions';
import optionalNumber from '../lib/helper/optionalNumber';
import { cornerGeometryOf } from '../lib/theme/cornerInset';
import { themeSpacingPx } from '../lib/theme/themeSpacing';
import frameGeometry, {
    type FrameGeometry,
    type FrameGeometryInput,
    type Size,
    type SurfacePaint,
} from './frameGeometry';

/** What the hook reads from the frame. */
export interface FrameCornerInsetInput {
    /** The Rahmenfläche (`BASE-PAPER-0`), `null` until it mounts. */
    frame: HTMLElement | null;
    /** The slot the Inhaltsfläche fills (`BASE-BOX-1`), `null` until it mounts. */
    slot: HTMLElement | null;
    /** The header line (`BASE-HEADER`), `null` until it mounts. */
    header: HTMLElement | null;
    /** The footer line (`BASE-FOOTER`), `null` until it mounts. */
    footer: HTMLElement | null;
    /** What the Rahmenfläche paints. */
    framePaint: SurfacePaint;
    /** What the Inhaltsfläche paints, the widget's own background counted. */
    contentPaint: SurfacePaint;
    /** The spacing the widget keeps on the Inhaltsfläche itself, in spacing units (the Slider's padding). */
    ownPadding: number | undefined;
    /** The widget's frame settings. */
    settings: FrameGeometryInput['settings'];
    /** Whether the header line shows text. */
    headerShown: boolean;
    /** Whether the footer line shows text. */
    footerShown: boolean;
}

/** A measured size, or `undefined` while either side is unknown. */
function sizeOf(width: number | undefined, height: number | undefined): Size | undefined {
    return width === undefined || height === undefined ? undefined : { width, height };
}

/**
 * The frame's corner decisions from its measured surfaces (see the module remarks).
 *
 * @param input - The frame's elements, paint, own spacing, settings and lines.
 * @returns The Rahmen-Geometrie's output, referentially stable while its inputs keep their values.
 */
export default function useFrameCornerInset(input: FrameCornerInsetInput): FrameGeometry {
    const { framePaint, contentPaint, ownPadding, settings, headerShown, footerShown } = input;
    const theme = useTheme();
    const geometry = cornerGeometryOf(theme);

    // Observed only with Theme-Ecken; unknown until measured.
    const frame = useElementDimensions(geometry ? input.frame : null);
    const slot = useElementDimensions(geometry ? input.slot : null);
    const headerHeight = useElementDimensions(geometry ? input.header : null).height;
    const footerHeight = useElementDimensions(geometry ? input.footer : null).height;

    // The padding and the widget's own spacing in px, as the theme draws them (CSS variables
    // resolved); an own spacing that names no number keeps none.
    const paddingPx = themeSpacingPx(theme, optionalNumber(settings.basePadding) ?? 0);
    const ownPaddingPx =
        ownPadding !== undefined && Number.isFinite(ownPadding) ? themeSpacingPx(theme, ownPadding) : 0;

    // Keyed on values: the frame builds its paint objects anew on every render, and the theme may
    // be rebuilt with the same corners and spacing.
    const { background: frameBackground, elevation: frameElevation, outlined: frameOutlined } = framePaint;
    const { background: contentBackground, elevation: contentElevation, outlined: contentOutlined } = contentPaint;
    const { basePadding, squaredCorner, square, circle, ellipse } = settings;
    return useMemo(
        () =>
            frameGeometry({
                geometry,
                paddingPx,
                frame: {
                    size: sizeOf(frame.width, frame.height),
                    paint: { background: frameBackground, elevation: frameElevation, outlined: frameOutlined },
                },
                slot: sizeOf(slot.width, slot.height),
                content: {
                    paint: { background: contentBackground, elevation: contentElevation, outlined: contentOutlined },
                    ownPaddingPx,
                },
                header: { shown: headerShown, height: headerHeight },
                footer: { shown: footerShown, height: footerHeight },
                settings: { basePadding, squaredCorner, square, circle, ellipse },
            }),
        [
            geometry,
            paddingPx,
            frame.width,
            frame.height,
            slot.width,
            slot.height,
            frameBackground,
            frameElevation,
            frameOutlined,
            contentBackground,
            contentElevation,
            contentOutlined,
            ownPaddingPx,
            headerShown,
            headerHeight,
            footerShown,
            footerHeight,
            basePadding,
            squaredCorner,
            square,
            circle,
            ellipse,
        ],
    );
}
