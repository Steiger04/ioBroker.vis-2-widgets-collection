/**
 * The bound date of the Kalender (ADR-0139 no. 4–6): what it reads, what a tap on a day writes, which days are locked
 * and what the head line of the Tagesdetails says about it.
 *
 * @module DateTimeCalendarCollectionWidget/calendarChoice
 * @remarks
 * The date is a Stellwert (ADR-0134) in a form of a Kalendertag (ADR-0137). Writable, a tap writes the tapped day at
 * once — also the day already chosen; looking is choosing. The widget never clears it and writes nothing by itself.
 * A form that does not fit the data point, or one this version does not know, is neither read nor written: a value
 * there is shown as unreadable. A day in the form `tag` is not written without a known zone (ADR-0137): its cells are
 * locked for a while (ADR-0135 Nachtrag „without a known today“ no. 4). „Vergangenheit sperren“ needs a writable date
 * and a known today. The Stellmeldung of the head line (ADR-0143 no. 4): „Nicht gespeichert“, „Wahl unlesbar“,
 * „Zeitzone unbekannt“ in this order; the Kalender has no „Nicht gesetzt“ (spec „Wenn etwas fehlt“).
 */
import type { SheetSelection } from '../lib/datetime/MonthSheet';
import type { Now } from '../lib/datetime/now';
import type { Reported } from '../lib/datetime/missing';
import { stellmeldungOf, type Stellmeldung } from '../lib/datetime/stellmeldung';
import { fitsDataPoint, writtenValue } from '../lib/datetime/stellwertForms';
import { useStellwert, useStellwertWriting, type Stellwert, type StellwertWriting } from '../lib/datetime/stellwerte';
import { readCalendarDay } from '../lib/datetime/valueForms';
import { translate } from '../lib/translate';

/** The bound date as the Kalender shows and writes it. */
export interface CalendarChoice {
    /** The widget's writing: one per widget. */
    readonly writing: StellwertWriting;
    readonly datum: Stellwert;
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
    /** The stored form of the date. */
    readonly form: unknown;
    /** „Vergangenheit sperren“. */
    readonly lockPast: boolean;
    /** The time and zone of the widget: `undefined` while awaited, `null` once missing. */
    readonly now: Reported<Now>;
    /** Today in the zone of the widget. */
    readonly today: number | undefined;
}

const NONE: SheetSelection = { kind: 'none' };

/**
 * The bound date of the Kalender.
 *
 * @param sources - What it follows from.
 * @param sources.form - The stored form of the date.
 * @param sources.lockPast - „Vergangenheit sperren“.
 * @param sources.now - The time and zone of the widget.
 * @param sources.today - Today in the zone of the widget.
 * @returns The choice.
 */
export function useCalendarChoice({ form, lockPast, now, today }: CalendarChoiceSources): CalendarChoice {
    const writing = useStellwertWriting();
    const datum = useStellwert('datum', writing);
    const stored = typeof form === 'string' ? form : undefined;
    const fits = datum.bound && fitsDataPoint('kalendertag', stored, datum.type);
    const reading = fits && datum.status === 'value' ? readCalendarDay(datum.value, stored!) : undefined;
    const chosen = reading?.kind === 'day' ? reading.day : undefined;
    const unreadable = datum.status === 'value' && chosen === undefined;
    const writes = datum.writable && fits;
    const zone = now?.zone;
    const withoutZone = writes && stored === 'tag' && zone === undefined;
    const pastLocked = writes && lockPast && today !== undefined;

    const tap = (day: number): void => {
        const value = writes
            ? writtenValue({ kind: 'kalendertag', day }, { form: stored, type: datum.type, zone })
            : undefined;
        if (value === undefined) {
            writing.acted();
            return;
        }
        writing.write([{ stellwert: datum, value }], { kind: 'discrete' });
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
                (withoutZone && now === null && translate('datetime_stellmeldung_zeitzone_unbekannt')),
        }),
        tap,
    };
}
