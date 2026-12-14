/**
 * What every Platzhinweis of the family is made of: who tells it, and how its words are put together.
 *
 * @module widgets/families/datetime/shared/placeNote
 * @remarks
 * A Platzhinweis is told by the widget in the editor, never by its Mini-Dialog, which shows everything anyway. Its
 * sentences stand one after the other, the names in a sentence with a comma between them; a note without a sentence
 * is none. Every type asks {@link useTellsPlace} before it tells them.
 */
import { useContext } from 'react';

import { translate } from '@/core/util/translate';
import { InMiniDialogContext } from '@/widgets/families/shared/MiniDialog';
import type { LeftOutByReason } from './leftOutReasons';
import { ReportingWidgetContext } from './panelReport';

/**
 * The names of what is there, one after the other.
 *
 * @param names - The names; `false` for one that is not there.
 * @returns The names with a comma between them.
 */
export const listed = (...names: readonly (string | false)[]): string => names.filter(Boolean).join(', ');

/**
 * What is said in a note.
 *
 * @param sentences - Its sentences; `false` or nothing for one that is not said.
 * @returns The sentences one after the other; `false` for nothing.
 */
export const noteOf = (...sentences: readonly (string | false | undefined)[]): string | false =>
    sentences.filter(Boolean).join(' ') || false;

/**
 * Whether a widget tells its Platzhinweise here: in the editor, where it reports to its panel, and not in its
 * Mini-Dialog.
 *
 * @returns Whether it does.
 */
export function useTellsPlace(): boolean {
    const reporting = useContext(ReportingWidgetContext);
    const inDialog = useContext(InMiniDialogContext);
    return reporting !== undefined && !inDialog;
}

/**
 * The sentences of the Weglassgründe, each with the names of what it leaves out, in their order: the Ansicht, the
 * Datumsmuster, the size.
 *
 * @param reasons - What each reason leaves out (`leftOutReasons`).
 * @param namesOf - The names of what is left out, one after the other; empty: nothing.
 * @returns The sentences; `false` for a reason without anything.
 */
export function reasonSentences<Parts>(
    reasons: LeftOutByReason<Parts>,
    namesOf: (gone: Parts) => string,
): (string | false)[] {
    const ansicht = namesOf(reasons.ansicht);
    const muster = namesOf(reasons.muster);
    const groesse = namesOf(reasons.groesse);
    return [
        !!ansicht && translate('datetime_platz_ansicht', translate('widget_family_ansicht_einfach'), ansicht),
        !!muster && translate('datetime_platz_muster', muster),
        !!groesse && translate('datetime_platz_groesse', groesse),
    ];
}
