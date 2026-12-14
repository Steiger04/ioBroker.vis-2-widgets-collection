/**
 * The entry dialog of the heating family (ADR-0122 Nr. 7, 10, Nachtrag 2026-11-28, K6): a house
 * type opens the content of one of its entries in the Mini-Dialog, knowing nothing of its sizes.
 *
 * @module widgets/families/heating/shared/EntryDialog
 * @remarks
 * A content carries its {@link DialogDescription} beside itself — its dialog size, its type
 * name and itself as a component taking the entry number —, so its size stands at one place (the
 * Raumthermostat-Inhalt's own Mini-Dialog reads it there as well). The opener hands over only that
 * description, the entry number, its own Inhaltsabstand and the entry the focus returns to.
 *
 * The dialog is the family's `MiniDialog`, unchanged (ADR-0122 Nachtrag K1): titled with the
 * content's translated type name, labelled with the entry's name as card and list show it (the
 * opener's name of the entry — the Servicemeldungen' Gerätebefund —, else `entryName`: its
 * Bezeichnung, else „Heizzone n“). The content reads the opening widget's data through the collection context, which travels
 * into the portal: the numbered binding of its entry, the widget values unnumbered. Opened from a
 * house type's own Mini-Dialog it lies over it — MUI stacks the focus trap and Escape, so Escape
 * closes only the upper one; nothing here needs to know. There are at most two levels: inside a
 * dialog the size-stage module draws no tile and opens no dialog (`InMiniDialogContext`), so the
 * content opens nothing further.
 */
import { useTheme } from '@mui/material';
import { useContext, useEffect, useRef, useState, type ComponentType, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import { translate } from '@/core/util/translate';
import { entryName } from './entryName';
import MiniDialog from '@/widgets/families/shared/MiniDialog';
import { contentInsetPx } from '@/widgets/families/shared/SizeStages';
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';

import type { WidgetData } from '@iobroker/types-vis-2';

/** What a content says about itself for a dialog: its size, its type name and itself. */
export interface DialogDescription {
    /**
     * The content's Mini-Dialog size: the dialog's size within the screen (ADR-0122 Nr. 7), from the
     * type's Start-Anordnung (`widgets/families/shared/startArrangement`).
     */
    size: MeasuredBox;
    /** The translation key of the content's type name: the dialog's title. */
    typeName: string;
    /** The content, reading the binding of the entry it is given. */
    Content: ComponentType<{ entry?: number }>;
}

/** Props of {@link EntryDialog}. */
export interface EntryDialogProps {
    /** The description of the content the dialog shows. */
    description: DialogDescription;
    /** The open entry's number; none closes the dialog. */
    entry: number | undefined;
    /**
     * The entry's name as its list shows it: the dialog's label. Where left out, `entryName` — its
     * Bezeichnung, else „Heizzone n“.
     */
    nameOf?: (entry: number) => string;
    /** The opening widget's stored Inhaltsabstand (spacing units), kept around the content. */
    inset: unknown;
    /** The entry the focus returns to on closing. */
    opener: HTMLElement | null;
    /** Closes the dialog (close button, Escape, backdrop). */
    onClose: () => void;
}

/**
 * The entry dialog.
 *
 * @param props - Component props, see {@link EntryDialogProps}.
 * @param props.description - The content's dialog description.
 * @param props.entry - The open entry's number; none closes the dialog.
 * @param props.nameOf - The entry's name as its list shows it.
 * @param props.inset - The opening widget's stored Inhaltsabstand.
 * @param props.opener - The entry the focus returns to.
 * @param props.onClose - Closes the dialog.
 * @returns The dialog.
 */
export default function EntryDialog({
    description,
    entry,
    nameOf,
    inset,
    opener,
    onClose,
}: EntryDialogProps): ReactElement {
    const {
        widget: { data },
    } = useContext(CollectionContext);
    const theme = useTheme();
    const open = entry !== undefined;
    // The last open entry stays shown while the dialog closes (its exit transition).
    const [shown, setShown] = useState(entry);
    if (open && entry !== shown) {
        setShown(entry);
    }

    // Closing returns the focus to the entry — after the dialog's focus trap has let go, also when
    // the entry was tapped without taking the focus (the dialog opens with `disableRestoreFocus`).
    const wasOpen = useRef(false);
    useEffect(() => {
        if (wasOpen.current && !open) {
            opener?.focus();
        }
        wasOpen.current = open;
    }, [open, opener]);

    const typeName = translate(description.typeName);
    const { Content } = description;

    return (
        <MiniDialog
            open={open}
            onClose={onClose}
            title={typeName}
            label={shown === undefined ? typeName : (nameOf?.(shown) ?? entryName(data as WidgetData, shown))}
            size={description.size}
            inset={contentInsetPx(theme, inset)}
        >
            {shown === undefined ? null : <Content entry={shown} />}
        </MiniDialog>
    );
}
