/**
 * The Unterzeile of a Zeitpunkte row: its Bezugspunkt as an absolute moment in the Neutralstufe
 * ({@link module:widgets/families/datetime/DateTimePointsCollectionWidget/pointSublineText}).
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/PointSubline
 * @remarks
 * A running Termin of a list names its end instead („bis 15:30“), one without an end its beginning.
 *
 * It reads „now“ by the minute — whether the moment is today — and draws again only when its text changes. Its room
 * stays, empty, while the entry has no Bezugspunkt or the widget no time; it shows „–“ once the widget's zone is
 * unknown, for the day and the clock of a moment are the zone's (ADR-0129, Nachtrag „the Zeitpunkte, too“). The plan
 * counts the longest date, so it stands whole; the ellipsis only guards a font the widths were not measured in.
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import DrawnPart from '@/widgets/families/datetime/shared/DrawnPart';
import { MINUTE } from '@/widgets/families/datetime/shared/durations';
import type { Reported } from '@/widgets/families/datetime/shared/missing';
import { useMomentReading } from '@/widgets/families/datetime/shared/now';
import { TIME_TEXT } from '@/widgets/families/datetime/shared/timeAndDate';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import { currentPoint } from './pointAppointment';
import type { PointReading } from './pointReading';
import { hasReference } from './pointReference';
import { POINT_FONTS } from './pointsPlan';
import { spokenSublineText, spokenUntilText, sublineText, untilText } from './pointSublineText';
import { DASH } from './pointCourse';
import { translate } from '@/core/util/translate';

/** The Unterzeile as it stands and as a screen reader reads it. */
interface Subline {
    readonly text: string;
    readonly said: string;
}

/** Whether two Unterzeilen are the same. */
const sameSubline = (a: Subline | undefined, b: Subline | undefined): boolean =>
    a?.text === b?.text && a?.said === b?.said;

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
    const subline = useMomentReading((now): Subline | undefined => {
        const { reading: shown } = currentPoint(reading, now);
        // Without the zone a list does not tell its next Termin: its Unterzeile is as unknown as a date.
        if (!now || !(reading?.kind === 'termine' || (shown && hasReference(shown)))) {
            return undefined;
        }
        const { at, zone } = now;
        if (typeof zone !== 'string') {
            return zone === null ? { text: DASH, said: translate('datetime_vorlesen_unbekannt') } : undefined;
        }
        const minute = { at: Math.floor(at / MINUTE) * MINUTE, zone };
        if (shown?.kind === 'laeuft' && shown.until) {
            return {
                text: untilText(shown.until, minute, lang, hours),
                said: spokenUntilText(shown.until, minute, lang, hours),
            };
        }
        const named = shown?.kind === 'laeuft' ? ({ kind: 'moment', at: shown.since } as const) : shown;
        return named && hasReference(named)
            ? {
                  text: sublineText(named, minute, lang, hours),
                  said: spokenSublineText(named, minute, lang, hours),
              }
            : undefined;
    }, sameSubline);
    const text = subline?.text;
    return (
        <Box
            data-datetime-subline=""
            sx={{ position: 'relative', minWidth: 0, maxWidth: '100%', color: label }}
        >
            <DrawnPart
                value={text}
                spoken={() => subline?.said}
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
