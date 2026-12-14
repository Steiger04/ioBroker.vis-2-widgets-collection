/**
 * The value of a Zeitpunkte row: the Abstand to its Bezugspunkt in its resolution, the word once it is over, the quiet
 * word while its source reports nothing, „fertig“ for a Restdauer run out without a moment, „läuft“, or „–“ — in the colour of
 * its state ({@link module:widgets/families/datetime/DateTimePointsCollectionWidget/pointCourse}).
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/PointValue
 * @remarks
 * Only a value with a Bezugspunkt, or one that reads a list of Termine, hears the beat of the family (ADR-0129), and it draws again only when its text
 * changes: by the second while it shows seconds, else by the minute; once only its word stands, never. A row without
 * one, and a row not drawn, hears none. Every digit stands in a Ziffernplatz ({@link module:widgets/families/datetime/shared/Digits}).
 * Its digits and what a screen reader reads come from one reading of the beat.
 */
import { useTheme } from '@mui/material';
import { createContext, useContext, useMemo, type ReactElement, type ReactNode } from 'react';

import Digits from '@/widgets/families/datetime/shared/Digits';
import DrawnPart from '@/widgets/families/datetime/shared/DrawnPart';
import type { Reported } from '@/widgets/families/datetime/shared/missing';
import { useMomentReading } from '@/widgets/families/datetime/shared/now';
import { TIME_TEXT, type DigitsText } from '@/widgets/families/datetime/shared/timeAndDate';
import { neutralColors } from '@/widgets/families/shared/neutralColors';
import type { TextWidths } from '@/widgets/families/shared/stageChoice';
import { DASH, shownAt, type PointSettings, type Shown } from './pointCourse';
import type { PointReading } from './pointReading';
import { hasReference } from './pointReference';
import { POINT_FONTS } from './pointsPlan';
import WarnCapsule from './WarnCapsule';
import { translate } from '@/core/util/translate';

/** Props of {@link PointValue}. */
export interface PointValueProps {
    /** What the entry has to show; `undefined` while its state loads, `null` once it is missing. */
    readonly reading: Reported<PointReading>;
    /** The settings of its entry. */
    readonly settings: PointSettings;
    /** The size of the value in px. */
    readonly font: number;
    readonly lang: string;
    readonly textWidths: TextWidths<DigitsText>;
    /** Whether the value holds the room of the Warnkapsel: its entry has a Warnschwelle. */
    readonly capsule?: boolean;
    /** Whether the value may break onto a second line, between its words: on a small tile. */
    readonly wrapped?: boolean;
}

/**
 * The drawing of a value: its digits, in the Warnkapsel where its entry has a Warnschwelle.
 *
 * @param digits - The digits.
 * @param warn - Whether it warns.
 * @param font - The size of the value in px.
 * @param capsule - Whether it holds the room of the Warnkapsel.
 * @returns The drawing.
 */
const drawingOf = (digits: ReactNode, warn: boolean, font: number, capsule: boolean | undefined): ReactNode =>
    capsule ? (
        <WarnCapsule
            warn={warn}
            font={font}
        >
            {digits}
        </WarnCapsule>
    ) : (
        digits
    );

/** Props of {@link ValueDigits}. */
type ValueDigitsProps = Pick<PointValueProps, 'font' | 'textWidths' | 'wrapped'> & {
    /** The text; without one the room of a dash. */
    readonly text: Reported<string>;
};

/**
 * The digits of a value, each in its Ziffernplatz.
 *
 * @param props - See {@link ValueDigitsProps}.
 * @param props.text - The text.
 * @param props.font - The size in px.
 * @param props.textWidths - The measured widths of a Ziffernplatz.
 * @param props.wrapped - Whether it may break between its words.
 * @returns The digits.
 */
function ValueDigits({ text, font, textWidths, wrapped }: ValueDigitsProps): ReactElement {
    return (
        <Digits
            text={text ?? DASH}
            font={font}
            line={POINT_FONTS.valueLine}
            textWidths={textWidths}
            wrapped={wrapped}
        />
    );
}

