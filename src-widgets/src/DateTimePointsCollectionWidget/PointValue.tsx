/**
 * The value of a Zeitpunkte row: the Abstand to its Bezugspunkt, or „–“.
 *
 * @module DateTimePointsCollectionWidget/PointValue
 * @remarks
 * Only a value with a moment hears the beat of the family, by the minute (ADR-0129); a row without one, and a row
 * not drawn, hears none. Every digit stands in a Ziffernplatz ({@link module:lib/datetime/Digits}).
 */
import type { ReactElement } from 'react';

import Digits from '../lib/datetime/Digits';
import DrawnPart from '../lib/datetime/DrawnPart';
import type { Reported } from '../lib/datetime/missing';
import { useNow } from '../lib/datetime/now';
import { TIME_TEXT, type TimeText } from '../lib/datetime/timeAndDate';
import { translate } from '../lib/translate';
import type { TextWidths } from '../lib/widgetFamily/stageChoice';
import { distanceText, type Behind } from './pointDistance';
import type { PointReading } from './pointReading';
import { POINT_FONTS } from './pointsPlan';

/** What a row shows where it has no value. */
const DASH = '–';

/**
 * The text of a reading that needs no „now“.
 *
 * @param reading - What the entry has to show, other than a moment.
 * @returns The text; `undefined` while its state loads.
 */
const restingText = (reading: Reported<Exclude<PointReading, { kind: 'moment' }>>): string | undefined =>
    reading === undefined ? undefined : reading?.kind === 'fertig' ? translate('datetime_fertig') : DASH;

/** Props of {@link PointValue}. */
export interface PointValueProps {
    /** What the entry has to show; `undefined` while its state loads, `null` once it is missing. */
    readonly reading: Reported<PointReading>;
    /** The size of the value in px. */
    readonly font: number;
    readonly lang: string;
    readonly textWidths: TextWidths<Extract<TimeText, 'digit' | 'digitLeft' | 'digitRight'>>;
}

/** Props of {@link ShownValue}. */
type ShownValueProps = Omit<PointValueProps, 'reading' | 'lang'> & { readonly text: Reported<string> };

/**
 * A value as it is drawn: its room empty while there is nothing to show yet.
 *
 * @param props - See {@link ShownValueProps}.
 * @param props.text - The text; `undefined` keeps the room empty.
 * @param props.font - The size in px.
 * @param props.textWidths - The measured widths of a Ziffernplatz.
 * @returns The value.
 */
function ShownValue({ text, font, textWidths }: ShownValueProps): ReactElement {
    return (
        <DrawnPart
            value={text}
            spoken={shown => shown}
            data-datetime-value=""
            sx={{ ...TIME_TEXT, whiteSpace: 'nowrap', lineHeight: POINT_FONTS.valueLine }}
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

/**
 * The Abstand of a moment, by the minute; empty while the widget has no time yet, „–“ once it has none.
 *
 * @param props - See {@link PointValueProps}.
 * @param props.at - The moment in ms.
 * @param props.behind - How it is worded behind now.
 * @param props.lang - The language.
 * @returns The value.
 */
function MomentValue({
    at,
    behind,
    lang,
    ...shown
}: Omit<PointValueProps, 'reading'> & { readonly at: number; readonly behind?: Behind }): ReactElement {
    const now = useNow('minute');
    return (
        <ShownValue
            {...shown}
            text={now === undefined ? undefined : now === null ? DASH : distanceText(at, now, lang, behind)}
        />
    );
}

/**
 * The value of a row.
 *
 * @param props - See {@link PointValueProps}.
 * @param props.reading - What the entry has to show.
 * @returns The value.
 */
export default function PointValue({ reading, ...shown }: PointValueProps): ReactElement {
    if (reading?.kind === 'moment') {
        return (
            <MomentValue
                {...shown}
                at={reading.at}
                behind={reading.behind}
            />
        );
    }
    return (
        <ShownValue
            {...shown}
            text={restingText(reading)}
        />
    );
}
