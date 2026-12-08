/**
 * The Platzhinweis of a list of the family: it tells its panel, at the end of the group of its rows, what is set up but
 * not to be seen, and why (`listLeftOut`).
 *
 * @module lib/datetime/ListPlaceNotes
 * @remarks
 * Not told: the parts a type does not name (the Symbol of the Zeitpunkte), a hidden row (that is the day), a list
 * without rows. A type may add a sentence of its own after the reasons.
 */
import type { ReactElement } from 'react';

import type { MeasuredBox, SizeStage } from '../widgetFamily/stageRule';
import { leftOutByReason, type LeavingOut } from './leftOutReasons';
import type { ListLeftOut } from './listLeftOut';
import type { PlannedList } from './listPlan';
import { useTellPanel, type NoteTopic } from './panelReport';
import { listed, noteOf, reasonSentences, useTellsPlace } from './placeNote';

/** Props of {@link ListPlaceNotes}. */
export interface ListPlaceNotesProps<Parts> {
    /** What the note is about: the group of the rows. */
    readonly topic: Extract<NoteTopic, 'platzEintraege' | 'platzOrte'>;
    /** The stage and the box it is drawn in. */
    readonly stage: SizeStage;
    readonly box: MeasuredBox;
    readonly list: PlannedList<Parts>;
    /** What the list leaves out (`listLeftOut`), with the parts that count. */
    readonly leaving: LeavingOut<PlannedList<Parts>, ListLeftOut<Parts>>;
    /** How the places left out are named: `gone` of `count`. */
    readonly placesText: (gone: number, count: number) => string;
    /** The parts that are named, in the order they are, each with its name: those that count. */
    readonly partNames: readonly (readonly [keyof Parts, string])[];
    /** A sentence of the type's own, after the reasons; `false` for none. */
    readonly after?: string | false;
}

/**
 * Tells the panel.
 *
 * @param props - See {@link ListPlaceNotesProps}.
 * @param props.topic - What the note is about.
 * @param props.stage - The stage it is drawn in.
 * @param props.box - The box it is drawn in.
 * @param props.list - The list.
 * @param props.leaving - What the list leaves out.
 * @param props.placesText - How the places left out are named.
 * @param props.partNames - The parts that are named.
 * @param props.after - A sentence of the type's own.
 * @returns Nothing to see.
 */
function Notes<Parts>({
    topic,
    stage,
    box,
    list,
    leaving,
    placesText,
    partNames,
    after,
}: ListPlaceNotesProps<Parts>): null {
    /** The names of what is left out, one after the other. */
    const namesOf = (gone: ListLeftOut<Parts>): string =>
        listed(
            gone.places > 0 && placesText(gone.places, list.count),
            ...partNames.filter(([part]) => gone[part]).map(([, name]) => name),
        );

    useTellPanel(topic, noteOf(...reasonSentences(leftOutByReason(leaving, stage, box, list), namesOf), after));
    return null;
}

/**
 * The Platzhinweis; told by the widget in the editor, never by its Mini-Dialog.
 *
 * @param props - See {@link ListPlaceNotesProps}.
 * @returns Nothing to see.
 */
export default function ListPlaceNotes<Parts>(props: ListPlaceNotesProps<Parts>): ReactElement | null {
    return useTellsPlace() ? <Notes {...props} /> : null;
}
