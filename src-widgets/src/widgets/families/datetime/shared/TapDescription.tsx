/**
 * What describes the button over a widget of the family that opens its Mini-Dialog: the time and the date.
 *
 * @module widgets/families/datetime/shared/TapDescription
 */
import { useRef, useState, useSyncExternalStore, type ReactElement } from 'react';

import { useNow } from '@/widgets/families/shared/now';
import { spokenDate, spokenTime, type TimeAndDateSettings } from './timeAndDate';

/** Tells whenever the focus moves on the page. */
function onFocusMove(listener: () => void): () => void {
    document.addEventListener('focusin', listener);
    document.addEventListener('focusout', listener);
    return () => {
        document.removeEventListener('focusin', listener);
        document.removeEventListener('focusout', listener);
    };
}

/**
 * The time and the date, as long as they are set up. While the button has the focus they stand still: a screen reader
 * speaks of itself when the description of what is focused changes.
 *
 * @param props - Component props.
 * @param props.settings - The settings, read through the Lese-Naht: the date only while it is set up.
 * @returns The text.
 */
export default function TapDescription({ settings }: { readonly settings: TimeAndDateSettings }): ReactElement {
    const place = useRef<HTMLSpanElement>(null);
    const now = useNow('minute');
    const isFocused = useSyncExternalStore(onFocusMove, () => {
        const description = place.current?.parentElement?.id;
        return !!description && document.activeElement?.getAttribute('aria-describedby') === description;
    });
    const hasDate = settings.data.datumZeigen;
    const current =
        now === undefined
            ? ''
            : [spokenTime(now, settings), now && hasDate && spokenDate(now, settings.lang)].filter(Boolean).join(', ');
    const [said, setSaid] = useState(current);
    if (!isFocused && said !== current) {
        setSaid(current);
    }
    return <span ref={place}>{said}</span>;
}
