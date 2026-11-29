/**
 * The Meldungs-Regel: which Meldungen a device's reported values make, by one table of causes
 * (stage-3 spec „Gemeinsame Bausteine“ Nr. 3, Protokoll Q2 and Q31; ADR-0119 Nachtrag 2026-11-29,
 * ADR-0124).
 *
 * @module lib/heating/deviceMessages
 * @remarks
 * The cause table ({@link MESSAGE_CAUSES}) is the one place a cause's level, its text, its short
 * text and its precedence stand: its order is the precedence — Störungen before Hinweise, within
 * them as Protokoll Q2 lists them. The Meldungs-Regel ({@link messagesOf}) reads any binding that
 * answers per Bedeutung — a Gerätelesung, or a Heizzonen-Lesung: the status rule of a Heizzone
 * (`lib/heating/zoneStatus`) takes its Meldungen from here too, so no second precedence list grows.
 *
 * Everything reads reported values through the one-field reading and its stored Wertezuordnung
 * (guard rail „Gemeldet statt behauptet“): a Bedeutung that is unbound, has no value, has not
 * reported yet (the device's substitute value) or reports a value without a mapping makes no
 * Meldung. A Meldung's „seit“ is its data point's `lc`.
 *
 * - **Störung:** not reachable; a Fehlercode other than „keiner“ (named by its value-list label,
 *   else by its number — the family shows unmapped values honestly, ADR-0120).
 * - **Hinweis:** battery low, configuration pending, the device's duty-cycle limit reached.
 * - **Only a state row:** radio levels, battery level, frost protection, firmware update, earlier
 *   radio failure — {@link deviceRows} gives every bound Bedeutung of a device as a displayable value.
 *
 * The Ventilzustand joins the table as a cause of its own (stage-3 ticket 04).
 */
import { translate } from '../translate';
import { DEVICE, type MeaningField, type NeutralKey } from './meaningCatalog';
import { formatReading, NO_VALUE } from './readingFormat';

import type { HeatingTone } from './tones';
import type { MeaningReading } from './zoneReading';

/** The level of a Meldung: what tones it (ADR-0124 Nr. 2). */
export type MessageLevel = Extract<HeatingTone, 'störung' | 'hinweis'>;

/** A cause of a Meldung. */
export type MessageCause = 'unerreichbar' | 'fehlercode' | 'batterieSchwach' | 'konfigurationAusstehend' | 'dutyCycle';

/** One cause of the table. */
export interface MessageCauseEntry {
    /** The cause. */
    readonly cause: MessageCause;
    /** The Bedeutung whose reported value makes it: what a Servicemeldung of the same cause binds. */
    readonly meaning: MeaningField;
    /** Its level. */
    readonly level: MessageLevel;
    /** The translation key of its text; with `%s` for a cause named by its value. */
    readonly text: string;
    /** The translation key of its short text (chip, short line); with `%s` like {@link text}. */
    readonly shortText: string;
    /** The translation key of its text naming since when it holds (`%s`), where a hint line names it. */
    readonly sinceText?: string;
    /**
     * Whether the Bedeutung's reading makes the Meldung.
     *
     * @param reading - The Bedeutung's one-field reading.
     */
    readonly active: (reading: MeaningReading) => boolean;
    /** Named by its reported value: its value-list label, else its number in {@link text}. */
    readonly byValue?: boolean;
}

/** Active while the Bedeutung reads the neutral value. */
const reads =
    (key: NeutralKey) =>
    (reading: MeaningReading): boolean =>
        reading.neutral === key;

/**
 * The cause table, in precedence order. Literal keys, so the code scan against `en.json` finds them.
 */
export const MESSAGE_CAUSES: readonly MessageCauseEntry[] = [
    {
        cause: 'unerreichbar',
        meaning: 'erreichbarkeit',
        level: 'störung',
        text: 'heating_hinweis_keine_verbindung',
        shortText: 'heating_status_unerreichbar',
        sinceText: 'heating_hinweis_keine_verbindung_seit',
        active: reads('unerreichbar'),
    },
    {
        cause: 'fehlercode',
        meaning: 'fehlercode',
        level: 'störung',
        text: 'heating_meldung_fehlercode',
        shortText: 'heating_kurz_fehlercode',
        // Only „keiner“ is named: any other reported value is a fault — once „keiner“ is mapped.
        active: reading => reading.kind === 'reported' && !!reading.mapping?.keiner && reading.neutral !== 'keiner',
        byValue: true,
    },
    {
        cause: 'batterieSchwach',
        meaning: 'batterieSchwach',
        level: 'hinweis',
        text: 'heating_hinweis_batterie_schwach',
        shortText: 'heating_kurz_batterie_schwach',
        active: reads('schwach'),
    },
    {
        cause: 'konfigurationAusstehend',
        meaning: 'konfigurationAusstehend',
        level: 'hinweis',
        text: 'heating_meldung_konfiguration',
        shortText: 'heating_kurz_konfiguration',
        active: reads('ausstehend'),
    },
    {
        cause: 'dutyCycle',
        meaning: 'dutyCycle',
        level: 'hinweis',
        text: 'heating_meldung_duty_cycle',
        shortText: 'heating_kurz_duty_cycle',
        active: reads('erreicht'),
    },
];

