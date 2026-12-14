/**
 * What the Zeitpunkte tell their panel about their entries: a line for each entry that cannot be read or is missing,
 * and for a Gesamtdauer that does not read (the Ausfallhinweis `eintraege`).
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/pointOutage
 * @remarks
 * The rows know why ({@link module:widgets/families/datetime/DateTimePointsCollectionWidget/pointReading}); the panel works nothing out. Not a
 * failure, so never named: an empty entry, one that has run out or is over, one without a data point, and one its
 * condition hides. The zone and the server have notes of their own (`widgets/families/datetime/shared/WidgetTime`).
 */
import { calendarDayOf } from '@/widgets/families/datetime/shared/calendarDay';
import { formatDate } from '@/widgets/families/datetime/shared/dateFormat';
import { outageLine, valueInLine, type OutageLine } from '@/widgets/families/datetime/shared/listOutage';
import type { Reported } from '@/widgets/families/datetime/shared/missing';
import type { Moment } from '@/widgets/families/datetime/shared/now';
import { translate } from '@/core/util/translate';
import { currentPoint } from './pointAppointment';
import type { PointRow } from './pointRows';
import { mayCarryProgress, type Unreadable } from './pointReading';

/** What a line says of an entry that does not read for one cause. */
interface CauseLine<Why extends Unreadable> {
    /** The text after the entry, translated. */
    text(why: Why): string;
    /** The setting a user types in: the line waits anew when it changes. */
    typed?(why: Why): string;
}

/** What a line says of each cause. */
const CAUSE_LINES: { readonly [Cause in Unreadable['cause']]: CauseLine<Extract<Unreadable, { cause: Cause }>> } = {
    form: {
        text: why => translate('datetime_ausfall_eintrag_form', valueInLine(why.value), why.form),
        typed: why => why.form,
    },
    ohneForm: { text: () => translate('datetime_ausfall_eintrag_ohne_form') },
    ohneEinheit: { text: () => translate('datetime_ausfall_eintrag_ohne_einheit') },
    unbekannt: { text: why => translate('datetime_ausfall_eintrag_unbekannt', why.setting), typed: why => why.setting },
    ohneListe: { text: () => translate('datetime_ausfall_eintrag_fehlt') },
    keineListe: { text: () => translate('datetime_ausfall_termine_keine_liste') },
    kommentar: { text: () => translate('datetime_ausfall_eintrag_kommentar') },
    lc: { text: () => translate('datetime_ausfall_eintrag_lc') },
    ts: { text: () => translate('datetime_ausfall_eintrag_ts') },
};

/**
 * What a line says about an entry that does not read, and what it waits on: the cause and the setting typed in.
 *
 * @param why - Why it does not.
 * @returns The part of the key and the text after the entry.
 */
function unreadableLine(why: Unreadable): { readonly key: string; readonly why: string } {
    const line = CAUSE_LINES[why.cause] as CauseLine<Unreadable>;
    return { key: `${why.cause} ${line.typed?.(why) ?? ''}`, why: line.text(why) };
}

/**
 * How a line names an entry: its number, and its name where it has one of its own.
 *
 * @param row - The row of the entry.
 * @param row.entry - Its number.
 * @param row.name - Its effective name.
 * @returns „Eintrag 2 (Waschmaschine)“, or „Eintrag 3“.
 */
function entryOf({ entry, name }: PointRow): string {
    const numbered = translate('datetime_eintrag_n', String(entry));
    return name === numbered ? numbered : translate('datetime_eintrag_benannt', String(entry), name);
}

/** What the panel says of the lists nobody has written for a day, by the entry that reads them. */
export type StaleLists = readonly (readonly [entry: number, why: string])[];

/**
 * The entries whose list no longer says what comes next: nothing of it is to come, and it is too old to say so
 * (ADR-0130 Nachtrag no. 2). It depends on „now“, unlike every other line.
 *
 * @param rows - The rows.
 * @param now - The widget's time and zone.
 * @param lang - The language.
 * @returns The entries, each with what is wrong.
 */
export const staleLists = (rows: readonly PointRow[], now: Reported<Moment>, lang: string): StaleLists =>
    rows.flatMap(({ entry, reading }) => {
        if (!now || typeof now.zone !== 'string' || reading?.kind !== 'termine') {
            return [];
        }
        if (currentPoint(reading, now).reading !== null) {
            return [];
        }
        const { written } = reading;
        const why =
            written === undefined
                ? translate('datetime_ausfall_termine_alter')
                : translate(
                      'datetime_ausfall_termine_veraltet',
                      formatDate(calendarDayOf(written, now.zone), { lang, name: 'kurz' }),
                  );
        return [[entry, why]];
    });

/**
 * Why the panel names an entry right now.
 *
 * @param row - The row of the entry.
 * @param stale - The entries whose list is too old.
 * @returns The key and the text after the entry; none while there is nothing to say.
 */
function outageOf(row: PointRow, stale: StaleLists): (Omit<OutageLine, 'line'> & { readonly why: string }) | undefined {
    const { reading } = row;
    if (!row.met || reading === undefined) {
        return undefined;
    }
    if (reading === null) {
        // It counts as missing once it has waited the patience: nothing more to wait for.
        return { key: 'fehlt', why: translate('datetime_ausfall_eintrag_fehlt'), atOnce: true };
    }
    if (reading.kind === 'unlesbar') {
        return unreadableLine(reading.why);
    }
    if (reading.kind === 'termine') {
        const old = stale.find(([entry]) => entry === row.entry);
        if (old) {
            return { key: 'veraltet', why: old[1] };
        }
        return reading.leftOut > 0
            ? { key: 'unlesbar', why: translate('datetime_ausfall_termine_unlesbar', String(reading.leftOut)) }
            : undefined;
    }
    // A Restdauer that reads, whose Fortschritt cannot be drawn: its Gesamtdauer does not read.
    if (row.progress && mayCarryProgress(reading) && !reading.progress) {
        return { key: 'gesamtdauer', why: translate('datetime_ausfall_eintrag_gesamtdauer') };
    }
    return undefined;
}

/**
 * The lines of the note on the entries.
 *
 * @param rows - The rows in the order of the editor.
 * @param stale - The entries whose list is too old ({@link staleLists}).
 * @returns A line for each entry the panel names, in that order.
 */
export function pointOutageLines(rows: readonly PointRow[], stale: StaleLists = []): OutageLine[] {
    return rows.flatMap(row => {
        const outage = outageOf(row, stale);
        return outage
            ? [{ key: `${row.entry} ${outage.key}`, line: outageLine(entryOf(row), outage.why), atOnce: outage.atOnce }]
            : [];
    });
}
