/**
 * The value of a Zeitpunkte row: the Abstand to its Bezugspunkt in its resolution, the word once it is over, the quiet
 * word while its source reports nothing, „fertig“ for a Restdauer run out without a moment, or „–“ — in the colour of
 * its state ({@link module:DateTimePointsCollectionWidget/pointCourse}).
 *
 * @module DateTimePointsCollectionWidget/PointValue
 * @remarks
 * Only a value with a Bezugspunkt hears the beat of the family (ADR-0129), and it draws again only when its text
 * changes: by the second while it shows seconds, else by the minute; once only its word stands, never. A row without
 * one, and a row not drawn, hears none. Every digit stands in a Ziffernplatz ({@link module:lib/datetime/Digits}).
 */
import { Box, useTheme } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

import Digits from '../lib/datetime/Digits';
import DrawnPart from '../lib/datetime/DrawnPart';
import type { Reported } from '../lib/datetime/missing';
import { useMomentReading } from '../lib/datetime/now';
import { TIME_TEXT, type TimeText } from '../lib/datetime/timeAndDate';
import { neutralColors } from '../lib/widgetFamily/neutralColors';
import { useRaisedLevel } from '../lib/widgetFamily/neutralSurface';
import { tintedSurface } from '../lib/widgetFamily/tintedSurface';
import WarningTriangle from '../lib/widgetFamily/WarningTriangle';
import type { TextWidths } from '../lib/widgetFamily/stageChoice';
import { DASH, shownAt, type PointSettings, type Shown } from './pointCourse';
import type { PointReading } from './pointReading';
import { hasReference } from './pointReference';
import { capsuleSizes, POINT_FONTS } from './pointsPlan';
import { translate } from '../lib/translate';

/** Props of {@link PointValue}. */
export interface PointValueProps {
    /** What the entry has to show; `undefined` while its state loads, `null` once it is missing. */
    readonly reading: Reported<PointReading>;
    /** The settings of its entry. */
    readonly settings: PointSettings;
    /** The size of the value in px. */
    readonly font: number;
    readonly lang: string;
    readonly textWidths: TextWidths<Extract<TimeText, 'digit' | 'digitLeft' | 'digitRight'>>;
    /** Whether the value holds the room of the Warnkapsel: its entry has a Warnschwelle. */
    readonly capsule?: boolean;
}

/** Props of {@link ShownValue}. */
type ShownValueProps = Pick<PointValueProps, 'font' | 'textWidths' | 'capsule'> & { readonly shown: Shown };

/**
 * The Warnkapsel around a value: tinted in the Meldungsfarbe (`palette.error`) with the triangle, its text 4.5:1 on
 * the tint, never filled (ADR-0124 Nachtrag 2026-12-05). Its room stays while it does not warn, so the value never
 * moves.
 *
 * @param props - Component props.
 * @param props.warn - Whether it warns.
 * @param props.font - The size of the value in px.
 * @param props.children - The value.
 * @returns The capsule.
 */
function Capsule({
    warn,
    font,
    children,
}: {
    readonly warn: boolean;
    readonly font: number;
    readonly children: ReactNode;
}): ReactElement {
    const theme = useTheme();
    const { surface, text } = tintedSurface(theme, theme.palette.error?.main, useRaisedLevel());
    const { padX, padY, sign, gap } = capsuleSizes(font);
    return (
        <Box
            component="span"
            data-datetime-warning={warn ? '' : undefined}
            sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: `${gap}px`,
                px: `${padX}px`,
                py: `${padY}px`,
                borderRadius: 999,
                bgcolor: warn ? surface : 'transparent',
                color: warn ? text : undefined,
            }}
        >
            <Box
                component="span"
                sx={{ display: 'inline-flex', visibility: warn ? undefined : 'hidden' }}
            >
                <WarningTriangle
                    width={sign}
                    height={sign}
                    color="currentColor"
                    data-datetime-warning-sign=""
                />
            </Box>
            {children}
        </Box>
    );
}

/**
 * A value as it is drawn: its room empty while there is nothing to show yet.
 *
 * @param props - See {@link ShownValueProps}.
 * @param props.shown - The text and its colour.
 * @param props.shown.text - The text; `undefined` keeps the room empty.
 * @param props.shown.said - The text written out, as a screen reader reads it; after it „Warnschwelle erreicht“ while
 *   it warns.
 * @param props.shown.quiet - Whether it stands in the Neutralstufe.
 * @param props.shown.warn - Whether it warns.
 * @param props.font - The size in px.
 * @param props.textWidths - The measured widths of a Ziffernplatz.
 * @param props.capsule - Whether it holds the room of the Warnkapsel.
 * @returns The value.
 */
function ShownValue({ shown: { text, said, quiet, warn }, font, textWidths, capsule }: ShownValueProps): ReactElement {
    const { label } = neutralColors(useTheme());
    const digits = (
        <Digits
            text={text ?? DASH}
            font={font}
            line={POINT_FONTS.valueLine}
            textWidths={textWidths}
        />
    );
    return (
        <DrawnPart
            value={text}
            spoken={shown =>
                [said ?? shown, warn && translate('datetime_vorlesen_warnschwelle_erreicht')].filter(Boolean).join(', ')
            }
            data-datetime-value=""
            data-datetime-quiet={quiet ? '' : undefined}
            sx={{
                ...TIME_TEXT,
                whiteSpace: 'nowrap',
                lineHeight: POINT_FONTS.valueLine,
                color: quiet ? label : undefined,
            }}
        >
            {capsule ? (
                <Capsule
                    warn={!!warn}
                    font={font}
                >
                    {digits}
                </Capsule>
            ) : (
                digits
            )}
        </DrawnPart>
    );
}

/** Whether two readings show the same. */
const sameShown = (a: Shown, b: Shown): boolean =>
    a.text === b.text && a.said === b.said && a.quiet === b.quiet && a.warn === b.warn;

/**
 * The value of a row with a Bezugspunkt: read anew on every beat, drawn again only when it changes.
 *
 * @param props - See {@link PointValueProps}.
 * @param props.reading - What the entry has to show.
 * @param props.settings - Its settings.
 * @param props.lang - The language.
 * @returns The value.
 */
function CountedValue({ reading, settings, lang, ...drawn }: PointValueProps): ReactElement {
    // An Abstand between two moments needs no zone: it shows where the zone is missing (ADR-0129).
    const shown = useMomentReading(now => shownAt(reading, settings, now, lang), sameShown);
    return (
        <ShownValue
            {...drawn}
            shown={shown}
        />
    );
}

/**
 * The value of a row.
 *
 * @param props - See {@link PointValueProps}.
 * @returns The value.
 */
export default function PointValue(props: PointValueProps): ReactElement {
    const { reading, settings, lang, ...drawn } = props;
    if (reading && hasReference(reading)) {
        return <CountedValue {...props} />;
    }
    return (
        <ShownValue
            {...drawn}
            shown={shownAt(reading, settings, undefined, lang)}
        />
    );
}
