/**
 * The Platzhinweis of the Wecker (spec „Attributpanel“): what its size or its Ansicht leaves out — the switch, the ±,
 * the Wochentag keys and the lines —, and the Stellwerte that cannot be written.
 *
 * @module DateTimeAlarmCollectionWidget/AlarmPlaceNotes
 * @remarks
 * `platzWecker` ends the group „Wecker“. „Nicht beschreibbar, nur angezeigt“ stands for a Stellwert whose data point
 * says `write: false`, not for one the user chose to be only shown (ADR-0143 no. 3).
 */
import type { ReactElement } from 'react';

import { leftOutByReason } from '../lib/datetime/leftOutReasons';
import { useTellPanel } from '../lib/datetime/panelReport';
import { listed, noteOf, reasonSentences, useTellsPlace } from '../lib/datetime/placeNote';
import { translate } from '../lib/translate';
import type { MeasuredBox, SizeStage } from '../lib/widgetFamily/stageRule';
import { ALARM_LEFT_OUT, type AlarmInput, type AlarmLeftOut } from './alarmPlan';

/** Props of {@link AlarmPlaceNotes}. */
interface AlarmPlaceNotesProps {
    /** The stage and the box it is drawn in; of the tile its own. */
    readonly stage: SizeStage;
    readonly box: MeasuredBox;
    readonly input: AlarmInput;
    /** The words of the Stellwerte that cannot be written. */
    readonly readOnly: readonly string[];
}

/** The names of what is left out, the lines in the order they stand. */
const namesOf = (gone: AlarmLeftOut): string =>
    listed(
        gone.switched && translate('datetime_wecker_teil_schalter'),
        gone.stepped && translate('datetime_wecker_teil_steller'),
        gone.keyed && translate('datetime_wecker_teil_knopfreihe'),
        gone.name && translate('datetime_bezeichnung'),
        gone.days && translate('datetime_wecker_teil_kurztext'),
        gone.next && translate('datetime_wecker_teil_naechste'),
    );

/**
 * Tells the panel.
 *
 * @param props - See {@link AlarmPlaceNotesProps}.
 * @param props.stage - The stage it is drawn in.
 * @param props.box - The box it is drawn in.
 * @param props.input - The content and the widths.
 * @param props.readOnly - The Stellwerte that cannot be written.
 * @returns Nothing to see.
 */
function Notes({ stage, box, input, readOnly }: AlarmPlaceNotesProps): null {
    useTellPanel(
        'platzWecker',
        noteOf(
            ...reasonSentences(leftOutByReason(ALARM_LEFT_OUT, stage, box, input), namesOf),
            readOnly.length > 0 && translate('datetime_platz_nur_angezeigt', listed(...readOnly)),
        ),
    );
    return null;
}

/**
 * The Platzhinweis; told by the widget in the editor, never by its Mini-Dialog.
 *
 * @param props - See {@link AlarmPlaceNotesProps}.
 * @returns Nothing to see.
 */
export default function AlarmPlaceNotes(props: AlarmPlaceNotesProps): ReactElement | null {
    return useTellsPlace() ? <Notes {...props} /> : null;
}
