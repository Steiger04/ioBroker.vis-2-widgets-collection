/**
 * The Platzhinweise of the Kalender (spec „Attributpanel“): what its size or its Ansicht leaves out — the Monatsblatt,
 * the KW column, Termin rows —, and a date that cannot be written.
 *
 * @module DateTimeCalendarCollectionWidget/CalendarPlaceNotes
 * @remarks
 * `platzMonat` ends the group „Monatsblatt“, `platzTermine` the group „Termine und Feiertage“. Why something is left out
 * the family says (`lib/datetime/leftOutReasons`). „Nicht beschreibbar, nur angezeigt“ stands for a date whose data
 * point says `write: false`, not for one the user chose to be only shown (ADR-0143 no. 3).
 */
import type { ReactElement } from 'react';

import { leftOutByReason } from '../lib/datetime/leftOutReasons';
import { useTellPanel } from '../lib/datetime/panelReport';
import { listed, noteOf, reasonSentences, useTellsPlace } from '../lib/datetime/placeNote';
import { STELLWERT_LABELS } from '../lib/datetime/stellwertFields';
import { translate } from '../lib/translate';
import type { MeasuredBox, SizeStage } from '../lib/widgetFamily/stageRule';
import { CALENDAR_LEFT_OUT, calendarSettings, type CalendarInput } from './calendarPlan';

/** Props of {@link CalendarPlaceNotes}. */
interface CalendarPlaceNotesProps {
    /** The stage and the box it is drawn in; of the tile its own. */
    readonly stage: SizeStage;
    readonly box: MeasuredBox;
    readonly input: CalendarInput;
    /** Whether the bound date's data point cannot be written. */
    readonly readOnly: boolean;
}

/**
 * Tells the panel.
 *
 * @param props - See {@link CalendarPlaceNotesProps}.
 * @param props.stage - The stage it is drawn in.
 * @param props.box - The box it is drawn in.
 * @param props.input - The settings and the widths of the texts.
 * @param props.readOnly - Whether the bound date cannot be written.
 * @returns Nothing to see.
 */
function Notes({ stage, box, input, readOnly }: CalendarPlaceNotesProps): null {
    const reasons = leftOutByReason(CALENDAR_LEFT_OUT, stage, box, input);
    const { rows } = calendarSettings(input);
    useTellPanel(
        'platzMonat',
        noteOf(
            ...reasonSentences(reasons, gone =>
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
