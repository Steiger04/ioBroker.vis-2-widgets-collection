/**
 * The Platzhinweis of a list of the family: it tells its panel, at the end of the group of its rows, what is set up but
 * not to be seen, and why (`listLeftOut`).
 *
 * @module lib/datetime/ListPlaceNotes
 * @remarks
 * Not told: the parts a type does not name (the Symbol of the Zeitpunkte), a hidden row (that is the day), a list
 * without rows. A type may add a sentence of its own after the reasons.
 */
import { useContext, type ReactElement } from 'react';

import { translate } from '../translate';
import { InMiniDialogContext } from '../widgetFamily/MiniDialog';
import type { MeasuredBox, SizeStage } from '../widgetFamily/stageRule';
import { listLeftOutReasons, type ListLeftOut } from './listLeftOut';
import type { PlannedList } from './listPlan';
import { ReportingWidgetContext, useTellPanel, type NoteTopic } from './panelReport';

/** Props of {@link ListPlaceNotes}. */
export interface ListPlaceNotesProps<Parts> {
    /** What the note is about: the group of the rows. */
    readonly topic: Extract<NoteTopic, 'platzEintraege' | 'platzOrte'>;
    /** The stage and the box it is drawn in. */
    readonly stage: SizeStage;
    readonly box: MeasuredBox;
    readonly list: PlannedList<Parts>;
    /** How the places left out are named: `gone` of `count`. */
    readonly placesText: (gone: number, count: number) => string;
    /** The parts that are named, in the order they are, each with its name. */
    readonly partNames: readonly (readonly [keyof Parts, string])[];
    /** A sentence of the type's own, after the reasons; `false` for none. */
    readonly after?: string | false;
}

/** What is said in a note; `false` for nothing. */
const noteOf = (...sentences: readonly (string | false | undefined)[]): string | false =>
    sentences.filter(Boolean).join(' ') || false;

/**
 * Tells the panel.
 *
 * @param props - See {@link ListPlaceNotesProps}.
 * @param props.topic - What the note is about.
 * @param props.stage - The stage it is drawn in.
 * @param props.box - The box it is drawn in.
 * @param props.list - The list.
 * @param props.placesText - How the places left out are named.
 * @param props.partNames - The parts that are named.
 * @param props.after - A sentence of the type's own.
 * @returns Nothing to see.
 */
function Notes<Parts>({ topic, stage, box, list, placesText, partNames, after }: ListPlaceNotesProps<Parts>): null {
    const { ansicht, groesse } = listLeftOutReasons(stage, box, list);
    /** The names of what is left out, one after the other. */
    const namesOf = ({ places, parts }: ListLeftOut<Parts>): string =>
        [
            places > 0 && placesText(places, list.count),
            ...partNames.filter(([part]) => parts.includes(part)).map(([, name]) => name),
        ]
            .filter(Boolean)
            .join(', ');
    const view = namesOf(ansicht);
    const size = namesOf(groesse);

    useTellPanel(
        topic,
        noteOf(
            !!view && translate('datetime_platz_ansicht', translate('widget_family_ansicht_einfach'), view),
            !!size && translate('datetime_platz_groesse', size),
            after,
        ),
    );
    return null;
}

/**
 * The Platzhinweis; told by the widget in the editor, never by its Mini-Dialog.
 *
 * @param props - See {@link ListPlaceNotesProps}.
 * @returns Nothing to see.
 */
export default function ListPlaceNotes<Parts>(props: ListPlaceNotesProps<Parts>): ReactElement | null {
    const reporting = useContext(ReportingWidgetContext);
    const inDialog = useContext(InMiniDialogContext);
    return reporting !== undefined && !inDialog ? <Notes {...props} /> : null;
}
