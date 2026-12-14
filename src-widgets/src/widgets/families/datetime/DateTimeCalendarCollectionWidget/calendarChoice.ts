/**
 * The bound date of the Kalender (ADR-0139 no. 4–6): what it reads, what a tap on a day writes, which days are locked
 * and what the head line of the Tagesdetails says about it.
 *
 * @module widgets/families/datetime/DateTimeCalendarCollectionWidget/calendarChoice
 * @remarks
 * The date is a Stellwert (ADR-0134) in a form of a Kalendertag (ADR-0137). Writable, a tap writes the tapped day at
 * once — also the day already chosen; looking is choosing. The widget never clears it and writes nothing by itself.
 * A form that does not fit the data point, or one this version does not know, is neither read nor written: a value
 * there is shown as unreadable. A day in the form `tag` is neither shown nor written without a known zone (ADR-0137,
 * ADR-0143 no. 6): no Wahl, „Zeitzone unbekannt“ once the zone is unknown, and its cells are locked for a while
 * (ADR-0135 Nachtrag „without a known today“ no. 4). „Vergangenheit sperren“ needs a writable date
 * and a known today. The Stellmeldung of the head line (ADR-0143 no. 4): „Nicht gespeichert“, „Wahl unlesbar“,
 * „Zeitzone unbekannt“ in this order; the Kalender has no „Nicht gesetzt“ (spec „Wenn etwas fehlt“).
 */
import type { SheetSelection } from '@/widgets/families/datetime/shared/MonthSheet';
import type { Reported } from '@/widgets/families/datetime/shared/missing';
import { stellmeldungOf, type Stellmeldung } from '@/widgets/families/datetime/shared/stellmeldung';
import {
    useStellwert,
    useStellwertWriting,
    type Stellwert,
    type StellwertWriting,
} from '@/widgets/families/datetime/shared/stellwerte';
import { translate } from '@/core/util/translate';

/** The bound date as the Kalender shows and writes it. */
export interface CalendarChoice {
    /** The widget's writing: one per widget. */
    readonly writing: StellwertWriting;
    readonly datum: Stellwert<'kalendertag'>;
    /** The stored day; none while there is none that reads. */
    readonly chosen: number | undefined;
    /** What the sheet shows as stored. */
    readonly selection: SheetSelection;
    /** Whether a tap writes: the date is bound, writable, and its form fits its data point. */
    readonly writes: boolean;
    /** Whether a day is locked: in the past under „Vergangenheit sperren“, or every day of a `tag` without a zone. */
    readonly locked: (day: number) => boolean;
    /** What the head line says after the day; none: its usual text. */
    readonly meldung: Stellmeldung | undefined;
    /** A tap on a day of the sheet: writes it where the date is writable. */
    readonly tap: (day: number) => void;
}

/** What the choice follows from. */
export interface CalendarChoiceSources {
    /** „Vergangenheit sperren“. */
    readonly lockPast: boolean;
    /** The zone of the widget alone: `undefined` while awaited, `null` once unknown. */
    readonly zone: Reported<string>;
    /** Today in the zone of the widget. */
    readonly today: number | undefined;
}

const NONE: SheetSelection = { kind: 'none' };

/**
 * The bound date of the Kalender.
 *
 * @param sources - What it follows from.
 * @param sources.lockPast - „Vergangenheit sperren“.
 * @param sources.zone - The zone of the widget.
 * @param sources.today - Today in the zone of the widget.
 * @returns The choice.
 */
export function useCalendarChoice({ lockPast, zone: zoneReading, today }: CalendarChoiceSources): CalendarChoice {
    const writing = useStellwertWriting();
    // Its handle reads it in its form and tells the panel its note (ADR-0142 no. 9).
    const datum = useStellwert('datum', writing, { art: 'kalendertag' });
    const reading = datum.read;
    // An empty value — the Leer-Regel, a `tag` of zero or less — has no Stellmeldung (spec „Wenn etwas fehlt“).
    const { unreadable } = datum;
    const zone = typeof zoneReading === 'string' ? zoneReading : undefined;
    // A day in the form `tag` needs the zone, not the now (ADR-0143 no. 6): without it no Wahl is shown — „–“ — and,
    // where it is written, its days are locked for a while.
    const tagWithoutZone = datum.fits && datum.needsZone && zone === undefined;
    const chosen = reading?.kind === 'day' && !tagWithoutZone ? reading.day : undefined;
    const writes = datum.operable;
    const withoutZone = writes && tagWithoutZone;
    const pastLocked = writes && lockPast && today !== undefined;

    const tap = (day: number): void => {
        const step = writes ? datum.step({ kind: 'kalendertag', day }) : undefined;
        if (step?.value === undefined) {
            writing.acted();
            return;
        }
        void writing.write([step], { kind: 'discrete' });
    };

    return {
        writing,
        datum,
        chosen,
        selection: chosen === undefined ? NONE : { kind: 'day', day: chosen },
        writes,
        locked: day => withoutZone || (pastLocked && day < today),
        meldung: stellmeldungOf({
            notSaved: datum.notSaved,
            unreadable:
                (unreadable && translate('datetime_stellmeldung_wahl_unlesbar')) ||
                (tagWithoutZone && zoneReading === null && translate('datetime_stellmeldung_zeitzone_unbekannt')),
        }),
        tap,
    };
}
