/**
 * What a widget says aloud once the user's own action has changed something.
 *
 * @module widgets/families/shared/LiveRegion
 * @remarks
 * One polite live region per widget (ADR-0143 Nr. 7). Nothing in it is seen, and nothing is said that merely changed by
 * itself. Each announcement is a new node, so the same text is said again.
 */
import { useContext, type CSSProperties, type ReactElement } from 'react';

import { InMiniDialogContext } from './MiniDialog';

/** Something to say. */
export interface Announcement {
    readonly text: string;
    /** Tells one announcement from the next, also with the same text. */
    readonly count: number;
}

/** Out of sight, still read: the region speaks, it is not seen. */
export const UNSEEN: CSSProperties = {
    position: 'absolute',
    width: 1,
    height: 1,
    margin: -1,
    padding: 0,
    border: 0,
    overflow: 'hidden',
    clip: 'rect(0 0 0 0)',
    whiteSpace: 'nowrap',
};

/** Props of {@link LiveRegion}. */
export interface LiveRegionProps {
    readonly announcement: Announcement | undefined;
}

/**
 * The widget's live region.
 *
 * @param props - Component props, see {@link LiveRegionProps}.
 * @param props.announcement - What it says; nothing while it is missing.
 * @returns The region.
 */
export default function LiveRegion({ announcement }: LiveRegionProps): ReactElement {
    return (
        <div
            aria-live="polite"
            style={UNSEEN}
        >
            {announcement ? <span key={announcement.count}>{announcement.text}</span> : null}
        </div>
    );
}

/**
 * The widget's live region once more inside its Mini-Dialog: a modal dialog hides the rest of the page from
 * assistive technology, the widget's own region with it, so it is said from within. Nothing outside the dialog.
 *
 * @param props - Component props, see {@link LiveRegionProps}.
 * @param props.announcement - What it says.
 * @returns The region in the Mini-Dialog, else nothing.
 */
export function DialogLiveRegion({ announcement }: LiveRegionProps): ReactElement | null {
    return useContext(InMiniDialogContext) ? <LiveRegion announcement={announcement} /> : null;
}
