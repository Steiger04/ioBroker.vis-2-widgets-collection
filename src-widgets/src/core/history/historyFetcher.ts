/**
 * Client-side `getHistory` wrapper with a timeout guard and Auto-instance resolution.
 *
 * @module core/history/historyFetcher
 * @remarks
 * ioBroker's `Connection.getHistory(id, options)` returns a `Promise` (NOT callback-based)
 * and has no internal timeout, so a non-responding backend hangs the promise — and `loading` —
 * forever (the "eternal spinner"). This races the real promise against a client-side timer.
 *
 * **Auto instance**: without `instance`, the server picks ONE GLOBAL instance
 * (js-controller: `system.config.defaultHistory` → any storage-type adapter → literal
 * `history.0`) — it never looks at the datapoint, so the chosen instance often has no data for
 * the requested OID. "Auto" here therefore resolves the instance the datapoint itself names:
 * the first history adapter configured on it (`common.custom` — the adapters enabled in the
 * admin's OID settings). Only when the datapoint configures none does the `instance` key stay
 * absent and the server decide. Shared by the ECharts widget body and its editor preview.
 *
 * **Own Aufzeichnung** ({@link createRecordedHistoryFetcher}): the same instance resolution and
 * timeout for a reader that wants nothing but the data point's own recording — a data point that
 * configures no instance is not fetched at all (the heating Verlauf).
 */
import type { Connection } from '@iobroker/gui-components';

/** Client-side timeout (ioBroker does not reliably honor the `timeout` option). */
const HISTORY_FETCH_TIMEOUT_MS = 12_000;

/**
 * Pick the Auto instance from a datapoint object: the first history adapter configured on the
 * datapoint (`common.custom` keys are instance IDs like `sql.0`), or null when none is.
 *
 * @param obj - The datapoint object as returned by `socket.getObject` (may be null/undefined).
 */
export const pickAutoInstance = (obj: unknown): string | null => {
    const custom = (obj as { common?: { custom?: Record<string, unknown> } } | null | undefined)?.common?.custom;
    const first = custom && Object.keys(custom)[0];
    return first || null;
};

/** The part of the host's connection a history is read over. */
export type HistoryConnection = Pick<Connection, 'getObject' | 'getHistory'>;

/** The records a history fetch answers. */
export type HistoryRecords = { ts: number; val: ioBroker.StateValue | null }[];

/**
 * Races a history read against the client-side timeout, logging a failure.
 *
 * @param id - The OID read, for the message and the log.
 * @param options - The request, for the log.
 * @param real - The whole read: every socket call it needs, so the timeout spans them all.
 * @returns The read's result; rejects on its failure or on the timeout.
 */
function raceTimeout<T>(id: string, options: unknown, real: Promise<T>): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`History fetch for "${id}" timed out`)), HISTORY_FETCH_TIMEOUT_MS);
    });
    return Promise.race([real, timeout])
        .catch(err => {
            console.error('[history] getHistory failed:', { id, options, error: err });
            throw err;
        })
        .finally(() => timer && clearTimeout(timer));
}

/**
 * Build a timeout-guarded `getHistory` bound to a socket.
 *
 * @param socket - The raw Connection from the widget context / editor props.
 * @returns `(id, options) => Promise<{ts, val}[]>` that rejects on timeout; resolves the Auto
 * instance per OID (cached for the fetcher's lifetime) before the actual fetch.
 */
export const createHistoryFetcher = (
    socket: HistoryConnection,
): ((id: string, options: ioBroker.GetHistoryOptions) => Promise<HistoryRecords>) => {
    // Auto resolution cache, per fetcher (= per socket): an OID's configured history
    // adapter rarely changes while a fetcher lives. It holds the pending resolution, so
    // concurrent fetches of one OID ask for its object once, too.
    const autoInstances = new Map<string, Promise<string | null>>();
    const resolveAutoInstance = (id: string): Promise<string | null> => {
        let resolved = autoInstances.get(id);
        if (!resolved) {
            resolved = (async (): Promise<string | null> => {
                try {
                    return pickAutoInstance(await socket.getObject(id));
                } catch {
                    return null; // unreadable object → let the server decide
                }
            })();
            autoInstances.set(id, resolved);
        }
        return resolved;
    };

    return (id: string, options: ioBroker.GetHistoryOptions): Promise<HistoryRecords> => {
        // ioBroker does not reliably honor a `timeout` option (it is not part of the typed
        // GetHistoryOptions anyway), so the client-side race below is the real guard — it must
        // span the Auto resolution AND the fetch.
        const real = (async (): Promise<HistoryRecords> => {
            const opts = { ...options };
            if (!opts.instance) {
                const auto = await resolveAutoInstance(id);
                if (auto) {
                    opts.instance = auto;
                }
            }
            return socket.getHistory(id, opts);
        })();
        return raceTimeout(id, options, real);
    };
};

/**
 * Build a timeout-guarded fetch of a data point's own Aufzeichnung, bound to a socket: the history
 * instance its object names (`common.custom`, read live — the Aufzeichnung may be switched on after
 * the widget was set up), then the history from that instance. Unlike {@link createHistoryFetcher}
 * a data point that names none is not fetched: the server would answer from its global default
 * instance, which holds nothing of it.
 *
 * @param socket - The raw Connection from the widget context.
 * @returns `(id, optionsAt) => Promise<records | null>`: `null` when the object names no instance
 *   (or cannot be read); rejects on a failed fetch or when the object read and the fetch together
 *   outlast the timeout.
 */
export const createRecordedHistoryFetcher =
    (socket: HistoryConnection) =>
    (id: string, optionsAt: (instance: string) => ioBroker.GetHistoryOptions): Promise<HistoryRecords | null> => {
        const real = (async (): Promise<HistoryRecords | null> => {
            let instance: string | null;
            try {
                instance = pickAutoInstance(await socket.getObject(id));
            } catch {
                instance = null;
            }
            return instance ? socket.getHistory(id, optionsAt(instance)) : null;
        })();
        return raceTimeout(id, 'own recording', real);
    };
