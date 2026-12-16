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
}

/** What came of reading a recording; the points oldest first. */
export type Recording =
    { readonly kind: 'read'; readonly points: readonly RecordedPoint[] } | { readonly kind: 'none' | 'failed' };

/** How many records are asked for at most: the newest ones, some days of a value recorded every minute. */
const MOST_RECORDS = 10_000;

/**
 * Reads the recording of a data point.
 *
 * @param connection - The host's connection.
 * @param oid - The data point.
 * @param span - From when to when, ms.
 * @param span.start - Its start; an instance also hands over the last value before it.
 * @param span.end - Its end.
 * @returns The recording.
 */
export async function readRecording(
    connection: RecordingConnection,
    oid: string,
    span: { readonly start: number; readonly end: number },
): Promise<Recording> {
    let records: readonly { ts: number; val: ioBroker.StateValue | null; q?: number }[] | null;
    try {
        records = await createRecordedHistoryFetcher(connection)(oid, instance => ({
            ...windowToOptions(span, { aggregate: 'onchange', count: MOST_RECORDS, instance }),
            q: true,
            returnNewestEntries: true,
        }));
    } catch {
        return { kind: 'failed' };
    }
    if (!records) {
        return { kind: 'none' };
    }
    const points = records
        .filter(({ ts, q }) => ts <= span.end && q !== NOT_YET_REPORTED_QUALITY)
        .sort((a, b) => a.ts - b.ts)
        .map(({ ts, val }): RecordedPoint => ({
            ts,
            value: val === null || typeof val === 'object' ? undefined : val,
        }));
    return { kind: 'read', points };
}
