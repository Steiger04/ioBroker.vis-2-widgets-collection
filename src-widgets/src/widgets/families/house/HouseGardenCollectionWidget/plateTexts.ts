/**
 * What the plates and the counters of the widget „Garten“ say where there is little room.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/plateTexts
 * @remarks
 * Every text comes in wordings of ever fewer words, and the widget shows the one there is room for (`FittingText`). Guard
 * rail „no false reassurance“: what goes unsaid is never that something is not certain. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import type { Wordings } from '@/widgets/families/house/shared/FittingText';

/** What a plate says. */
export interface PlateText {
    /** As many of its words as there is room for. */
    readonly texts: Wordings;
    /** `dry`: it wants water; `alarm`: it needs somebody; `unsure`: nobody knows. */
    readonly tone: 'quiet' | 'dry' | 'alarm' | 'unsure';
}

/** The plate of what nobody knows: why, else the sign the drawing has for it. */
export const doubtPlate = (why: 'unreadable' | 'unbound'): PlateText => ({
    texts: [translate(why === 'unbound' ? 'house_beet_ohne_datenpunkt' : 'house_nicht_lesbar'), '?'],
    tone: 'unsure',
});

/**
 * What a counter speaks of where its whole label has no room: its name with one thing, then the name alone. Where
 * something of it is not certain and goes unsaid, a question mark says so.
 *
 * @param name - What it speaks of.
 * @param doubts - What is not certain of it, in words.
 * @param unsure - Whether something of it is not certain.
 * @param more - What else there is to say.
 * @returns The labels, with ever fewer words.
 */
export const shorterLabels = (
    name: string,
    doubts: readonly string[],
    unsure: boolean,
    more: readonly string[] = [],
): readonly string[] => [
    ...(doubts.length ? [`${name} · ${doubts[0]}`] : unsure ? [] : more.map(one => `${name} · ${one}`)),
    unsure ? `${name} ?` : name,
];
