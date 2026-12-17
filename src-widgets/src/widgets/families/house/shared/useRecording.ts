/**
 * The recording of a data point of the house as long as a component needs it.
 *
 * @module widgets/families/house/shared/useRecording
 */
import { useEffect, useState } from 'react';

import { HOUR, MINUTE } from '@/widgets/families/shared/durations';
import { readRecording, type Recording, type RecordingConnection } from './recording';

/** How often it is read again: a history instance may write some minutes late, and a failed read is tried anew. */
const AGAIN_MS = 10 * MINUTE;

/** What is to be read. */
export interface WantedRecording {
    /** The data point; none as long as its recording is not needed. */
    readonly oid: string | undefined;
    /** How many hours back from now. */
    readonly hours: number;
    /** Whether the connection stands: without it nothing is read, what was read stays. */
    readonly current: boolean;
}

/**
 * The recording of the last hours.
 *
 * @param connection - The host's connection.
 * @param wanted - What is to be read.
 * @param wanted.oid - The data point.
 * @param wanted.hours - How many hours back.
 * @param wanted.current - Whether the connection stands.
 * @returns The recording; `undefined` while it is not needed, and until it was read.
 */
export function useRecording(
    connection: RecordingConnection,
    { oid, hours, current }: WantedRecording,
): Recording | undefined {
    const [recording, setRecording] = useState<Recording>();

    useEffect(() => {
        if (!oid) {
            return undefined;
        }
        let active = true;
        const read = async (): Promise<void> => {
            const end = Date.now();
            const next = await readRecording(connection, oid, { start: end - hours * HOUR, end });
            if (active) {
                // What was read before still tells more than a read that failed.
                setRecording(before => (next.kind === 'failed' && before?.kind === 'read' ? before : next));
            }
        };
        let timer: ReturnType<typeof setInterval> | undefined;
        if (current) {
            void read();
            timer = setInterval(() => void read(), AGAIN_MS);
        }
        return () => {
            active = false;
            clearInterval(timer);
        };
    }, [connection, oid, hours, current]);
    // What was read for another data point, or before it was needed again, tells nothing.
    useEffect(() => () => setRecording(undefined), [connection, oid, hours]);

    return oid ? recording : undefined;
}
