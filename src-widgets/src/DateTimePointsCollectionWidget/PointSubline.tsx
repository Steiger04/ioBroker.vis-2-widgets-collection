/**
 * The Unterzeile of a Zeitpunkte row: its Bezugspunkt as an absolute moment in the Neutralstufe
 * ({@link module:DateTimePointsCollectionWidget/pointSublineText}).
 *
 * @module DateTimePointsCollectionWidget/PointSubline
 * @remarks
 * It reads „now“ by the minute — whether the moment is today — and draws again only when its text changes. Its room
 * stays, empty, while the entry has no Bezugspunkt or the widget no time; it shows „–“ once the widget's zone is
 * unknown, for the day and the clock of a moment are the zone's (ADR-0129, Nachtrag „the Zeitpunkte, too“). The plan
 * counts the longest date, so it stands whole; the ellipsis only guards a font the widths were not measured in.
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import DrawnPart from '../lib/datetime/DrawnPart';
import { MINUTE } from '../lib/datetime/durations';
import type { Reported } from '../lib/datetime/missing';
import { useMomentReading } from '../lib/datetime/now';
import { TIME_TEXT } from '../lib/datetime/timeAndDate';
import { useNeutralColors } from '../lib/widgetFamily/neutralSurface';
import type { PointReading } from './pointReading';
import { hasReference } from './pointReference';
import { POINT_FONTS } from './pointsPlan';
import { sublineText } from './pointSublineText';
import { DASH } from './pointCourse';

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
    const text = useMomentReading(now => {
        if (!now || !reading || !hasReference(reading)) {
            return undefined;
        }
        const { at, zone } = now;
        if (typeof zone !== 'string') {
            return zone === null ? DASH : undefined;
        }
        return sublineText(reading, { at: Math.floor(at / MINUTE) * MINUTE, zone }, lang, hours);
    });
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
