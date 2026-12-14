/**
 * Which rows of the Zeitpunkte show at a „now“, and in which order (ADR-0131).
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/pointOrder
 * @remarks
 * A row whose condition does not hold, or that hides once it is over or while it is empty, does not show; the others
 * move up, its place stays at the end (the plan counts every entry set up). By time (`zeit`) the rows ahead of now
 * stand first, the next on top — a calendar day at the start of its day, ahead until it has ended —, then those behind
 * now, the latest on top — a Termin of a list that is running by its beginning —, a Restdauer run out without a moment
 * last among them; last of all the rows without a
 * Bezugspunkt (empty, unreadable, missing, loading, without a data point, or without the zone it needs), in the order
 * of the list. A tie keeps the
 * order of the list. The order reads „now“ by the minute. Pure.
 */
import { MINUTE } from '@/widgets/families/datetime/shared/durations';
import type { Reported } from '@/widgets/families/datetime/shared/missing';
import type { Moment } from '@/widgets/families/datetime/shared/now';
import type { PointsData } from './pointsFields';
import { courseAt, hidesAt } from './pointCourse';
import { currentPoint } from './pointAppointment';
import { hasReference } from './pointReference';
import type { PointRow } from './pointRows';

/** Where a row stands by time: its group (ahead, behind, without a Bezugspunkt) and its place in it. */
type Place = readonly [group: number, key: number];

/**
 * Where a row stands by time at a „now“ by the minute.
 *
 * @param row - The row.
 * @param row.reading - What its entry reads.
 * @param row.settings - Its settings.
 * @param now - The widget's time at the start of its minute and its zone.
 * @returns Its group and place.
 */
function placeOf({ reading: read, settings }: PointRow, now: Reported<Moment>): Place {
    const { reading } = currentPoint(read, now);
    if (reading?.kind === 'fertig') {
        return [1, Infinity];
    }
    if (reading?.kind === 'laeuft') {
        return [1, -reading.since];
    }
    if (!now || !reading || !hasReference(reading)) {
        return [2, 0];
    }
    const course = courseAt(reading, { ...settings, aufloesung: 'auto' }, now);
    if (!course) {
        return [2, 0];
    }
    return course.ahead ? [0, course.at] : [1, -course.at];
}

/**
 * The entries whose rows show at a „now“, in the order they stand.
 *
 * @param rows - The rows in the order of the editor.
 * @param order - The order of the widget.
 * @param now - The widget's time at the start of its second and its zone.
 * @returns Their numbers.
 */
export function shownEntries(
    rows: readonly PointRow[],
    order: PointsData['reihenfolge'],
    now: Reported<Moment>,
): number[] {
    const shown = rows.filter(row => row.met && !hidesAt(row.reading, row.settings, now));
    if (order === 'zeit') {
        const byMinute = now && { at: Math.floor(now.at / MINUTE) * MINUTE, zone: now.zone };
        const places = new Map(shown.map(row => [row, placeOf(row, byMinute)]));
        // Sorting is stable: a tie keeps the order of the list.
        shown.sort((a, b) => {
            const [groupA, keyA] = places.get(a)!;
            const [groupB, keyB] = places.get(b)!;
            return groupA - groupB || (keyA === keyB ? 0 : keyA < keyB ? -1 : 1);
        });
    }
    return shown.map(({ entry }) => entry);
}
