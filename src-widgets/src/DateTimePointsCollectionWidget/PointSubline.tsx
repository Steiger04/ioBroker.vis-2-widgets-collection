/**
 * The Unterzeile of a Zeitpunkte row: its Bezugspunkt as an absolute moment in the Neutralstufe
 * ({@link module:DateTimePointsCollectionWidget/pointSublineText}).
 *
 * @module DateTimePointsCollectionWidget/PointSubline
 * @remarks
 * It reads „now“ by the minute — whether the moment is today — and draws again only when its text changes. Its room
 * stays, empty, while the entry has no Bezugspunkt or the widget no time. The plan counts the longest date, so it
 * stands whole; the ellipsis only guards a font the widths were not measured in.
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import DrawnPart from '../lib/datetime/DrawnPart';
import { MINUTE } from '../lib/datetime/durations';
import type { Reported } from '../lib/datetime/missing';
import { useNowReading } from '../lib/datetime/now';
import { TIME_TEXT } from '../lib/datetime/timeAndDate';
import { useNeutralColors } from '../lib/widgetFamily/neutralSurface';
import type { PointReading } from './pointReading';
import { hasReference } from './pointReference';
import { POINT_FONTS } from './pointsPlan';
import { sublineText } from './pointSublineText';

/** Props of {@link PointSubline}. */
export interface PointSublineProps {
    /** What the entry reads. */
    readonly reading: Reported<PointReading>;
    readonly lang: string;
    /** The stored `stundenformat`. */
    readonly hours: unknown;
    /** Its size in px. */
    readonly font: number;
}

/**
 * The Unterzeile of a row.
 *
 * @param props - See {@link PointSublineProps}.
 * @param props.reading - What the entry reads.
 * @param props.lang - The language.
 * @param props.hours - The stored `stundenformat`.
 * @param props.font - Its size in px.
 * @returns The Unterzeile.
 */
export default function PointSubline({ reading, lang, hours, font }: PointSublineProps): ReactElement {
    const { label } = useNeutralColors();
    const text = useNowReading(now =>
        now && reading && hasReference(reading)
            ? sublineText(reading, { at: Math.floor(now.at / MINUTE) * MINUTE, zone: now.zone }, lang, hours)
            : undefined,
    );
    return (
        <Box
            data-datetime-subline=""
            sx={{ position: 'relative', minWidth: 0, maxWidth: '100%', color: label }}
        >
            <DrawnPart
                value={text}
                spoken={said => said}
                sx={{
                    ...TIME_TEXT,
                    fontSize: font,
                    lineHeight: POINT_FONTS.sublineLine,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                }}
            >
                {text ?? ''}
            </DrawnPart>
        </Box>
    );
}
