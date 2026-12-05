/**
 * The Himmelsstreifen: a day as a strip of sky, by the share of the day, with the Jetzt-Marke.
 *
 * @module lib/datetime/SkyStrip
 * @remarks
 * The Himmelsband of the Tagesblick and the Tagesleiste of the Weltzeit draw it, each in its own measures. Without
 * a place each type shows its own picture: only room, or a neutral track with the Jetzt-Marke. Its colours are the
 * Himmelstöne (ADR-0124 Nachtrag 2026-12-04) over the Widget-Fläche, the track the Erhöhte Fläche with its Haarlinie.
 */
import { Box } from '@mui/material';
import { useMemo, type ReactElement } from 'react';

import { useNeutralColors } from '../widgetFamily/neutralSurface';
import { NOW_MARK, skyColorAt } from './sky';
import type { GeoPoint } from './sun';

/** How many stretches of the day the colours change evenly over: one for each quarter of an hour. */
const STRETCHES = 96;

/** The measures of a Himmelsstreifen at Maßstab 1, in px. */
export interface SkyStripMeasures {
    /** How far the Jetzt-Marke reaches beyond the sky, above and below. */
    readonly reach: number;
    /** The width of the mark's light core. */
    readonly core: number;
    /** The width of its dark edge. */
    readonly edge: number;
}

/** What a Himmelsstreifen shows. */
export interface SkyStripProps {
    /** The day, from its start to its end in ms; with the place its sun is seen from. None without a time. */
    readonly day: { readonly from: number; readonly to: number; readonly place?: GeoPoint } | undefined;
    /** How much of the day has passed, 0 to 1. */
    readonly passed: number;
    /** What it shows for a day without a place: only its room, or a neutral track with the Jetzt-Marke. */
    readonly withoutPlace: 'room' | 'track';
    /** Its height in px, the mark's reach included. */
    readonly height: number;
    /** The Maßstab. */
    readonly scale: number;
    readonly measures: SkyStripMeasures;
}

/**
 * The day in the colours of its sky, with the Jetzt-Marke; it carries no text and is as wide as its room.
 *
 * @param props - See {@link SkyStripProps}.
 * @param props.day - The day, with or without its place.
 * @param props.passed - How much of it has passed.
 * @param props.withoutPlace - What it shows without a place.
 * @param props.height - Its height in px.
 * @param props.scale - The Maßstab.
 * @param props.measures - Its measures at Maßstab 1.
 * @returns The strip; its room alone without a time, or without a place where the type wants room.
 */
export default function SkyStrip({ day, passed, withoutPlace, height, scale, measures }: SkyStripProps): ReactElement {
    const { hairline, raised } = useNeutralColors();
    const from = day?.from;
    const to = day?.to;
    const point = day?.place;
    const sky = useMemo(() => {
        if (from === undefined || to === undefined || !point) {
            return undefined;
        }
        const colors = Array.from({ length: STRETCHES + 1 }, (_, i) =>
            skyColorAt(from + (i / STRETCHES) * (to - from), point),
        );
        return `linear-gradient(to right, ${colors.join(', ')})`;
    }, [from, to, point]);
    const isTrack = !sky && day !== undefined && withoutPlace === 'track';
    const place = `${passed * 100}%`;
    const { reach, core, edge } = measures;
    const body = {
        position: 'absolute',
        inset: `${reach * scale}px 0`,
        border: `1px solid ${hairline}`,
        borderRadius: `${height}px`,
        backgroundClip: 'padding-box',
    } as const;

    return (
        <Box sx={{ position: 'relative', height, flex: 'none' }}>
            {(sky || isTrack) && (
                <>
                    {sky ? (
                        <Box
                            data-datetime-sky=""
                            style={{ backgroundImage: sky }}
                            sx={body}
                        />
                    ) : (
                        <Box
                            data-datetime-track=""
                            sx={{ ...body, backgroundColor: raised.first.surface }}
                        />
                    )}
                    <Box
                        data-datetime-now=""
                        // At midnight it stands inside the strip's end.
                        style={{ left: place, transform: `translateX(-${place})` }}
                        sx={{
                            position: 'absolute',
                            height: '100%',
                            width: (core + 2 * edge) * scale,
                            boxSizing: 'border-box',
                            border: `${edge * scale}px solid ${NOW_MARK.edge}`,
                            borderRadius: `${edge * 2 * scale}px`,
                            backgroundColor: NOW_MARK.core,
                        }}
                    />
                </>
            )}
        </Box>
    );
}
