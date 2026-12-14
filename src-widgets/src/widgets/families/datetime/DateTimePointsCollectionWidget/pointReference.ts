/**
 * The Bezugspunkt of an entry where it is shown: a moment or a calendar day, once the widget's „now“ and zone are
 * known (ADR-0131).
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/pointReference
 * @remarks
 * A time on the clock of the widget's zone becomes the moment that clock shows it, and a time of day its next
 * occurrence, both by the family's clock of the zone (`widgets/families/datetime/shared/zoneClock`). Pure.
 */
import type { Now } from '@/widgets/families/datetime/shared/now';
import { momentOnClock, nextOccurrence } from '@/widgets/families/datetime/shared/zoneClock';
import type { PointReading } from './pointReading';

/** A day in ms. */
const DAY = 86_400_000;

/** What an entry reads that has a Bezugspunkt. */
export type Reference = Extract<PointReading, { readonly kind: 'moment' | 'day' | 'clock' | 'timeOfDay' }>;

/** A Bezugspunkt as it is counted: a moment in ms, or a calendar day. */
export type Bezugspunkt = { readonly at: number } | { readonly day: number };

/**
 * Whether an entry has a Bezugspunkt.
 *
 * @param reading - What it reads.
 * @returns Whether it has one.
 */
export const hasReference = (reading: PointReading): reading is Reference =>
    reading.kind === 'moment' || reading.kind === 'day' || reading.kind === 'clock' || reading.kind === 'timeOfDay';

/**
 * The Bezugspunkt of an entry at a „now“.
 *
 * @param reference - What the entry reads.
 * @param now - The widget's „now“ and zone.
 * @returns The Bezugspunkt.
 */
export function referenceOf(reference: Reference, now: Now): Bezugspunkt {
    switch (reference.kind) {
        case 'moment':
            return { at: reference.at };
        case 'day':
            return { day: reference.day };
        case 'clock':
            return { at: momentOnClock(reference.day * DAY + reference.time, now.zone) };
        case 'timeOfDay':
            return { at: nextOccurrence(reference.time, now) };
    }
}
