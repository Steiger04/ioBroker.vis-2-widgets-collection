/**
 * The rows of a Zeitpunkte widget: each entry with its effective name and what it has to show.
 *
 * @module DateTimePointsCollectionWidget/pointRows
 * @remarks
 * Read once above the size stages, so a part drawn later — in the Mini-Dialog — never waits again
 * (`lib/datetime/missing`). An entry without a data point is set up without a source: „–“ at once, nothing to wait
 * for. An entry waits for its state for itself; a new data point waits anew. Its Gesamtdauer waits for nothing:
 * while it has no readable value, the place of the Fortschritt stays empty. The rows stay the same objects while
 * data, values and waiting do: the beat never reaches them.
 */
import { useMemo } from 'react';

import { useReportedEach, type Reported } from '../lib/datetime/missing';
import { pointEntryOf, pointsCountOf, type PointEntry, type PointsData } from '../lib/datetime/pointsFields';
import { translate } from '../lib/translate';
import { readPoint, type PointReading, type PointState } from './pointReading';

/** A row as it is shown. */
export interface PointRow {
    /** The entry's number in the editor: it never moves. */
    readonly entry: number;
    /** The effective name: `bezeichnung{n}`, empty „Eintrag n“. */
    readonly name: string;
    /** What it has to show; `undefined` while its state loads, `null` once it is missing. */
    readonly reading: Reported<PointReading>;
    /** Whether it has a place for a Fortschritt: a Restdauer with a Gesamtdauer set up, readable or not. */
    readonly progress: boolean;
}

/**
 * Whether an entry has a place for a Fortschritt, by its settings alone.
 *
 * @param entry - The entry.
 * @returns Whether it is a Restdauer with a Gesamtdauer set up.
 */
export const hasProgress = (entry: PointEntry): boolean => entry.deutung === 'restdauer' && !!entry.gesamtdauer;

/** The fields of a state an entry may read. */
const STATE_FIELDS = ['val', 'ts', 'lc', 'c'] as const;

/**
 * The state of a data point as the host holds it, once the host has reported it.
 *
 * @param id - The id of the data point.
 * @param values - The host's values (`<id>.<field>`).
 * @returns Its fields, or `undefined` while nothing of it has come.
 */
function stateOf(id: string, values: object): PointState | undefined {
    const held = values as Readonly<Record<string, unknown>>;
    const state = Object.fromEntries(STATE_FIELDS.map(field => [field, held[`${id}.${field}`]]));
    return Object.values(state).every(value => value === undefined) ? undefined : state;
}

/**
 * The rows of a widget.
 *
 * @param data - Its data as it reads them.
 * @param values - The host's values of its states.
 * @returns The rows in the order of the editor.
 */
export function usePointRows(data: PointsData, values: object): PointRow[] {
    const entries = useMemo<PointEntry[]>(
        () => Array.from({ length: pointsCountOf(data) }, (_entry, index) => pointEntryOf(data, index + 1)),
        [data],
    );
    const states = entries.map(({ datenpunkt }) => (datenpunkt ? stateOf(datenpunkt, values) : undefined));
    const reported = useReportedEach(
        entries.flatMap(({ datenpunkt }, index) =>
            datenpunkt ? [[`${index + 1} ${datenpunkt}`, states[index]] as const] : [],
        ),
    );
    const totals = entries.map(({ gesamtdauer }) =>
        gesamtdauer ? (values as Readonly<Record<string, unknown>>)[`${gesamtdauer}.val`] : undefined,
    );
    // One key for every state read (loading apart from missing): the rows change only when something they read does.
    const key = JSON.stringify([reported.map(state => state ?? String(state)), totals]);
    return useMemo(() => {
        let awaited = 0;
        return entries.map((entry, index): PointRow => {
            const name = entry.bezeichnung?.trim()
                ? entry.bezeichnung
                : translate('datetime_eintrag_n', String(index + 1));
            const progress = hasProgress(entry);
            if (!entry.datenpunkt) {
                return { entry: index + 1, name, reading: { kind: 'ohneQuelle' }, progress };
            }
            const state = reported[awaited++];
            return { entry: index + 1, name, reading: state && readPoint(entry, state, totals[index]), progress };
        });
        // `key` stands for what `reported` and `totals` hold.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [entries, key]);
}
