/**
 * What every Platzhinweis of the family is made of: who tells it, and how its words are put together.
 *
 * @module lib/datetime/placeNote
 * @remarks
 * A Platzhinweis is told by the widget in the editor, never by its Mini-Dialog, which shows everything anyway. Its
 * sentences stand one after the other, the names in a sentence with a comma between them; a note without a sentence
 * is none. Every type asks {@link useTellsPlace} before it tells them.
 */
import { useContext } from 'react';

import { translate } from '../translate';
import type { SizeStage } from '../widgetFamily/stageRule';
import { InMiniDialogContext } from '../widgetFamily/MiniDialog';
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

/** What a stage leaves out, part by part: whether a part is gone, or how many of it. */
type LeftOutParts<Parts> = { readonly [Part in keyof Parts]: boolean | number };

/**
 * What one stage leaves out beyond another.
 *
 * @param one - What the one leaves out.
 * @param other - What the other leaves out.
 * @returns Each part the one leaves out and the other does not; of a count the difference.
 */
export const beyond = <Parts extends LeftOutParts<Parts>>(one: Parts, other: Parts): Parts =>
    Object.fromEntries(
        (Object.entries(one) as [keyof Parts & string, boolean | number][]).map(([part, gone]) => [
            part,
            typeof gone === 'number' ? Math.max(0, gone - Number(other[part])) : gone && !other[part],
        ]),
    ) as Parts;

/**
 * Why the drawn stage leaves something out: its Ansicht, beyond what the box leaves out — never on the tile, which
 * only the box gives —, and the box.
 *
 * @param leftOut - What the drawn stage leaves out.
 * @param bySize - What the box would leave out without the Ansicht.
 * @param stage - The stage it is drawn in.
 * @returns What each reason leaves out.
 */
export function reasonsOf<Parts extends LeftOutParts<Parts>>(
    leftOut: Parts,
    bySize: Parts,
    stage: SizeStage,
): { readonly ansicht: Parts; readonly size: Parts } {
    const ansicht = stage === 'mini' ? beyond(leftOut, leftOut) : beyond(leftOut, bySize);
    return { ansicht, size: stage === 'mini' ? leftOut : beyond(leftOut, ansicht) };
}

/**
 * The sentences of the two reasons, each with what it leaves out.
 *
 * @param ansicht - The names of what the Ansicht leaves out; empty: nothing.
 * @param size - The names of what the box leaves out; empty: nothing.
 * @returns The sentences; `false` for a reason without anything.
 */
export const reasonSentences = (ansicht: string, size: string): (string | false)[] => [
    !!ansicht && translate('datetime_platz_ansicht', translate('widget_family_ansicht_einfach'), ansicht),
    !!size && translate('datetime_platz_groesse', size),
];
