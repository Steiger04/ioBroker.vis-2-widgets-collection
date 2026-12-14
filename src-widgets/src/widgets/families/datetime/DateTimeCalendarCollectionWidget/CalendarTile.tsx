/**
 * The tile of the Kalender (ADR-0122 Nachtrag „the types one operates“ no. 5): the day as text — its day of the month
 * the Hauptanzeige, the month above it, the weekday below —, and its Feiertag and count of Termine where they fit.
 *
 * @module widgets/families/datetime/DateTimeCalendarCollectionWidget/CalendarTile
 * @remarks
 * The day is that of the Wahl, else today. Its lines are planned by the box and the settings, never by the day: the
 * Feiertag's line where a source of Feiertage is set, then the count's where a Terminquelle is; the count gives way
 * first. A Stellmeldung takes the place of the count, else of the weekday (ADR-0143 no. 4); where only the
 * Hauptanzeige stands, the name of the tap surface carries it. There is no week strip.
 */
import { Box } from '@mui/material';
import { useContext, type ReactElement } from 'react';

import { CollectionContext } from '@/components/CollectionProvider';
import { dateOf } from '@/widgets/families/datetime/shared/calendarDay';
import { formatterOf } from '@/widgets/families/datetime/shared/formatters';
import { useStellmeldungColour, type Stellmeldung } from '@/widgets/families/datetime/shared/stellmeldung';
import { TILE_ROW_GAP } from '@/widgets/families/shared/SizeStages';
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';

/** The lines of the tile at their design, in px: a line of text and the Hauptanzeige. */
const TILE_DESIGN = { line: 16, text: 12, main: 32, number: 28 } as const;

/** The gap between the tile's lines in px (the standard theme's spacing unit). */
const GAP = TILE_ROW_GAP * 8;

/** What the tile shows besides the day. */
export interface TileLines {
    /** Month and weekday around the Hauptanzeige. */
    readonly frame: boolean;
    /** The line of the Feiertag. */
    readonly holiday: boolean;
    /** The line of the count of Termine. */
    readonly count: boolean;
}

/**
 * The lines a tile has room for: month and weekday, then the Feiertag's line, then the count's.
 *
 * @param box - The tile's box.
 * @param sources - Whether Feiertage and a Terminquelle are set.
 * @param sources.holidays - Whether a source of Feiertage is set.
 * @param sources.list - Whether a Terminquelle is chosen.
 * @returns The lines.
 */
export function tileLinesOf(box: MeasuredBox, { holidays, list }: { holidays: boolean; list: boolean }): TileLines {
    let used = TILE_DESIGN.main + 2 * (TILE_DESIGN.line + GAP);
    const frame = used <= box.height;
    const takes = (wanted: boolean): boolean => {
        if (!frame || !wanted || used + TILE_DESIGN.line + GAP > box.height) {
            return false;
        }
        used += TILE_DESIGN.line + GAP;
        return true;
    };
    const holiday = takes(holidays);
    return { frame, holiday, count: takes(list) };
}

/** Props of {@link CalendarTile}. */
interface CalendarTileProps {
    readonly box: MeasuredBox;
    /** The day it shows; none while there is neither a Wahl nor a today. */
    readonly day: number | undefined;
    /** The lines it has room for. */
    readonly lines: TileLines;
    /** The name of the day's Feiertag. */
    readonly holiday?: string;
    /** The count of the day's Termine, as words; none for none or unknown. */
    readonly count?: string;
    /** The Stellmeldung of the bound date. */
    readonly meldung?: Stellmeldung;
}

/**
 * The tile.
 *
 * @param props - See {@link CalendarTileProps}.
 * @param props.box - The tile's box.
 * @param props.day - The day it shows.
 * @param props.lines - The lines it has room for.
 * @param props.holiday - The name of the day's Feiertag.
 * @param props.count - The count of the day's Termine.
 * @param props.meldung - The Stellmeldung of the bound date.
 * @returns Month, day and weekday, stacked, with what fits; a dash without a day.
 */
export default function CalendarTile({ box, day, lines, holiday, count, meldung }: CalendarTileProps): ReactElement {
    const { lang } = useContext(CollectionContext);
    const colour = useStellmeldungColour(meldung);
    const part = (options: Intl.DateTimeFormatOptions): string =>
        day === undefined ? '' : formatterOf(lang, { ...options, timeZone: 'UTC' }).format(dateOf(day));
    const others = [lines.frame, lines.frame, lines.holiday, lines.count].filter(Boolean).length;
    const number = Math.max(
        TILE_DESIGN.text,
        Math.min(box.height - others * (TILE_DESIGN.line + GAP), box.width / 1.4) *
            (TILE_DESIGN.number / TILE_DESIGN.main),
    );
    const meldungOnCount = meldung !== undefined && lines.count;
    const text = (content: string | undefined, key: string, tone?: string): ReactElement => (
        <Box
            key={key}
            data-calendar-tile-line={key}
            sx={{
                fontSize: TILE_DESIGN.text,
                lineHeight: `${TILE_DESIGN.line}px`,
                minHeight: TILE_DESIGN.line,
                maxWidth: '100%',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                color: tone,
            }}
        >
            {content}
        </Box>
    );

    return (
        <Box
            data-calendar-tile=""
            sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: `${GAP}px`,
                minWidth: 0,
            }}
        >
            {lines.frame && text(part({ month: 'short' }), 'month')}
            <Box
                data-calendar-tile-line="day"
                sx={{ fontSize: number, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}
            >
                {day === undefined ? '–' : part({ day: 'numeric' })}
            </Box>
            {lines.frame &&
                (meldung && !meldungOnCount
                    ? text(meldung.text, 'meldung', colour)
                    : text(part({ weekday: 'short' }), 'weekday'))}
            {lines.holiday && text(holiday, 'holiday')}
            {lines.count && (meldungOnCount ? text(meldung.text, 'meldung', colour) : text(count, 'count'))}
        </Box>
    );
}
