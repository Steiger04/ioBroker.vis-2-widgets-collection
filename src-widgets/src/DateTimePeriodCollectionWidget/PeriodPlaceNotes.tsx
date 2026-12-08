/**
 * The Platzhinweis of the Zeitraum (spec „Attributpanel“, ADR-0143 Nr. 3): what its size or its Ansicht leaves out of
 * Voll — the Bezeichnung, the switch, the fields Von and Bis, the second part of the Lagezeile —, and the Stellwerte
 * that cannot be written. The bar and the Dauer-Pillen it never names: they do not count.
 *
 * @module DateTimePeriodCollectionWidget/PeriodPlaceNotes
 * @remarks
 * `platzZeitraum` ends the group „Zeitraum“. „Nicht beschreibbar, nur angezeigt“ names a Stellwert whose data point
 * says `write: false`, not one the user chose to be only shown.
 */
import type { ReactElement } from 'react';

import { useTellPanel } from '../lib/datetime/panelReport';
import { leftOutByReason } from '../lib/datetime/leftOutReasons';
import { listed, noteOf, reasonSentences, useTellsPlace } from '../lib/datetime/placeNote';
import { STELLWERT_LABELS, type StellwertName } from '../lib/datetime/stellwertFields';
import { translate } from '../lib/translate';
import type { MeasuredBox, SizeStage } from '../lib/widgetFamily/stageRule';
import { PERIOD_LEFT_OUT, type PeriodInput, type PeriodLeftOut } from './periodPlan';

/** Props of {@link PeriodPlaceNotes}. */
interface PeriodPlaceNotesProps {
    /** The stage and the box it is drawn in; of the tile its own. */
    readonly stage: SizeStage;
    readonly box: MeasuredBox;
    readonly input: PeriodInput;
    /** The Stellwerte whose data point cannot be written, by their names. */
    readonly readOnly: readonly StellwertName[];
}

/** The names of what is left out. */
const namesOf = (gone: PeriodLeftOut): string =>
    listed(
        gone.name && translate('datetime_bezeichnung'),
        gone.switch && translate(STELLWERT_LABELS.aktiv),
        gone.fields && translate('datetime_platz_felder'),
        gone.second && translate('datetime_platz_lage_zweiter_teil'),
    );

/**
 * Tells the panel.
 *
 * @param props - See {@link PeriodPlaceNotesProps}.
 * @param props.stage - The stage it is drawn in.
 * @param props.box - The box it is drawn in.
 * @param props.input - The content and the widths of the texts.
 * @param props.readOnly - The Stellwerte that cannot be written.
 * @returns Nothing to see.
 */
function Notes({ stage, box, input, readOnly }: PeriodPlaceNotesProps): null {
    useTellPanel(
        'platzZeitraum',
        noteOf(
            ...reasonSentences(leftOutByReason(PERIOD_LEFT_OUT, stage, box, input), namesOf),
            readOnly.length > 0 &&
                translate(
                    'datetime_platz_nur_angezeigt',
                    listed(...readOnly.map(key => translate(STELLWERT_LABELS[key]))),
                ),
        ),
    );
    return null;
}

/**
 * The Platzhinweis; told by the widget in the editor, never by its Mini-Dialog.
 *
 * @param props - See {@link PeriodPlaceNotesProps}.
 * @returns Nothing to see.
 */
export default function PeriodPlaceNotes(props: PeriodPlaceNotesProps): ReactElement | null {
    return useTellsPlace() ? <Notes {...props} /> : null;
}
