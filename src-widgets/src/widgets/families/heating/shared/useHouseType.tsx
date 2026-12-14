/**
 * What the content of every house type shares (ADR-0121 Nachtrag 2026-11-28, ADR-0122 Nr. 10): its
 * entries as they read right now, its Kartenkopf's name and second line, and the entry dialog.
 *
 * @module widgets/families/heating/shared/useHouseType
 * @remarks
 * - **Entries:** read by the house types' shared reading (`houseEntries`) at the time of a clock that
 *   moves every second while an entry counts a Boost down, else every minute.
 * - **Kartenkopf:** the widget's own Bezeichnung (none: the caller names it by the translated type
 *   name) and as second line its Unterzeile followed by the type's summary.
 * - **Entry dialog:** which entry is open and the control the focus returns to; the dialog shows the
 *   content of the given description, around it the widget's own Inhaltsabstand. Its state lives in
 *   the content, above the size stages, so it stays open while the stage changes.
 *
 * Nothing here writes.
 */
import { useState, type ReactElement } from 'react';

import { translate } from '@/core/util/translate';
import { useClock } from './clock';
import EntryDialog, { type DialogDescription } from './EntryDialog';
import { readHouseEntries, type HouseEntry } from './houseEntries';
import type { EntryListDeclaration } from './entryListShape';
import { headerKeys } from './meaningCatalog';
import type { StateValues } from './zoneReading';

import type { WidgetData } from '@iobroker/types-vis-2';

/** What a house type's content works from. */
export interface HouseType {
    /** The entries in entry order. */
    readonly entries: readonly HouseEntry[];
    /** The widget's own Bezeichnung; none without one. */
    readonly name: string | undefined;
    /** The translated type name. */
    readonly typeName: string;
    /**
     * The Kartenkopf's second line.
     *
     * @param summary - The type's summary.
     * @returns The Unterzeile and the summary, joined by „ · “; empty without either.
     */
    readonly secondLine: (summary: string) => string;
    /** The entry open in the entry dialog; none while it is closed. */
    readonly dialogEntry: number | undefined;
    /** Opens an entry in the entry dialog; the element is where the focus returns on closing. */
    readonly openEntry: (entry: number, element: HTMLElement) => void;
    /** The entry dialog, rendered beside the size stages. */
    readonly dialog: ReactElement;
}

/**
 * Reads a house type's entries and keeps its entry dialog.
 *
 * @param declaration - The type's list declaration: how an entry is read and named.
 * @param data - The widget data as the widget reads it.
 * @param values - The host's values map.
 * @param lang - The host language.
 * @param typeNameKey - The translation key of the type name.
 * @param description - The dialog description of the content an entry opens.
 * @returns See {@link HouseType}.
 */
export function useHouseType(
    declaration: EntryListDeclaration,
    data: WidgetData,
    values: StateValues,
    lang: string,
    typeNameKey: string,
    description: DialogDescription,
): HouseType {
    // A Boost's remaining time counts on between two reports: every second while one shows.
    const [counting, setCounting] = useState(false);
    // The entry open in the entry dialog, and the control the focus returns to.
    const [dialogEntry, setDialogEntry] = useState<number | undefined>(undefined);
    const [opener, setOpener] = useState<HTMLElement | null>(null);
    const openEntry = (entry: number, element: HTMLElement): void => {
        setOpener(element);
        setDialogEntry(entry);
    };
    const now = useClock(counting);
    const entries = readHouseEntries(declaration, data, values, { now, lang });
    const anyCounting = entries.some(({ status }) => status.counting);
    if (anyCounting !== counting) {
        setCounting(anyCounting);
    }

    const header = headerKeys();
    const ownName = data[header.name];
    const subLine = data[header.subLine];
    return {
        entries,
        name: typeof ownName === 'string' && ownName ? ownName : undefined,
        typeName: translate(typeNameKey),
        secondLine: summary => [typeof subLine === 'string' ? subLine : '', summary].filter(Boolean).join(' · '),
        dialogEntry,
        openEntry,
        dialog: (
            <EntryDialog
                description={description}
                entry={dialogEntry}
                nameOf={entry => entries.find(one => one.entry === entry)?.name ?? ''}
                inset={data.inhaltsabstand}
                opener={opener}
                onClose={() => setDialogEntry(undefined)}
            />
        ),
    };
}
