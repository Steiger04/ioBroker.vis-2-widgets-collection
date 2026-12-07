/**
 * The Platzhinweise of the Kalender (spec „Attributpanel“): what its size or its Ansicht leaves out — the Monatsblatt,
 * the KW column, Termin rows —, and a date that cannot be written.
 *
 * @module DateTimeCalendarCollectionWidget/CalendarPlaceNotes
 * @remarks
 * `platzMonat` ends the group „Monatsblatt“, `platzTermine` the group „Termine und Feiertage“. „Nicht beschreibbar,
 * nur angezeigt“ stands for a date whose data point says `write: false`, not for one the user chose to be only
 * shown (ADR-0143 no. 3).
 */
import { useTellPanel } from '../lib/datetime/panelReport';
import { listed, noteOf } from '../lib/datetime/placeNote';
import { STELLWERT_LABELS } from '../lib/datetime/stellwertFields';
import { translate } from '../lib/translate';
import type { SizeStage } from '../lib/widgetFamily/stageRule';

/** What a stage leaves out of the settings. */
export interface CalendarLeftOut {
    /** The Monatsblatt itself: on the tile. */
    readonly sheet: boolean;
    readonly weekNumbers: boolean;
    /** How many rows. */
    readonly rows: number;
}

/** Props of {@link CalendarPlaceNotes}. */
interface CalendarPlaceNotesProps {
    /** What the drawn stage leaves out. */
    readonly leftOut: CalendarLeftOut;
    /** What the box would leave out without the Ansicht. */
    readonly bySize: CalendarLeftOut;
    /** The rows set. */
    readonly rows: number;
    /** The stage it is drawn in. */
    readonly stage: SizeStage;
    /** Whether the bound date's data point cannot be written. */
    readonly readOnly: boolean;
}

/** What one leaves out beyond another. */
const beyond = (one: CalendarLeftOut, other: CalendarLeftOut): CalendarLeftOut => ({
    sheet: one.sheet && !other.sheet,
    weekNumbers: one.weekNumbers && !other.weekNumbers,
    rows: Math.max(0, one.rows - other.rows),
});

/**
 * Tells the panel; stands in the widget, not in its Mini-Dialog.
 *
 * @param props - See {@link CalendarPlaceNotesProps}.
 * @param props.leftOut - What the drawn stage leaves out.
 * @param props.bySize - What the box would leave out without the Ansicht.
 * @param props.rows - The rows set.
 * @param props.stage - The stage it is drawn in.
 * @param props.readOnly - Whether the bound date cannot be written.
 * @returns Nothing to see.
 */
export default function CalendarPlaceNotes({ leftOut, bySize, rows, stage, readOnly }: CalendarPlaceNotesProps): null {
    const ansicht = stage === 'mini' ? beyond(leftOut, leftOut) : beyond(leftOut, bySize);
    const size = stage === 'mini' ? leftOut : beyond(leftOut, ansicht);
    /** The sentences of a group: each reason with what it costs. */
    const reasonsOf = (namesOf: (gone: CalendarLeftOut) => string): (string | false)[] => [
        !!namesOf(ansicht) &&
            translate('datetime_platz_ansicht', translate('widget_family_ansicht_einfach'), namesOf(ansicht)),
        !!namesOf(size) && translate('datetime_platz_groesse', namesOf(size)),
    ];
    useTellPanel(
        'platzMonat',
        noteOf(
            ...reasonsOf(gone =>
                listed(
                    gone.sheet && translate('datetime_group_month'),
                    gone.weekNumbers && translate('datetime_kalenderwoche'),
                ),
            ),
            readOnly && translate('datetime_platz_nur_angezeigt', translate(STELLWERT_LABELS.datum)),
        ),
    );
    useTellPanel(
        'platzTermine',
        noteOf(
            ...reasonsOf(gone =>
                gone.rows > 0 ? translate('datetime_platz_termine', String(gone.rows), String(rows)) : '',
            ),
        ),
    );
    return null;
}
