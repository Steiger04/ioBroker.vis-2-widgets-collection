/**
 * Where the parts of the Zeitraum's bar lie (ADR-0138 Nr. 1, 10): each as a share of the bar's width.
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/barGeometry
 * @remarks
 * Kalendertage and Zeitpunkte lie in a window of a quarter of their length before and after them, so the Zeitraum
 * takes the middle two thirds; Tageszeiten on an axis of 24 hours on the clock, over midnight in two parts. The now
 * mark lies where now is; outside the window it sits at the edge. While the Zeitraum runs, its part up to now is
 * the elapsed one. Without a known now there is no mark and nothing elapsed; while the Zeitraum is not valid there
 * is no Zeitraum on the bar. Pure.
 */
import { DAY } from '@/widgets/families/datetime/shared/durations';
import type { Reported } from '@/widgets/families/datetime/shared/missing';
import type { Now } from '@/widgets/families/datetime/shared/now';
import { clockAt } from '@/widgets/families/datetime/shared/zoneClock';
import { periodValidity, spanOf, type Art, type PeriodEnd, type PeriodLage } from './periodLage';

/** A stretch of the bar, from and to as shares of its width. */
export interface BarPart {
    readonly from: number;
    readonly to: number;
}

/** The bar of a Zeitraum. */
export interface BarGeometry {
    /** The Zeitraum: one part, or two over midnight. */
    readonly parts: readonly BarPart[];
    /** What of it lies behind now while it runs. */
    readonly elapsed: readonly BarPart[];
    /** The now mark: where it lies, and whether now lies outside the window (then at the edge). */
    readonly mark?: { readonly at: number; readonly outside: boolean };
}

/** No Zeitraum on the bar. */
const EMPTY: BarGeometry = { parts: [], elapsed: [] };

/** The parts of a stretch on the 24-hour axis that may run over midnight, without empty ones. */
const aroundMidnight = (from: number, to: number): BarPart[] =>
    (to > from
        ? [{ from, to }]
        : [
              { from, to: 1 },
              { from: 0, to },
          ]
    ).filter(part => part.to > part.from);

/** What the bar is drawn from. */
export interface BarInput {
    readonly art: Art;
    readonly von: PeriodEnd;
    readonly bis: PeriodEnd;
    readonly lage: PeriodLage;
    /** The widget's „now“: none while it is awaited, `null` once it is missing. */
    readonly now: Reported<Now>;
}

/**
 * The bar of a Zeitraum.
 *
 * @param input - Art, Von, Bis, Lage and „now“.
 * @param input.art - The Art.
 * @param input.von - Von as it reads.
 * @param input.bis - Bis as it reads.
 * @param input.lage - The Lage: while it runs, a part is elapsed.
 * @param input.now - The widget's „now“.
 * @returns Where its parts lie.
 */
export function barGeometry({ art, von, bis, lage, now }: BarInput): BarGeometry {
    if (periodValidity(art, von, bis).kind !== 'gueltig') {
        return EMPTY;
    }
    const running = lage.kind === 'laeuft';
    if (von.kind === 'time' && bis.kind === 'time') {
        const from = von.time / DAY;
        const parts = aroundMidnight(from, bis.time / DAY);
        if (!now) {
            return { parts, elapsed: [] };
        }
        const at = (((clockAt(now.at, now.zone) % DAY) + DAY) % DAY) / DAY;
        return { parts, elapsed: running ? aroundMidnight(from, at) : [], mark: { at, outside: false } };
    }
    // Without the zone the window still shows the Zeitraum in its proportions.
    const span = spanOf(von, bis, now ? now.zone : 'UTC');
    if (!span) {
        return EMPTY;
    }
    const length = span.end - span.start;
    const parts = [{ from: 1 / 6, to: 5 / 6 }];
    if (!now) {
        return { parts, elapsed: [] };
    }
    const place = (now.at - (span.start - length / 4)) / (1.5 * length);
    const at = Math.min(1, Math.max(0, place));
    return {
        parts,
        elapsed: running ? [{ from: 1 / 6, to: at }] : [],
        mark: { at, outside: place < 0 || place > 1 },
    };
}
