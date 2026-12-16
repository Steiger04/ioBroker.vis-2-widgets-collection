/**
 * The Meldungs-Regel: which Meldungen a device's reported values make, by one table of causes
 * (stage-3 spec „Gemeinsame Bausteine“ Nr. 3; ADR-0119 Nachtrag 2026-11-29,
 * ADR-0124).
 *
 * @module widgets/families/heating/shared/deviceMessages
 * @remarks
 * The cause table ({@link MESSAGE_CAUSES}) is the one place a cause's level, its text, its short
 * text and its precedence stand: its order is the precedence — Störungen before Hinweise, within
 * them unreachable, valve fault, valve adaption, error code, then low battery, pending
 * configuration, duty cycle. The Meldungs-Regel ({@link messagesOf}) reads any binding that
 * answers per Bedeutung — a Gerätelesung, or a Heizzonen-Lesung: the status rule of a Heizzone
 * (`widgets/families/heating/shared/zoneStatus`) takes its Meldungen from here too, so no second precedence list grows.
 *
 * Everything reads reported values through the one-field reading and its stored Wertezuordnung
 * (guard rail „Gemeldet statt behauptet“): a Bedeutung that is unbound, has no value, has not
 * reported yet (the device's substitute value) or reports a value without a mapping makes no
 * Meldung. A Meldung's „seit“ is its data point's `lc`.
 *
 * - **Störung:** not reachable; a valve whose Ventilzustand reads fault, then one in adaption (each
 *   valve's companion through its Wertezuordnung, ADR-0119 Nachtrag 2026-11-29 — one Meldung however
 *   many valves, since the earliest `lc` among them); a Fehlercode other than „keiner“ (named by its
 *   value-list label, else by its number — the family shows unmapped values honestly, ADR-0120).
 * - **Hinweis:** battery low, configuration pending, the device's duty-cycle limit reached.
 * - **Only a state row:** radio levels, battery level, frost protection, firmware update, earlier
 *   radio failure — {@link deviceRows} gives every bound Bedeutung of a device as a displayable value.
 *
 * For any set of Meldungen — a device's rows, the list's rows, the Meldung each entry of a house type
 * leads with — the rule also answers the worst one ({@link worstMessage}: the first Störung, else the
 * first Meldung) and the Meldungs-Chip ({@link messageChip}: „n Meldungen“ in the tone of the worst),
 * so a chip means the same in every type (ADR-0123 Nachtrag 2026-11-30).
 */
import { translate } from '@/core/util/translate';
import { DEVICE, type MeaningField, type NeutralKey } from './meaningCatalog';
import { formatReading, NO_VALUE } from './readingFormat';

import type { KartenkopfChip } from '@/widgets/families/shared/Kartenkopf';
import type { Tone } from '@/widgets/families/shared/tones';
import type { MeaningReading, ValveReading } from './zoneReading';

/** The level of a Meldung: what tones it (ADR-0124 Nr. 2). */
export type MessageLevel = Extract<Tone, 'störung' | 'hinweis'>;

/** A cause of a Meldung. */
export type MessageCause =
    | 'unerreichbar'
    | 'ventilStoerung'
    | 'ventilAdaption'
    | 'fehlercode'
    | 'batterieSchwach'
    | 'konfigurationAusstehend'
    | 'dutyCycle';

/** What every cause of the table states. */
interface MessageCauseText {
    /** The cause. */
    readonly cause: MessageCause;
    /** Its level. */
    readonly level: MessageLevel;
    /** The translation key of its text; with `%s` for a cause named by its value. */
    readonly text: string;
    /** The translation key of its short text (chip, short line); with `%s` like {@link text}. */
    readonly shortText: string;
    /** The translation key of its text naming since when it holds (`%s`), where a hint line names it. */
    readonly sinceText?: string;
    /** Named by its reported value: its value-list label, else its number in {@link text}. */
    readonly byValue?: boolean;
}

/** A cause a Bedeutung's reported value makes. */
export interface MeaningCauseEntry extends MessageCauseText {
    /** The Bedeutung whose reported value makes it: what a Servicemeldung of the same cause binds. */
    readonly meaning: MeaningField;
    /**
     * Whether the Bedeutung's reading makes the Meldung.
     *
     * @param reading - The Bedeutung's one-field reading.
     */
    readonly active: (reading: MeaningReading) => boolean;
}

/** A cause the Ventilzustand of a valve makes: any of the binding's valves reading the neutral value. */
export interface ValveCauseEntry extends MessageCauseText {
    /** The neutral value of the Ventilzustand that makes it. */
    readonly valveState: NeutralKey;
    /** The translation key of its text at one circuit, the circuit number as `%s` (the Fußbodenheizung). */
    readonly circuitText: string;
}

