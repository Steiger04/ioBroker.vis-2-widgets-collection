/**
 * What a data point of the house recorded: its changes in a span of time, from the history instance it names itself.
 *
 * @module widgets/families/house/shared/recording
 * @remarks
 * Three answers stay apart: the data point is not recorded (`none`), its recording could not be read or did not
 * answer in time (`failed`), or it was read — whatever it holds. Reads only. No React.
 */
import { createRecordedHistoryFetcher, type HistoryConnection } from '@/core/history/historyFetcher';
import { windowToOptions } from '@/core/history/historyOptions';
import { NOT_YET_REPORTED_QUALITY } from '@/widgets/families/shared/dataPointReading';
import type { DeviceValue } from '@/widgets/families/shared/valueMapping';

/** The part of the host's connection a recording is read over. */
export type RecordingConnection = HistoryConnection;

/** From when on a data point had a value; without one it said nothing then. */
export interface RecordedPoint {
    readonly ts: number;
    readonly value: DeviceValue | undefined;
    /** Whether somebody told the device so and it had not confirmed it (`ack`). */
    readonly command?: true;
}

/** What came of reading a recording; the points oldest first. */
export type Recording =
    { readonly kind: 'read'; readonly points: readonly RecordedPoint[] } | { readonly kind: 'none' | 'failed' };

/** How many records are asked for at most: the newest ones, some days of a value recorded every minute. */
const MOST_RECORDS = 10_000;

/** How many records before the span are asked for: a command and what the device confirmed before it. */
const RECORDS_BEFORE = 5;

/** A record as the host hands it over; `q` and `ack` are asked for. */
interface HistoryRecord {
    readonly ts: number;
    readonly val: ioBroker.StateValue | null;
    readonly q?: number;
    readonly ack?: boolean;
}

/**
 * Reads the recording of a data point.
 *
 * @remarks
 * An instance hands over the last value before the span, but not every one at every age: `history` looks no further
 * back than the day the span starts in. Where none came, it is asked for once more, whatever its age.
 * @param connection - The host's connection.
 * @param oid - The data point.
 * @param span - From when to when, ms.
 * @param span.start - Its start; the last value before it is handed over as well.
 * @param span.end - Its end.
 * @returns The recording.
 */
export async function readRecording(
    connection: RecordingConnection,
    oid: string,
    span: { readonly start: number; readonly end: number },
): Promise<Recording> {
    let object: Promise<ioBroker.Object | null | undefined> | undefined;
    const fetchRecorded = createRecordedHistoryFetcher({
        getObject: (id: string) => (object ??= connection.getObject(id)),
        getHistory: (id: string, options: ioBroker.GetHistoryOptions) => connection.getHistory(id, options),
    } as RecordingConnection);
    const asked = { q: true, ack: true, returnNewestEntries: true } as const;
    let records: readonly HistoryRecord[] | null;
    try {
        records = await fetchRecorded(oid, instance => ({
            ...windowToOptions(span, { aggregate: 'onchange', count: MOST_RECORDS, instance }),
            ...asked,
        }));
        // Without a readable object nobody knows whether it is recorded.
        await object;
        if (records && !records.some(({ ts }) => ts <= span.start)) {
            const before = await fetchRecorded(oid, instance => ({
                end: span.start,
                count: RECORDS_BEFORE,
                aggregate: 'none',
                instance,
                ...asked,
            }));
            records = [...(before ?? []).filter(({ ts }) => ts <= span.start), ...records];
        }
    } catch {
        return { kind: 'failed' };
    }
    if (!records) {
        return { kind: 'none' };
    }
    const points = records
        .filter(({ ts }) => ts <= span.end)
        .sort((a, b) => a.ts - b.ts)
        .map(({ ts, val, q, ack }): RecordedPoint => ({
            ts,
            value: val === null || typeof val === 'object' || q === NOT_YET_REPORTED_QUALITY ? undefined : val,
            ...(ack === false ? { command: true } : {}),
        }));
    return { kind: 'read', points };
}
