/**
 * What describes the button over the Tagesblick: the time and the date.
 *
 * @module DateTimeDayViewCollectionWidget/TapDescription
 */
import { useRef, useState, useSyncExternalStore, type ReactElement } from 'react';

import { useNow } from '../lib/datetime/now';
import { spokenDate, spokenTime } from '../lib/datetime/timeAndDate';
import type { DayViewSettings } from './dayViewPart';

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
 * @param props.settings - The settings.
 * @returns The text.
 */
export default function TapDescription({ settings }: { readonly settings: DayViewSettings }): ReactElement {
    const place = useRef<HTMLSpanElement>(null);
    const now = useNow('minute');
    const isFocused = useSyncExternalStore(onFocusMove, () => {
        const description = place.current?.parentElement?.id;
        return !!description && document.activeElement?.getAttribute('aria-describedby') === description;
    });
    const hasDate = settings.data.datumZeigen !== false;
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