/** One cause of the table. */
export type MessageCauseEntry = MeaningCauseEntry | ValveCauseEntry;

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
    // A fault outranks a running adaption: the adaption ends by itself.
    {
        cause: 'ventilStoerung',
        valveState: 'stoerung',
        level: 'störung',
        text: 'heating_meldung_ventil_stoerung',
        shortText: 'heating_kurz_ventil_stoerung',
        circuitText: 'heating_kreis_stoerung',
    },
    {
        cause: 'ventilAdaption',
        valveState: 'adaption',
        level: 'störung',
        text: 'heating_meldung_ventil_adaption',
        shortText: 'heating_kurz_ventil_adaption',
        circuitText: 'heating_kreis_adaption',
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

/** A binding that answers per Bedeutung and lists its valves: a Gerätelesung or a Heizzonen-Lesung. */
export interface MeaningSource {
    /**
     * Reads one Bedeutung of the binding.
     *
     * @param field - The Bedeutung.
     */
    readonly meaning: (field: MeaningField) => MeaningReading;
    /** The binding's bound valves, each with its Ventilzustand. */
    readonly valves: readonly ValveReading[];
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

/** The Meldung of a valve cause: one for every valve reading its state, since the earliest `lc`. */
function valveMessages(entry: ValveCauseEntry, valves: readonly ValveReading[]): DeviceMessage[] {
    const holding = valves.flatMap(({ condition }) =>
        condition.kind === 'reported' && condition.neutral === entry.valveState ? [condition] : [],
    );
    if (holding.length === 0) {
        return [];
    }
    const changes = holding.flatMap(({ lc }) => (lc === undefined ? [] : [lc]));
    return [
        {
            cause: entry.cause,
            level: entry.level,
            text: translate(entry.text),
            shortText: translate(entry.shortText),
            since: changes.length ? Math.min(...changes) : undefined,
        },
    ];
}

/**
 * The Meldungen of valves alone, in precedence order: what the Gerätestatus marks at its valves.
 *
 * @param valves - The valves, each with its Ventilzustand.
 * @returns One Meldung per active valve cause.
 */
export function valveMessagesOf(valves: readonly ValveReading[]): DeviceMessage[] {
    return MESSAGE_CAUSES.flatMap(entry => ('valveState' in entry ? valveMessages(entry, valves) : []));
}

/**
 * The Meldungen of one circuit, in precedence order: its valve's Meldungen named by the circuit number
 * in each cause's circuit text — what the Fußbodenheizung's bars mark.
 *
 * @param valve - The circuit's valve, with its Ventilzustand.
 * @returns One Meldung per active valve cause, its text „Kreis m …“.
 */
export function circuitMessagesOf(valve: ValveReading): DeviceMessage[] {
    return MESSAGE_CAUSES.flatMap(entry =>
        'valveState' in entry
            ? valveMessages(entry, [valve]).map(message => ({
                  ...message,
                  text: translate(entry.circuitText, String(valve.m)),
              }))
            : [],
    );
}

/**
 * The active Meldungen of a binding, in precedence order.
 *
 * @param source - The binding's reading.
 * @returns One Meldung per active cause; none without anything reported to report.
 */
export function messagesOf(source: MeaningSource): DeviceMessage[] {
    return MESSAGE_CAUSES.flatMap(entry => {
        if ('valveState' in entry) {
            return valveMessages(entry, source.valves);
        }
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

/** Anything that carries a Meldung's level: a Meldung, a row of a list, the Meldung an entry leads with. */
export interface LeveledMessage {
    readonly level: MessageLevel;
}

/**
 * The worst Meldung of a set: Störung before Hinweis.
 *
 * @param messages - The Meldungen, each in its order of precedence.
 * @returns The first Störung, else the first Meldung; none for an empty set.
 */
export function worstMessage<Message extends LeveledMessage>(messages: readonly Message[]): Message | undefined {
    return messages.find(message => message.level === 'störung') ?? messages[0];
}

/** The Meldungs-Chip: a count in the tone of the worst Meldung. */
export interface MessageChip extends KartenkopfChip {
    readonly tone: MessageLevel;
}

/**
 * The Meldungs-Chip of a set of Meldungen.
 *
 * @param messages - The Meldungen; every one counts, an acknowledged one too (its cause holds).
 * @returns „1 Meldung“ / „n Meldungen“ in the tone of the worst; none for an empty set.
 */
export function messageChip(messages: readonly LeveledMessage[]): MessageChip | undefined {
    const worst = worstMessage(messages);
    if (!worst) {
        return undefined;
    }
    return {
        text:
            messages.length === 1
                ? translate('heating_meldungen_eine')
                : translate('heating_meldungen', String(messages.length)),
        tone: worst.level,
    };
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
            entry =>
                'meaning' in entry && entry.meaning === field && reading.kind === 'reported' && entry.active(reading),
        );
        return [{ field, text: rowText(field, reading, lang), ...(cause ? { message: cause.level } : {}) }];
    });
}
