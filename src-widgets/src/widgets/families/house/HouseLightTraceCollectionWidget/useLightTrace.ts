/**
 * The lanes of the last 24 hours as long as the widget is there.
 *
 * @module widgets/families/house/HouseLightTraceCollectionWidget/useLightTrace
 */
import { useEffect, useMemo, useRef, useState } from 'react';

import { useHouse } from '@/widgets/families/house/shared/House';
import type { RecordingConnection } from '@/widgets/families/house/shared/recording';
import { DAY, SECOND } from '@/widgets/families/shared/durations';
import { useNow } from '@/widgets/families/shared/now';
import { followTrace, type HouseTrace, type TraceKnown } from './houseTrace';
import { lanesOf, type Lane, type Span } from './lightTrace';

/** The last 24 hours of the house. */
export interface LightTrace {
    readonly span: Span;
    /** The zone of the device. */
    readonly zone: string;
    readonly lanes: readonly Lane[];
    /** Whether the device list has gaps: then they are not all there is. */
    readonly incomplete: boolean;
}

/**
 * The lanes of the house around the calling part; the span goes on with the clock and with every report.
 *
 * @param connection - The host's connection.
 * @returns The lanes; `undefined` while the house is read, and without one.
 */
export function useLightTrace(connection: RecordingConnection): LightTrace | undefined {
    const house = useHouse();
    const { list, situation } = house.kind === 'list' ? house : {};
    const now = useNow('minute');
    const [trace, setTrace] = useState<TraceKnown>();
    const followed = useRef<HouseTrace | null>(null);

    useEffect(() => {
        const started = followTrace(connection, setTrace);
        followed.current = started;
        return () => {
            followed.current = null;
            started.stop();
        };
    }, [connection]);
    useEffect(() => {
        if (situation) {
            followed.current?.take(situation.devices, situation.current);
        }
    }, [connection, situation]);

    const rooms = list?.rooms;
    const incomplete = !!situation?.incomplete;
    const zone = now?.zone;
    // The clock is read by the minute; what was reported within it lies in the span as well.
    const end = now && trace && Math.max(now.at, trace.at + SECOND);
    return useMemo(() => {
        if (!rooms || !trace || !end || !zone) {
            return undefined;
        }
        const span = { start: end - DAY, end };
        return { span, zone, incomplete, lanes: lanesOf(rooms, trace.known, span) };
    }, [rooms, incomplete, trace, end, zone]);
}
