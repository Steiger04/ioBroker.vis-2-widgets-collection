/**
 * What the Zeitpunkte tell their panel about their entries: a line for each entry that cannot be read or is missing,
 * and for a Gesamtdauer that does not read (the Ausfallhinweis `eintraege`).
 *
 * @module DateTimePointsCollectionWidget/pointOutage
 * @remarks
 * The rows know why ({@link module:DateTimePointsCollectionWidget/pointReading}); the panel works nothing out. Not a
 * failure, so never named: an empty entry, one that has run out or is over, one without a data point, and one its
 * condition hides. The zone and the server have notes of their own (`lib/datetime/WidgetTime`).
 */
import { outageLine, valueInLine, type OutageLine } from '../lib/datetime/listOutage';
import { translate } from '../lib/translate';
import type { PointRow } from './pointRows';
import type { Unreadable } from './pointReading';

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

/**
 * Why the panel names an entry right now.
 *
 * @param row - The row of the entry.
 * @returns The key and the text after the entry; none while there is nothing to say.
 */
function outageOf(row: PointRow): (Omit<OutageLine, 'line'> & { readonly why: string }) | undefined {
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
    // A Restdauer that reads, whose Fortschritt cannot be drawn: its Gesamtdauer does not read.
    if (row.progress && (reading.kind === 'moment' || reading.kind === 'fertig') && !reading.progress) {
        return { key: 'gesamtdauer', why: translate('datetime_ausfall_eintrag_gesamtdauer') };
    }
    return undefined;
}

/**
 * The lines of the note on the entries.
 *
 * @param rows - The rows in the order of the editor.
 * @returns A line for each entry the panel names, in that order.
 */
export function pointOutageLines(rows: readonly PointRow[]): OutageLine[] {
    return rows.flatMap(row => {
        const outage = outageOf(row);
        return outage
            ? [{ key: `${row.entry} ${outage.key}`, line: outageLine(entryOf(row), outage.why), atOnce: outage.atOnce }]
            : [];
    });
}
