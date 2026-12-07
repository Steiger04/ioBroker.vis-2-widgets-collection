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
import { useTheme } from '@mui/material';
import type { ReactElement } from 'react';

import Digits from '../lib/datetime/Digits';
import DrawnPart from '../lib/datetime/DrawnPart';
import type { Reported } from '../lib/datetime/missing';
import { useNowReading } from '../lib/datetime/now';
import { TIME_TEXT, type TimeText } from '../lib/datetime/timeAndDate';
import { neutralColors } from '../lib/widgetFamily/neutralColors';
import type { TextWidths } from '../lib/widgetFamily/stageChoice';
import { DASH, shownAt, type PointSettings, type Shown } from './pointCourse';
import type { PointReading } from './pointReading';
import { hasReference } from './pointReference';
import { POINT_FONTS } from './pointsPlan';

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
}

/** Props of {@link ShownValue}. */
type ShownValueProps = Pick<PointValueProps, 'font' | 'textWidths'> & { readonly shown: Shown };

/**
 * A value as it is drawn: its room empty while there is nothing to show yet.
 *
 * @param props - See {@link ShownValueProps}.
 * @param props.shown - The text and its colour.
 * @param props.shown.text - The text; `undefined` keeps the room empty.
 * @param props.shown.quiet - Whether it stands in the Neutralstufe.
 * @param props.font - The size in px.
 * @param props.textWidths - The measured widths of a Ziffernplatz.
 * @returns The value.
 */
function ShownValue({ shown: { text, quiet }, font, textWidths }: ShownValueProps): ReactElement {
    const { label } = neutralColors(useTheme());
    return (
        <DrawnPart
            value={text}
            spoken={said => said}
            data-datetime-value=""
            data-datetime-quiet={quiet ? '' : undefined}
            sx={{
                ...TIME_TEXT,
                whiteSpace: 'nowrap',
                lineHeight: POINT_FONTS.valueLine,
                color: quiet ? label : undefined,
            }}
        >
            <Digits
                text={text ?? DASH}
                font={font}
                line={POINT_FONTS.valueLine}
                textWidths={textWidths}
            />
        </DrawnPart>
    );
}

/** Whether two readings show the same. */
const sameShown = (a: Shown, b: Shown): boolean => a.text === b.text && a.quiet === b.quiet;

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
    const shown = useNowReading(now => shownAt(reading, settings, now, lang), sameShown);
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
