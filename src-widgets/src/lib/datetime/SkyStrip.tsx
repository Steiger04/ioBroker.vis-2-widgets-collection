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
import { memo, type ReactElement } from 'react';

import { useNeutralColors } from '../widgetFamily/neutralSurface';
import { NOW_MARK } from './sky';
import StripSky, { stripBody } from './StripSky';
import type { GeoPoint } from './sun';

/** The sky, drawn again only with a new day, place, theme or size: not with each step of the Jetzt-Marke. */
const Sky = memo(StripSky);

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
    const share = `${passed * 100}%`;
    const { reach, core, edge } = measures;
    const body = { hairline, height, inset: reach * scale };
    const isTrack = !day?.place && day !== undefined && withoutPlace === 'track';

    return (
        <Box sx={{ position: 'relative', height, flex: 'none' }}>
            {(day?.place || isTrack) && (
                <>
                    {day?.place ? (
                        <Sky
                            from={day.from}
                            to={day.to}
                            place={day.place}
                            {...body}
                        />
                    ) : (
                        <Box
                            data-datetime-track=""
                            sx={{ ...stripBody(body), backgroundColor: raised.first.surface }}
                        />
                    )}
                    <Box
                        data-datetime-now=""
                        // At midnight it stands inside the strip's end.
                        style={{ left: share, transform: `translateX(-${share})` }}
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
