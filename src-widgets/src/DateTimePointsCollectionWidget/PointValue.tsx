/**
 * The value of a Zeitpunkte row: the Abstand to its Bezugspunkt, the quiet word in the Neutralstufe while its source
 * reports nothing, „fertig“ for a Restdauer run out without a moment, or „–“.
 *
 * @module DateTimePointsCollectionWidget/PointValue
 * @remarks
 * Only a value with a moment hears the beat of the family, by the minute (ADR-0129); a row without one, and a row
 * not drawn, hears none. Every digit stands in a Ziffernplatz ({@link module:lib/datetime/Digits}).
 */
import { useTheme } from '@mui/material';
import type { ReactElement } from 'react';

import Digits from '../lib/datetime/Digits';
import DrawnPart from '../lib/datetime/DrawnPart';
import type { Reported } from '../lib/datetime/missing';
import { useNow } from '../lib/datetime/now';
import { TIME_TEXT, type TimeText } from '../lib/datetime/timeAndDate';
import { translate } from '../lib/translate';
import { neutralColors } from '../lib/widgetFamily/neutralColors';
import type { TextWidths } from '../lib/widgetFamily/stageChoice';
import { dayDistanceText, distanceText } from './pointDistance';
import type { PointReading } from './pointReading';
import { hasReference, referenceOf, type Reference } from './pointReference';
import { POINT_FONTS } from './pointsPlan';

/** What a row shows where it has no value. */
const DASH = '–';

/**
 * The text of a reading that needs no „now“.
 *
 * @param reading - What the entry has to show, without a Bezugspunkt and not empty.
 * @returns The text; `undefined` while its state loads.
 */
const restingText = (reading: Reported<PointReading>): string | undefined =>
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
type ShownValueProps = Omit<PointValueProps, 'reading' | 'lang'> & {
    readonly text: Reported<string>;
    /** Its colour; the Werttext by default. */
    readonly color?: string;
};

/**
 * A value as it is drawn: its room empty while there is nothing to show yet.
 *
 * @param props - See {@link ShownValueProps}.
 * @param props.text - The text; `undefined` keeps the room empty.
 * @param props.font - The size in px.
 * @param props.textWidths - The measured widths of a Ziffernplatz.
 * @param props.color - Its colour.
 * @returns The value.
 */
function ShownValue({ text, font, textWidths, color }: ShownValueProps): ReactElement {
    return (
        <DrawnPart
            value={text}
            spoken={shown => shown}
            data-datetime-value=""
            sx={{ ...TIME_TEXT, whiteSpace: 'nowrap', lineHeight: POINT_FONTS.valueLine, color }}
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
 * The Abstand to a Bezugspunkt, by the minute; empty while the widget has no time yet, „–“ once it has none.
 *
 * @param props - See {@link PointValueProps}.
 * @param props.reference - The Bezugspunkt.
 * @param props.lang - The language.
 * @returns The value.
 */
function DistanceValue({
    reference,
    lang,
    ...shown
}: Omit<PointValueProps, 'reading'> & { readonly reference: Reference }): ReactElement {
    const now = useNow('minute');
    let text: Reported<string>;
    if (!now) {
        text = now === undefined ? undefined : DASH;
    } else {
        const counted = referenceOf(reference, now);
        text =
            'day' in counted
                ? dayDistanceText(counted.day, now, lang)
                : distanceText(counted.at, now, lang, reference.kind === 'moment' ? reference.behind : undefined);
    }
    return (
        <ShownValue
            {...shown}
            text={text}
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
    const { label } = neutralColors(useTheme());
    if (reading?.kind === 'leer') {
        return (
            <ShownValue
                {...shown}
                text={translate('datetime_leer')}
                color={label}
            />
        );
    }
    if (reading && hasReference(reading)) {
        return (
            <DistanceValue
                {...shown}
                reference={reading}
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
