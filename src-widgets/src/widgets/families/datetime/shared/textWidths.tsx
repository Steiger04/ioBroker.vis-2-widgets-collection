/**
 * The widths of a widget's texts, measured by the browser in the font the widget really shows: the plan of
 * a type gets them as an input and measures nothing itself.
 *
 * @module widgets/families/datetime/shared/textWidths
 * @remarks
 * A type names its texts ({@link MeasuredText}) and draws the `probes` of {@link useTextWidths} once, beside
 * its contents. They are never seen; whatever changes their font — the theme's arrives late, the Theme
 * Studio sets another, the widget gets font attributes of its own — changes their size, and the widths
 * follow before the page is painted. Until then, and where nothing is laid out, the fixed widths hold.
 */
import { Box, Typography, useTheme } from '@mui/material';
import type { SystemStyleObject } from '@mui/system';
import type { Theme } from '@mui/material/styles';
import { createContext, useContext, useLayoutEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { flushSync } from 'react-dom';

import type { TextWidths } from '@/widgets/families/shared/stageChoice';

/** A text as it is drawn. */
export interface MeasuredText {
    /**
     * What it may read; the widest counts. Of a text in parts what each part may read. Asked for when it is drawn:
     * there are no translations yet while the widget types load.
     */
    readonly texts: () => readonly string[] | readonly (readonly string[])[];
    /** Its size at Maßstab 1 in px: some fonts are drawn wider when small. */
    readonly font: number;
    /** What it inherits beside the theme's font (weight, digits), as the element around the drawn text has it. */
    readonly sx?: SystemStyleObject<Theme>;
    /**
     * Instead of the width: how far the texts reach out of a place as wide as the widest, each centred in it; `up`:
     * how far the second text has to rise for its middle to stand at that of the first.
     */
    readonly reach?: 'left' | 'right' | 'up';
    /** Its width in em while nothing is measured, and for the start size. */
    readonly fixed: number;
}

/** The texts of a type by the names its plan gives them; the names never change. */
export type MeasuredTexts<Name extends string> = Readonly<Record<Name, MeasuredText>>;

/**
 * Test seam: the widths of the texts instead of the measured ones; what is left out stays fixed.
 * Production never sets it.
 */
export const InjectedTextWidthsContext = createContext<Readonly<Record<string, number>> | undefined>(undefined);

/**
 * The fixed widths of texts.
 *
 * @param texts - The texts.
 * @returns Their widths in em.
 */
export const fixedTextWidths = <Name extends string>(texts: MeasuredTexts<Name>): TextWidths<Name> =>
    Object.fromEntries(Object.entries<MeasuredText>(texts).map(([name, { fixed }]) => [name, fixed])) as Record<
        Name,
        number
    >;

/**
 * How far letters reach out of a place or have to rise, in px: only a canvas knows where the ink ends.
 *
 * @param probe - The measured texts, each an element of its own.
 * @param place - The width of the place.
 * @param side - The side they reach out on; `up`: how far the second rises to the middle of the first.
 * @returns The px, 0 when they stay inside; `undefined` where there is no canvas.
 */
function reachOut(probe: HTMLElement, place: number, side: string): number | undefined {
    const pen = document.createElement('canvas').getContext('2d');
    if (!pen) {
        return undefined;
    }
    const { fontStyle, fontWeight, fontSize, fontFamily } = getComputedStyle(probe);
    pen.font = `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;
    if (side === 'up') {
        const [middle, own] = Array.from(probe.children, ({ textContent }) => {
            const { actualBoundingBoxAscent, actualBoundingBoxDescent } = pen.measureText(textContent);
            return (actualBoundingBoxAscent - actualBoundingBoxDescent) / 2;
        });
        return middle - own;
    }
    return Math.max(
        0,
        ...Array.from(probe.children, ({ textContent }) => {
            const { width, actualBoundingBoxLeft, actualBoundingBoxRight } = pen.measureText(textContent);
            return side === 'left'
                ? actualBoundingBoxLeft - (place - width) / 2
                : actualBoundingBoxRight - (place + width) / 2;
        }),
    );
}

/** The widths the browser reports, in em. */
const readWidths = (entries: readonly ResizeObserverEntry[]): Record<string, number> =>
    Object.fromEntries(
        entries
            // A hidden view reports 0.
            .filter(({ contentRect }) => contentRect.width > 0)
            .flatMap(({ target, contentRect: { width } }) => {
                const probe = target as HTMLElement;
                const { datetimeText = '', reach } = probe.dataset;
                const px = reach ? reachOut(probe, width, reach) : width;
                // Where there is nothing to measure with, the fixed width holds.
                return px === undefined ? [] : [[datetimeText, px / parseFloat(probe.style.fontSize)]];
            }),
    );

/**
 * Measures the texts of a widget.
 *
 * @param texts - The texts; the same object while they are.
 * @returns Their widths in em, the same object while texts and measurements are, and what measures them:
 *   drawn once, inside the widget.
 */
export function useTextWidths<Name extends string>(
    texts: MeasuredTexts<Name>,
): { textWidths: TextWidths<Name>; probes: ReactElement } {
    const injected = useContext(InjectedTextWidthsContext);
    const theme = useTheme();
    const container = useRef<HTMLDivElement>(null);
    const [measured, setMeasured] = useState<Readonly<Record<string, number>>>({});

    // Anew with each theme: what changes the letters alone (italics) leaves the size of the probes.
    useLayoutEffect(() => {
        const probes = container.current?.querySelectorAll('[data-datetime-text]') ?? [];
        const observer = new ResizeObserver(entries => {
            const widths = readWidths(entries);
            // At once: the next frame would show the new font in the old sizes.
            flushSync(() =>
                setMeasured(known =>
                    Object.entries(widths).some(([name, width]) => known[name] !== width)
                        ? { ...known, ...widths }
                        : known,
                ),
            );
        });
        probes.forEach(probe => observer.observe(probe));
        return () => observer.disconnect();
    }, [theme]);
    const textWidths = useMemo(
        () => ({ ...fixedTextWidths(texts), ...(injected ?? measured) }),
        [texts, injected, measured],
    );

    return {
        textWidths,
        probes: (
            <Box
                ref={container}
                aria-hidden
                sx={{
                    position: 'absolute',
                    width: 0,
                    height: 0,
                    overflow: 'hidden',
                    visibility: 'hidden',
                    // As the size-stage module sets it for the contents.
                    fontFamily: t => t.typography.fontFamily,
                }}
            >
                {Object.entries<MeasuredText>(texts).map(([name, { texts: readings, font, sx, reach }]) => (
                    <Box
                        key={name}
                        sx={sx}
                    >
                        <Typography
                            data-datetime-text={name}
                            data-reach={reach}
                            variant="inherit"
                            component="div"
                            sx={{ width: 'max-content', whiteSpace: 'pre' }}
                            style={{ fontSize: font }}
                        >
                            {readings().map((reading, index) =>
                                typeof reading === 'string' ? (
                                    <div key={reading}>{reading}</div>
                                ) : (
                                    <div
                                        key={index}
                                        style={{ display: 'inline-block' }}
                                    >
                                        {reading.map(part => (
                                            <div key={part}>{part}</div>
                                        ))}
                                    </div>
                                ),
                            )}
                        </Typography>
                    </Box>
                ))}
            </Box>
        ),
    };
}
