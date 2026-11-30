/**
 * The Aufzeichnung of a Heizzone's Ist, Soll and valves for the Verlauf (stage-3 spec „Verlauf
 * (Typ)“). The instance is read live from `common.custom`, since recording can be switched on
 * after the pick.
 *
 * @module HeatingHistoryCollectionWidget/useRecordedHistory
 * @remarks
 * Each series reads its history instance live from `common.custom` of its current object — not
 * from the stored `…Object`, since the Aufzeichnung may be switched on after the pick. A data point
 * without one has no Aufzeichnung: it is not fetched (the server would answer from its default
 * instance, which holds nothing of it). The fetch goes through the shared history fetch
 * (`lib/history/historyFetcher`, its timeout included); a failed or timed-out fetch makes the whole
 * Verlauf unreachable until the next fetch. A new fetch runs on a range change, at midnight and
 * every 10 min — the 10-min beat only while the page is visible; a page that turns visible again
 * fetches at once when the last fetch is older. Fetching writes nothing.
 */
import { useEffect, useMemo, useState } from 'react';

import { createHistoryFetcher, pickAutoInstance } from '../lib/history/historyFetcher';
import {
    rangeWindow,
    requestOptions,
    setpointChanges,
    stepMeans,
    valveMeans,
    type HistoryPoint,
    type HistoryRange,
    type RangeWindow,
} from './historySeries';

import type { Connection } from '@iobroker/gui-components';

/** How often the Verlauf fetches anew while visible. */
export const REFETCH_MS = 10 * 60_000;

/** A series of the Verlauf: its points, or `null` without an Aufzeichnung. */
export type RecordedSeries = readonly HistoryPoint[] | null;

/** The bound ids of the Verlauf's series. */
export interface HistoryIds {
    readonly ist: string;
    readonly soll?: string;
    /** The bound valves; empty without a valve. */
    readonly ventile: readonly string[];
}

/** What the fetch holds. */
export type RecordedHistory =
    | { readonly status: 'loading' }
    | { readonly status: 'unreachable' }
    | {
          readonly status: 'ready';
          /** The range fetched; a new range shows the former until its fetch lands. */
          readonly range: HistoryRange;
          readonly win: RangeWindow;
          readonly ist: RecordedSeries;
          /** None while `soll` is unbound. */
          readonly soll?: RecordedSeries;
          /** None without a bound valve; `null` while none of them records. */
          readonly ventil?: RecordedSeries;
      };

/** What a landed fetch holds. */
export type ReadyHistory = Extract<RecordedHistory, { status: 'ready' }>;

/** The history instance a data point records with; `null` without one. */
async function instanceOf(socket: Connection, id: string): Promise<string | null> {
    try {
        return pickAutoInstance(await socket.getObject(id));
    } catch {
        return null;
    }
}

/**
 * Fetches the series once.
 *
 * @param socket - The host's socket.
 * @param ids - The bound ids.
 * @param range - Heute or 7 Tage.
 * @returns The series; rejects when a fetch fails or times out.
 */
async function fetchSeries(socket: Connection, ids: HistoryIds, range: HistoryRange): Promise<ReadyHistory> {
    const win = rangeWindow(range, Date.now());
    const fetchHistory = createHistoryFetcher(socket);
    const recorded = async (id: string, kind: 'mittel' | 'wechsel'): Promise<RecordedSeries> => {
        const instance = id ? await instanceOf(socket, id) : null;
        if (!instance) {
            return null;
        }
        const records = await fetchHistory(id, requestOptions(win, kind, instance));
        return kind === 'mittel' ? stepMeans(records, win) : setpointChanges(records, win);
    };
    const [ist, soll, ...valves] = await Promise.all([
        recorded(ids.ist, 'mittel'),
        ids.soll === undefined ? Promise.resolve(undefined) : recorded(ids.soll, 'wechsel'),
        ...ids.ventile.map(id => recorded(id, 'mittel')),
    ]);
    const recordedValves = valves.filter((points): points is HistoryPoint[] => points !== null);
    return {
        status: 'ready',
        range,
        win,
        ist: ist ?? null,
        ...(soll === undefined ? {} : { soll }),
        ...(ids.ventile.length ? { ventil: recordedValves.length ? valveMeans(recordedValves) : null } : {}),
    };
}

/** Milliseconds until the next local midnight. */
const untilMidnight = (now: number): number => {
    const day = new Date(now);
    return new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1).getTime() - now;
};

/**
 * The Aufzeichnung of the Verlauf's series.
 *
 * @param socket - The host's socket.
 * @param ids - The bound ids.
 * @param range - Heute or 7 Tage.
 * @returns What the last fetch holds; a new fetch keeps the former until it lands.
 */
export function useRecordedHistory(socket: Connection, ids: HistoryIds, range: HistoryRange): RecordedHistory {
    const [history, setHistory] = useState<RecordedHistory>({ status: 'loading' });
    // A beat that asks for a new fetch: midnight, the 10-min beat, the page turning visible.
    const [beat, setBeat] = useState(0);
    const idsKey = JSON.stringify([ids.ist, ids.soll ?? null, ids.ventile]);
    const stableIds = useMemo<HistoryIds>(() => {
        const [ist, soll, ventile] = JSON.parse(idsKey) as [string, string | null, string[]];
        return { ist, ...(soll === null ? {} : { soll }), ventile };
    }, [idsKey]);

    useEffect(() => {
        let current = true;
        const fetchedAt = Date.now();
        fetchSeries(socket, stableIds, range).then(
            result => current && setHistory(result),
            () => current && setHistory({ status: 'unreachable' }),
        );
        const next = (): void => setBeat(n => n + 1);
        const midnight = setTimeout(next, untilMidnight(fetchedAt));
        const interval = setInterval(() => {
            if (!document.hidden) {
                next();
            }
        }, REFETCH_MS);
        const onVisible = (): void => {
            if (!document.hidden && Date.now() - fetchedAt >= REFETCH_MS) {
                next();
            }
        };
        document.addEventListener('visibilitychange', onVisible);
        return (): void => {
            current = false;
            clearTimeout(midnight);
            clearInterval(interval);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, [socket, stableIds, range, beat]);

    return history;
}
