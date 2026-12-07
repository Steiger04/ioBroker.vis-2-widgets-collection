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
import { useTellPanel } from '../lib/datetime/panelReport';
import { listed, noteOf } from '../lib/datetime/placeNote';
import { STELLWERT_LABELS, type StellwertName } from '../lib/datetime/stellwertFields';
import { translate } from '../lib/translate';
import type { SizeStage } from '../lib/widgetFamily/stageRule';

/** What a stage leaves out of Voll. */
export interface PeriodLeftOut {
    readonly name: boolean;
    readonly switch: boolean;
    readonly fields: boolean;
    readonly second: boolean;
}

/** Props of {@link PeriodPlaceNotes}. */
interface PeriodPlaceNotesProps {
    /** What the drawn stage leaves out. */
    readonly leftOut: PeriodLeftOut;
    /** What the box would leave out without the Ansicht. */
    readonly bySize: PeriodLeftOut;
    /** The stage it is drawn in. */
    readonly stage: SizeStage;
    /** The Stellwerte whose data point cannot be written, by their names. */
    readonly readOnly: readonly StellwertName[];
}

/** What one leaves out beyond another. */
const beyond = (one: PeriodLeftOut, other: PeriodLeftOut): PeriodLeftOut => ({
    name: one.name && !other.name,
    switch: one.switch && !other.switch,
    fields: one.fields && !other.fields,
    second: one.second && !other.second,
});

/** The names of what is left out. */
const namesOf = (gone: PeriodLeftOut): string =>
    listed(
        gone.name && translate('datetime_bezeichnung'),
        gone.switch && translate(STELLWERT_LABELS.aktiv),
        gone.fields && translate('datetime_platz_felder'),
        gone.second && translate('datetime_platz_lage_zweiter_teil'),
    );

/**
 * Tells the panel; stands in the widget, not in its Mini-Dialog.
 *
 * @param props - See {@link PeriodPlaceNotesProps}.
 * @param props.leftOut - What the drawn stage leaves out.
 * @param props.bySize - What the box would leave out without the Ansicht.
 * @param props.stage - The stage it is drawn in.
 * @param props.readOnly - The Stellwerte that cannot be written.
 * @returns Nothing to see.
 */
export default function PeriodPlaceNotes({ leftOut, bySize, stage, readOnly }: PeriodPlaceNotesProps): null {
    const ansicht = stage === 'mini' ? beyond(leftOut, leftOut) : beyond(leftOut, bySize);
    const size = stage === 'mini' ? leftOut : beyond(leftOut, ansicht);
    useTellPanel(
        'platzZeitraum',
        noteOf(
            !!namesOf(ansicht) &&
                translate('datetime_platz_ansicht', translate('widget_family_ansicht_einfach'), namesOf(ansicht)),
            !!namesOf(size) && translate('datetime_platz_groesse', namesOf(size)),
            readOnly.length > 0 &&
                translate(
                    'datetime_platz_nur_angezeigt',
                    listed(...readOnly.map(key => translate(STELLWERT_LABELS[key]))),
                ),
        ),
    );
    return null;
}
