/**
 * The history fetch of a faked socket: `getHistory(id, options)` over fixed records, as a history
 * instance answers it (stage-3 spec Testing Decisions).
 *
 * @module testing/historyRecords
 * @remarks
 * It answers the records of the id between `start` and `end` plus, as a history instance does by
 * default (`removeBorderValues` unset), the last record before the window and the first after it.
 * It does not aggregate: the caller's Verdichtung bins what it gets. Like the history adapter it
 * answers a record's quality `q` and its `ack` only when the request asks for them. Every call is
 * recorded with its id and options; an id listed as hanging never answers (a backend that does not
 * respond).
 */

/** A recorded value. */
export interface RecordedValue {
    readonly ts: number;
    readonly val: ioBroker.StateValue | null;
    /** The quality it was recorded with; none counts as good (0). */
    readonly q?: number;
    /** Whether the device had confirmed it; left out counts as confirmed. */
    readonly ack?: boolean;
}

/** One call of the fake. */
export interface HistoryCall {
    readonly id: string;
    readonly options: ioBroker.GetHistoryOptions;
}

/** The fake `getHistory` with its calls. */
export interface HistoryOver {
    readonly getHistory: (id: string, options: ioBroker.GetHistoryOptions) => Promise<RecordedValue[]>;
    readonly calls: HistoryCall[];
}

/**
 * The history fetch over `records`.
 *
 * @param records - The recorded values per id (any order).
 * @param hanging - Ids whose fetch never answers.
 * @returns The fake and its call log.
 */
export function historyOver(
    records: Readonly<Record<string, readonly RecordedValue[]>>,
    hanging: readonly string[] = [],
): HistoryOver {
    const calls: HistoryCall[] = [];
    return {
        calls,
        getHistory: (id, options) => {
            calls.push({ id, options });
            if (hanging.includes(id)) {
                return new Promise(() => undefined);
            }
            const start = options.start ?? -Infinity;
            const end = options.end ?? Infinity;
            const sorted = [...(records[id] ?? [])].sort((a, b) => a.ts - b.ts);
            const before = sorted.filter(({ ts }) => ts < start).at(-1);
            const after = sorted.find(({ ts }) => ts > end);
            const inside = sorted.filter(({ ts }) => ts >= start && ts <= end);
            const answered = [...(before ? [before] : []), ...inside, ...(after ? [after] : [])];
            return Promise.resolve(
                answered.map(({ ts, val, q, ack }) => ({
                    ts,
                    val,
                    ...(options.q ? { q: q ?? 0 } : {}),
                    ...(options.ack ? { ack: ack ?? true } : {}),
                })),
            );
        },
    };
}
