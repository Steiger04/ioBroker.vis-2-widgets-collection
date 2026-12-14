/**
 * The parts of the Zeitraum that read the minute (ADR-0129, Nachtrag 2026-12-08 no. 1): the usual second part of the
 * Lagezeile — what is left, how far ahead — and the bar with its Jetzt-Marke. Above them only what changes at a
 * threshold is read, so a new minute draws these and nothing else; each of them draws again only when what it shows
 * changes.
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/PeriodMinute
 */
import type { ReactElement } from 'react';

import { MINUTE } from '@/widgets/families/datetime/shared/durations';
import { useNowReading, type Now } from '@/widgets/families/datetime/shared/now';
import { barGeometry, type BarGeometry } from './barGeometry';
import PeriodBar from './PeriodBar';
import type { Art, PeriodEnd, PeriodLage } from './periodLage';
import { lagezeileSecond, type PeriodTextSettings } from './periodTexts';

/** What the parts that read the minute are drawn from: the Zeitraum as it reads and its Lage. */
export interface MinuteInput {
    /** The Art; none for one this version does not know. */
    readonly art: Art | undefined;
    readonly von: PeriodEnd;
    readonly bis: PeriodEnd;
    /** The Wochentage of Tageszeiten; none: every day. */
    readonly weekdays?: readonly number[];
    readonly lage: PeriodLage;
    readonly settings: PeriodTextSettings;
}

/**
 * The widget's „now“ at the start of its minute: the Zeitraum shows minutes, never seconds.
 *
 * @param now - The widget's „now“ as a reading gives it.
 * @returns It at the start of its minute.
 */
export const onTheMinute = (now: Now): Now => ({ at: Math.floor(now.at / MINUTE) * MINUTE, zone: now.zone });

/** The second part as shown and as read aloud. */
interface Second {
    readonly text: string;
    readonly said: string;
}

const sameSecond = (a: Second, b: Second): boolean => a.text === b.text && a.said === b.said;

/**
 * The usual second part of the Lagezeile, read on every beat and drawn again only when its words change.
 *
 * @param props - Component props.
 * @param props.input - What it is written from.
 * @param props.children - Draws it in its line, from its text and what a screen reader reads.
 * @returns The line.
 */
export function LageSecond({
    input,
    children,
}: {
    readonly input: MinuteInput;
    readonly children: (text: string, said: string) => ReactElement;
}): ReactElement {
    const { lage, settings } = input;
    const second = useNowReading((now): Second => {
        const minute = { ...input, now: now && onTheMinute(now) };
        return {
            text: lagezeileSecond(lage, minute, settings),
            said: lagezeileSecond(lage, minute, settings, true),
        };
    }, sameSecond);
    return children(second.text, second.said);
}

/** Whether two bars have their parts in the same places. */
const sameGeometry = (a: BarGeometry, b: BarGeometry): boolean => JSON.stringify(a) === JSON.stringify(b);

/**
 * The bar, read on every beat: drawn again only when where its parts lie changes — on the shared change of the minute
 * at most.
 *
 * @param props - Component props.
 * @param props.input - What it is drawn from.
 * @param props.scale - The Maßstab of the plan.
 * @returns The bar.
 */
export function MinuteBar({ input, scale }: { readonly input: MinuteInput; readonly scale: number }): ReactElement {
    const { art, von, bis, lage } = input;
    const geometry = useNowReading(
        now => barGeometry({ art: art ?? 'kalendertage', von, bis, lage, now: now && onTheMinute(now) }),
        sameGeometry,
    );
    return (
        <PeriodBar
            geometry={geometry}
            scale={scale}
        />
    );
}