/** Props of {@link ShownValue}. */
interface ShownValueProps {
    readonly shown: Shown;
    /** Whether it may break onto a second line. */
    readonly wrapped?: boolean;
    /** Its drawing: the digits, in the Warnkapsel where it has one. */
    readonly children: ReactNode;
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
 * @param props.wrapped - Whether it may break onto a second line.
 * @param props.children - Its drawing: the digits, in the Warnkapsel where it has one.
 * @returns The value.
 */
function ShownValue({ shown: { text, said, quiet, warn }, wrapped, children }: ShownValueProps): ReactElement {
    const { label } = neutralColors(useTheme());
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
                whiteSpace: wrapped ? 'normal' : 'nowrap',
                lineHeight: POINT_FONTS.valueLine,
                color: quiet ? label : undefined,
            }}
        >
            {children}
        </DrawnPart>
    );
}

/** Whether two readings show the same. */
const sameShown = (a: Shown, b: Shown): boolean =>
    a.text === b.text && a.said === b.said && a.quiet === b.quiet && a.warn === b.warn;

/** The text of a value with a Bezugspunkt, as its value read it on this beat: its digits draw from it. */
const CountedText = createContext<Shown['text']>(undefined);

/**
 * The digits of a row with a Bezugspunkt: drawn again only when the text their value read changes — inside the
 * Warnkapsel, which does not draw with them.
 *
 * @param props - See {@link ValueDigitsProps}.
 * @returns The digits.
 */
function CountedDigits(props: Omit<ValueDigitsProps, 'text'>): ReactElement {
    return (
        <ValueDigits
            {...props}
            text={useContext(CountedText)}
        />
    );
}

/**
 * The value of a row with a Bezugspunkt: read anew on every beat, drawn again only when it changes.
 *
 * @param props - See {@link PointValueProps}.
 * @param props.reading - What the entry has to show.
 * @param props.settings - Its settings.
 * @param props.lang - The language.
 * @param props.font - The size of the value in px.
 * @param props.textWidths - The measured widths of a Ziffernplatz.
 * @param props.capsule - Whether it holds the room of the Warnkapsel.
 * @param props.wrapped - Whether it may break onto a second line.
 * @returns The value.
 */
function CountedValue({ reading, settings, lang, font, textWidths, capsule, wrapped }: PointValueProps): ReactElement {
    // An Abstand between two moments needs no zone: it shows where the zone is missing (ADR-0129).
    const shown = useMomentReading(now => shownAt(reading, settings, now, lang), sameShown);
    const warn = !!shown.warn;
    // The Warnkapsel follows only its Warnschwelle; the digits in it tick on their own (ADR-0129, Nachtrag 2026-12-08
    // no. 2): the same drawing while it neither starts nor stops warning, so a new second leaves the capsule as it is.
    // The digits take their text from this reading, so they never show another second than is read aloud.
    const drawing = useMemo(
        () =>
            drawingOf(
                <CountedDigits
                    font={font}
                    textWidths={textWidths}
                    wrapped={wrapped}
                />,
                warn,
                font,
                capsule,
            ),
        [font, textWidths, capsule, warn, wrapped],
    );
    return (
        <ShownValue
            shown={shown}
            wrapped={wrapped}
        >
            <CountedText.Provider value={shown.text}>{drawing}</CountedText.Provider>
        </ShownValue>
    );
}

/**
 * The value of a row.
 *
 * @param props - See {@link PointValueProps}.
 * @returns The value.
 */
export default function PointValue(props: PointValueProps): ReactElement {
    const { reading, settings, lang, font, textWidths, capsule, wrapped } = props;
    if (reading && (reading.kind === 'termine' || hasReference(reading))) {
        return <CountedValue {...props} />;
    }
    const shown = shownAt(reading, settings, undefined, lang);
    return (
        <ShownValue
            shown={shown}
            wrapped={wrapped}
        >
            {drawingOf(
                <ValueDigits
                    text={shown.text}
                    font={font}
                    textWidths={textWidths}
                    wrapped={wrapped}
                />,
                !!shown.warn,
                font,
                capsule,
            )}
        </ShownValue>
    );
}
