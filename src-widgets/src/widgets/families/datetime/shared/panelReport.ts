/**
 * What a widget of the date-and-time family tells its attribute panel.
 *
 * @module widgets/families/datetime/shared/panelReport
 * @remarks
 * The panel works nothing out itself: only the widget on the canvas knows its bindings, its box and what it
 * could not use. A part of the widget tells one thing ({@link useTellPanel}), a field of the panel reads it
 * ({@link useToldBy}); one more thing is one more key of {@link PanelReport}. Without a word from the widget
 * a field claims nothing.
 *
 * Holds state in the module: its tests belong into the vitest project `dom`.
 */
import { createContext, useContext, useEffect } from 'react';
import type { RxWidgetInfoCustomComponentProperties } from '@iobroker/types-vis-2';

import { createKeyedStore } from '@/core/fields/StateEditor/keyedStore';
import type { WidgetPlace } from './location';

/** What a note of the widget in its panel may be about: a value, or what a group has switched on and is not to be seen. */
export type NoteTopic =
    | 'zeitzone'
    | 'zeitquelle'
    | 'standort'
    | 'termine'
    | 'feiertag'
    | 'schriftfarbe'
    | 'platzUhr'
    | 'platzSonne'
    | 'platzTermine'
    | 'platzEintraege'
    | 'platzOrte'
    | 'eintraege'
    | 'orte'
    | 'tageszeit'
    | 'wochentage'
    | 'aktiv'
    | 'von'
    | 'bis'
    | 'datum'
    | 'platzWecker'
    | 'platzZeitraum'
    | 'platzMonat'
    | 'platzSonneMond'
    | 'reichweite';

/** What there is to tell: the notes as the text to show (`widgets/families/datetime/shared/PanelNote`), `false` for none. */
export interface PanelReport extends Readonly<Record<NoteTopic, string | false>> {
    /** The Standort that holds. */
    readonly place: WidgetPlace;
    /** The calendar names (`_calName`) of the widget's list, for the suggestions of the Feiertagskalender. */
    readonly kalendernamen: readonly string[];
}

/** The id of the widget that tells its panel: only one that is being edited, none shown inside another view. */
export const ReportingWidgetContext = createContext<string | undefined>(undefined);

/** What the widgets have told, each thing by itself. */
const told = createKeyedStore<PanelReport[keyof PanelReport]>();

const keyOf = (id: string, key: keyof PanelReport): string => `${id}.${key}`;

/**
 * Tells the panel one thing, for as long as the widget is there.
 *
 * @param key - What it is about.
 * @param value - What there is to tell; the same object as long as it says the same.
 */
export function useTellPanel<Key extends keyof PanelReport>(key: Key, value: PanelReport[Key]): void {
    const id = useContext(ReportingWidgetContext);
    useEffect(() => {
        if (id === undefined) {
            return undefined;
        }
        told.set(keyOf(id, key), value);
        return () => told.set(keyOf(id, key), undefined);
    }, [id, key, value]);
}

/**
 * What the selected widget has told, for a field of its panel.
 *
 * @param props - What vis-2 hands the field.
 * @param props.selectedWidgets - The selected widgets.
 * @param key - What it is about.
 * @returns It; nothing while the widget says nothing, or several are selected.
 */
export function useToldBy<Key extends keyof PanelReport>(
    { selectedWidgets }: Pick<RxWidgetInfoCustomComponentProperties, 'selectedWidgets'>,
    key: Key,
): PanelReport[Key] | undefined {
    const id = selectedWidgets.length === 1 ? selectedWidgets[0] : '';
    return told.use(keyOf(id, key)) as PanelReport[Key] | undefined;
}
