/**
 * The Platzhinweis of the Zeitraum (spec „Attributpanel“, ADR-0143 Nr. 3): what its size or its Ansicht leaves out of
 * Voll — the Bezeichnung, the switch, the fields Von and Bis, the second part of the Lagezeile —, and the Stellwerte
 * that cannot be written. The bar and the Dauer-Pillen it never names: they do not count.
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/PeriodPlaceNotes
 * @remarks
 * `platzZeitraum` ends the group „Zeitraum“. „Nicht beschreibbar, nur angezeigt“ names a Stellwert whose data point
 * says `write: false`, not one the user chose to be only shown.
 */
import type { ReactElement } from 'react';

import { useTellPanel } from '@/widgets/families/datetime/shared/panelReport';
import type { LeftOutByReason } from '@/widgets/families/datetime/shared/leftOutReasons';
import { listed, noteOf, reasonSentences, useTellsPlace } from '@/widgets/families/datetime/shared/placeNote';
import { STELLWERT_LABELS, type StellwertName } from '@/widgets/families/datetime/shared/stellwertFields';
import { translate } from '@/core/util/translate';
import type { PeriodLeftOut } from './periodPlan';

/** Props of {@link PeriodPlaceNotes}. */
interface PeriodPlaceNotesProps {
    /** What it leaves out by each Weglassgrund, in the stage and box it is drawn in; of the tile its own. */
    readonly reasons: () => LeftOutByReason<PeriodLeftOut>;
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
 * @param props.reasons - What it leaves out by each Weglassgrund.
 * @param props.readOnly - The Stellwerte that cannot be written.
 * @returns Nothing to see.
 */
function Notes({ reasons, readOnly }: PeriodPlaceNotesProps): null {
    useTellPanel(
        'platzZeitraum',
        noteOf(
            ...reasonSentences(reasons(), namesOf),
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
