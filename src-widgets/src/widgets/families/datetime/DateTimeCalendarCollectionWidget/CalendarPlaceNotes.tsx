/**
 * The Platzhinweise of the Kalender (spec „Attributpanel“): what its size or its Ansicht leaves out — the Monatsblatt,
 * the KW column, the Mondtage, Termin rows —, and a date that cannot be written.
 *
 * @module widgets/families/datetime/DateTimeCalendarCollectionWidget/CalendarPlaceNotes
 * @remarks
 * `platzMonat` ends the group „Monatsblatt“, `platzTermine` the group „Termine und Feiertage“. Why something is left out
 * the family says (`widgets/families/datetime/shared/leftOutReasons`). „Nicht beschreibbar, nur angezeigt“ stands for a date whose data
 * point says `write: false`, not for one the user chose to be only shown (ADR-0143 no. 3).
 */
import type { ReactElement } from 'react';

import type { LeftOutByReason } from '@/widgets/families/datetime/shared/leftOutReasons';
import { useTellPanel } from '@/widgets/families/datetime/shared/panelReport';
import { listed, noteOf, reasonSentences, useTellsPlace } from '@/widgets/families/datetime/shared/placeNote';
import { STELLWERT_LABELS } from '@/widgets/families/datetime/shared/stellwertFields';
import { translate } from '@/core/util/translate';
import { calendarSettings, type CalendarInput, type CalendarLeftOut } from './calendarPlan';

/** Props of {@link CalendarPlaceNotes}. */
interface CalendarPlaceNotesProps {
    /** What it leaves out by each Weglassgrund, in the stage and box it is drawn in; of the tile its own. */
    readonly reasons: () => LeftOutByReason<CalendarLeftOut>;
    readonly input: CalendarInput;
    /** Whether the bound date's data point cannot be written. */
    readonly readOnly: boolean;
}

/**
 * Tells the panel.
 *
 * @param props - See {@link CalendarPlaceNotesProps}.
 * @param props.reasons - What it leaves out by each Weglassgrund.
 * @param props.input - The settings and the widths of the texts.
 * @param props.readOnly - Whether the bound date cannot be written.
 * @returns Nothing to see.
 */
function Notes({ reasons: reasonsOf, input, readOnly }: CalendarPlaceNotesProps): null {
    const reasons = reasonsOf();
    const { rows } = calendarSettings(input);
    useTellPanel(
        'platzMonat',
        noteOf(
            ...reasonSentences(reasons, gone =>
                listed(
                    gone.sheet && translate('datetime_group_month'),
                    gone.weekNumbers && translate('datetime_kalenderwoche'),
                    gone.moons && translate('datetime_mondtage'),
                ),
            ),
            readOnly && translate('datetime_platz_nur_angezeigt', translate(STELLWERT_LABELS.datum)),
        ),
    );
    useTellPanel(
        'platzTermine',
        noteOf(
            ...reasonSentences(reasons, gone =>
                gone.rows > 0 ? translate('datetime_platz_termine', String(gone.rows), String(rows)) : '',
            ),
        ),
    );
    return null;
}

/**
 * The Platzhinweise; told by the widget in the editor, never by its Mini-Dialog.
 *
 * @param props - See {@link CalendarPlaceNotesProps}.
 * @returns Nothing to see.
 */
export default function CalendarPlaceNotes(props: CalendarPlaceNotesProps): ReactElement | null {
    return useTellsPlace() ? <Notes {...props} /> : null;
}