/**
 * The table entry of a cause.
 *
 * @param cause - The cause.
 */
export function messageCause(cause: MessageCause): MessageCauseEntry {
    const entry = MESSAGE_CAUSES.find(one => one.cause === cause);
    if (!entry) {
        throw new Error(`unknown message cause ${cause}`);
    }
    return entry;
}

/** A binding that answers per Bedeutung: a Gerätelesung or a Heizzonen-Lesung. */
export interface MeaningSource {
    /**
     * Reads one Bedeutung of the binding.
     *
     * @param field - The Bedeutung.
     */
    readonly meaning: (field: MeaningField) => MeaningReading;
}

/** One active Meldung. */
export interface DeviceMessage {
    readonly cause: MessageCause;
    readonly level: MessageLevel;
    /** Its text. */
    readonly text: string;
    /** Its short text. */
    readonly shortText: string;
    /** Since when it holds: its data point's `lc`, where the host knows it. */
    readonly since: number | undefined;
}

/** A text of a cause named by its value: the value-list label, else the number in the cause's text. */
function valueText(key: string, reading: MeaningReading): string {
    const raw = reading.kind === 'reported' ? String(reading.value) : NO_VALUE;
    return reading.text !== raw ? reading.text : translate(key, raw);
}

/**
 * The active Meldungen of a binding, in precedence order.
 *
 * @param source - The binding's reading.
 * @returns One Meldung per active cause; none without anything reported to report.
 */
export function messagesOf(source: MeaningSource): DeviceMessage[] {
    return MESSAGE_CAUSES.flatMap(entry => {
        const reading = source.meaning(entry.meaning);
        if (reading.kind !== 'reported' || !entry.active(reading)) {
            return [];
        }
        return [
            {
                cause: entry.cause,
                level: entry.level,
                text: entry.byValue ? valueText(entry.text, reading) : translate(entry.text),
                shortText: entry.byValue ? valueText(entry.shortText, reading) : translate(entry.shortText),
                since: reading.lc,
            },
        ];
    });
}

/** One state row: a bound Bedeutung of a device as a displayable value. */
export interface DeviceRow {
    /** The Bedeutung; its label is the catalogue's. */
    readonly field: MeaningField;
    /** Its displayable value; „–“ while not reported. */
    readonly text: string;
    /** The level of the Meldung it makes right now; none for a quiet row. */
    readonly message?: MessageLevel;
}

/** The radio levels: a level in dBm, the catalogue's unit where the object names none. */
const RADIO: readonly MeaningField[] = ['funkGeraet', 'funkZentrale'];

/** The displayable value of a Bedeutung's reading. */
function rowText(field: MeaningField, reading: MeaningReading, lang: string): string {
    if (RADIO.includes(field) || field === 'batteriestand') {
        const unit = reading.unit ?? (field === 'batteriestand' ? undefined : 'dBm');
        return reading.number === undefined ? NO_VALUE : formatReading(reading.number, 'level', lang, unit);
    }
    return reading.text;
}

/**
 * The state rows of a device: every bound Bedeutung of the device subset, in its order, as a
 * displayable value — numbers in the host language with their unit (radio levels in dBm, the battery
 * level as reported, volts or percent), mapped values by their neutral label, unmapped ones by
 * their value-list label or raw value — with the level of the Meldung it makes.
 *
 * @param device - The Gerätelesung.
 * @param lang - The host language.
 * @returns One row per bound Bedeutung; the unbound are left out.
 */
export function deviceRows(device: MeaningSource, lang: string): DeviceRow[] {
    return DEVICE.meanings.flatMap(field => {
        const reading = device.meaning(field);
        if (reading.kind === 'unbound') {
            return [];
        }
        const cause = MESSAGE_CAUSES.find(
            entry => entry.meaning === field && reading.kind === 'reported' && entry.active(reading),
        );
        return [{ field, text: rowText(field, reading, lang), ...(cause ? { message: cause.level } : {}) }];
    });
}
