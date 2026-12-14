/**
 * The rows of a Zeitpunkte widget: each entry with its effective name and what it has to show.
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/pointRows
 * @remarks
 * Read once above the size stages, so a part drawn later — in the Mini-Dialog — never waits again
 * (`widgets/families/datetime/shared/missing`). An entry without a data point is set up without a source: „–“ at once, nothing to wait
 * for. An entry waits for its state for itself; a new data point waits anew. Its Gesamtdauer waits for nothing:
 * while it has no readable value, the place of the Fortschritt stays empty. The rows stay the same objects while
 * data, values and waiting do: the beat never reaches them.
 */
import { useMemo } from 'react';

import { DAY, HOUR, MINUTE } from '@/widgets/families/datetime/shared/durations';
import { useReportedEach, type Reported } from '@/widgets/families/datetime/shared/missing';
import { pointEntryOf, pointsCountOf, type PointEntry, type PointsData } from './pointsFields';
import { translate } from '@/core/util/translate';
import type { PointSettings } from './pointCourse';
import { readPoint, searchWordOf, type PointReading, type PointState } from './pointReading';

/** A row as it is shown. */
export interface PointRow {
    /** The entry's number in the editor: it never moves. */
    readonly entry: number;
    /** The effective name: `bezeichnung{n}`, empty „Eintrag n“; of a Termin its Suchwort, else „Termin“. */
    readonly name: string;
    /** Whether the title of the Termin it shows stands in place of the name: a Termin without a name of its own. */
    readonly titled?: boolean;
    /** What it has to show; `undefined` while its state loads, `null` once it is missing. */
    readonly reading: Reported<PointReading>;
    /** Whether it has a place for a Fortschritt: a Restdauer with a Gesamtdauer set up, readable or not. */
    readonly progress: boolean;
    /** The settings that decide how it shows. */
    readonly settings: PointSettings;
    /** Its Symbol; none while none is chosen. */
    readonly symbol?: string;
    /** Whether its condition holds (`bedingung`, only for „seit …“): else it hides. */
    readonly met: boolean;
}

/**
 * Whether an entry has a place for a Fortschritt, by its settings alone.
 *
 * @param entry - The entry.
 * @returns Whether it is a Restdauer with a Gesamtdauer set up.
 */
export const hasProgress = (entry: PointEntry): boolean => entry.deutung === 'restdauer' && !!entry.gesamtdauer;

/** The Deutungen of „seit …“: only they have a condition. */
const SINCE: readonly string[] = ['aenderung', 'aktualisierung'];

/**
 * Whether a value is true for a condition: `true`, `'true'` or a number other than 0.
 *
 * @param value - The reported value.
 * @returns Whether it is.
 */
const isTrue = (value: unknown): boolean =>
    value === true || value === 'true' || (typeof value === 'number' && !Number.isNaN(value) && value !== 0);

/**
 * Whether the condition of an entry holds for its state: always without one, and for every Deutung but „seit …“;
 * while its state loads or is missing, too, so the row keeps showing that.
 *
 * @param entry - The entry.
 * @param state - Its state, if it has come.
 * @returns Whether it holds.
 */
function conditionHolds(entry: PointEntry, state: PointState | null | undefined): boolean {
    if (entry.bedingung === 'immer' || !SINCE.includes(entry.deutung) || !state) {
        return true;
    }
    return isTrue(state.val) === (entry.bedingung === 'wahr');
}

/** A unit of the Warnschwelle in ms. */
const THRESHOLD_UNITS: Readonly<Record<PointEntry['warnschwelleEinheit'], number>> = {
    min: MINUTE,
    h: HOUR,
    d: DAY,
};

/**
 * The Warnschwelle of an entry: its amount in its unit; above zero, else it is off — so is no number.
 *
 * @param entry - The entry.
 * @param entry.warnschwelle - Its amount.
 * @param entry.warnschwelleEinheit - Its unit.
 * @returns The Warnschwelle in ms; none while it is off.
 */
function warningOf({ warnschwelle, warnschwelleEinheit }: PointEntry): number | undefined {
    const amount = typeof warnschwelle === 'string' && warnschwelle.trim() ? Number(warnschwelle) : warnschwelle;
    return typeof amount === 'number' && Number.isFinite(amount) && amount > 0
        ? amount * THRESHOLD_UNITS[warnschwelleEinheit]
        : undefined;
}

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
            const listed = entry.deutung === 'termin';
            const named = !!entry.bezeichnung?.trim();
            const unnamed = (): string =>
                listed
                    ? searchWordOf(entry) || translate('datetime_termin')
                    : translate('datetime_eintrag_n', String(index + 1));
            const shown = {
                entry: index + 1,
                name: named ? entry.bezeichnung! : unnamed(),
                titled: listed && !named,
                progress: hasProgress(entry),
                settings: {
                    deutung: entry.deutung,
                    aufloesung: entry.aufloesung,
                    nachAblauf: entry.nachAblauf,
                    warning: warningOf(entry),
                },
                symbol: typeof entry.symbol === 'string' && entry.symbol.trim() ? entry.symbol : undefined,
            };
            if (!entry.datenpunkt) {
                return { ...shown, reading: { kind: 'ohneQuelle' }, met: true };
            }
            const state = reported[awaited++];
            return {
                ...shown,
                reading: state && readPoint(entry, state, totals[index]),
                met: conditionHolds(entry, state),
            };
        });
        // `key` stands for what `reported` and `totals` hold.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [entries, key]);
}
