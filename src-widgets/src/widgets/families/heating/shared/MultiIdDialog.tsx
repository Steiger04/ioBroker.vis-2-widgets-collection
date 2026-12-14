/**
 * The ID dialog of a multi-pick in the attribute panel: several ids at once, handed on in natural
 * id order (ADR-0121 Nachtrag 2026-11-28 — the host's id field has no multi-select).
 *
 * @module widgets/families/heating/shared/MultiIdDialog
 * @remarks
 * gui-components' `SelectID` with `multiSelect` (the dialog form of the ObjectBrowser, as the host's
 * id field and the ECharts `OidPicker` open it). It shows states only and filters them by the
 * value types the caller's pick accepts — the same `common.type` filter the host's id field of that
 * Bedeutung sets (`createIdField`), no role filter: a device without standard roles stays bindable.
 * What the ids become is the caller's: the list editor turns them into prefilled entries, the
 * circuit list into circuits without prefill. The dialog renders itself (own OK/Cancel); the
 * caller mounts it while open.
 */
import { SelectID, type Connection } from '@iobroker/gui-components';
import type React from 'react';

import { oidTypeFilter } from '@/core/state/allowedOidTypes';
import { naturalIdOrder } from './naturalIdOrder';

import type { AllowedType } from '@/core/state/allowedOidTypes';
import type { VisTheme } from '@iobroker/types-vis-2';

/** The props of {@link MultiIdDialog}. */
export interface MultiIdDialogProps {
    /** The vis-2 connection the ObjectBrowser reads through. */
    readonly socket: Connection;
    /** The vis-2 host theme (the attribute panel's theme). */
    readonly theme: VisTheme;
    /** The value types a picked state may have. */
    readonly types: readonly AllowedType[];
    /** The translated dialog title while nothing is selected. */
    readonly title: string;
    /** Called on OK with at least one id: each once, in natural id order. */
    readonly onPick: (ids: string[]) => void;
    /** Called when the dialog closes — after `onPick` on OK, alone on Cancel. */
    readonly onClose: () => void;
}

/**
 * Renders the multi-select ID dialog.
 *
 * @param props - See {@link MultiIdDialogProps}.
 * @param props.socket - The vis-2 connection.
 * @param props.theme - The vis-2 host theme.
 * @param props.types - The value types a picked state may have.
 * @param props.title - The translated dialog title.
 * @param props.onPick - Takes the picked ids in natural order.
 * @param props.onClose - Called when the dialog closes.
 * @returns The dialog.
 */
export default function MultiIdDialog({
    socket,
    theme,
    types,
    title,
    onPick,
    onClose,
}: MultiIdDialogProps): React.JSX.Element {
    return (
        <SelectID
            imagePrefix="../"
            socket={socket}
            theme={theme}
            title={title}
            multiSelect
            selected={[]}
            customFilter={oidTypeFilter(types)}
            onOk={selected => {
                const ids = naturalIdOrder(Array.isArray(selected) ? selected : selected ? [selected] : []);
                if (ids.length > 0) {
                    onPick(ids);
                }
            }}
            onClose={onClose}
        />
    );
}
