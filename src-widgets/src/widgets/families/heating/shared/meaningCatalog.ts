/**
 * The catalogue of Thermostat-Bedeutungen: the one source for every Bedeutung of the heating
 * family (ADR-0119, ADR-0120).
 *
 * @module widgets/families/heating/shared/meaningCatalog
 * @remarks
 * Per Bedeutung the catalogue states its field name, the value types a pick accepts, whether it
 * carries a Wertezuordnung (with which neutral keys, and whether with `einheit` or `zeitformat`),
 * whether it is only written, and its translation key. Each heating type picks its subset; the
 * binding building block (`widgets/families/heating/shared/bindingFields`) builds the panel fields from it.
 *
 * The field names are stored in user projects from the first release on and never change (ADR-0119
 * Nachtrag „Spec Stufe 1 schreiben“): German, no name ends in a digit (the host's digit rule takes
 * up to two trailing digits as the entry number, ADR-0121). The numbered form of a list entry puts
 * the number before every suffix ({@link meaningKeys}).
 *
 * The valve list (`ventil{m}`, counter `ventilAnzahl`) is a counted list, not a single Bedeutung
 * field; its names live in {@link VALVE_LIST}. The Ventilzustand is a companion of each valve there,
 * not a Bedeutung of the catalogue (ADR-0119 Nachtrag 2026-11-29); its names and its Wertezuordnung
 * live in {@link VALVE_STATE}.
 */
import type { AllowedType } from '@/core/state/allowedOidTypes';

/** The field names of the Thermostat-Bedeutungen (unnumbered). */
export type MeaningField =
    | 'soll'
    | 'ist'
    | 'luftfeuchte'
    | 'betriebsart'
    | 'betriebsartSetzen'
    | 'boost'
    | 'boostBeenden'
    | 'boostRestzeit'
    | 'boostDauer'
    | 'urlaub'
    | 'urlaubBeginn'
    | 'urlaubEnde'
    | 'urlaubTemperatur'
    | 'fenster'
    | 'batterieSchwach'
    | 'batteriestand'
    | 'erreichbarkeit'
    | 'konfigurationAusstehend'
    | 'funkGeraet'
    | 'funkZentrale'
    | 'dutyCycle'
    | 'firmware'
    | 'frostschutz'
    | 'fehlercode'
    | 'funkausfallFrueher'
    | 'dutyCycleZentrale';

/** The neutral values of a Wertezuordnung (ADR-0120 Nachtrag „Spec Stufe 1 schreiben“). */
export type NeutralKey =
    | 'auto'
    | 'manuell'
    | 'aus'
    | 'boost'
    | 'urlaub'
    | 'an'
    | 'beenden'
    | 'zu'
    | 'offen'
    | 'erreichbar'
    | 'unerreichbar'
    | 'schwach'
    | 'ok'
    | 'ausstehend'
    | 'erreicht'
    | 'verfuegbar'
    | 'aktuell'
    | 'aktiv'
    | 'keiner'
    | 'ja'
    | 'nein'
    | 'justiert'
    | 'adaption'
    | 'stoerung';

/**
 * The label key of each neutral value. Literal keys — like every translation key of the family — so
 * the code scan against `en.json` finds them, and complete by type.
 */
export const NEUTRAL_LABELS: Readonly<Record<NeutralKey, string>> = {
    auto: 'heating_neutral_auto',
    manuell: 'heating_neutral_manuell',
    aus: 'heating_neutral_aus',
    boost: 'heating_neutral_boost',
    urlaub: 'heating_neutral_urlaub',
    an: 'heating_neutral_an',
    beenden: 'heating_neutral_beenden',
    zu: 'heating_neutral_zu',
    offen: 'heating_neutral_offen',
    erreichbar: 'heating_neutral_erreichbar',
    unerreichbar: 'heating_neutral_unerreichbar',
    schwach: 'heating_neutral_schwach',
    ok: 'heating_neutral_ok',
    ausstehend: 'heating_neutral_ausstehend',
    erreicht: 'heating_neutral_erreicht',
    verfuegbar: 'heating_neutral_verfuegbar',
    aktuell: 'heating_neutral_aktuell',
    aktiv: 'heating_neutral_aktiv',
    keiner: 'heating_neutral_keiner',
    ja: 'heating_neutral_ja',
    nein: 'heating_neutral_nein',
    justiert: 'heating_neutral_justiert',
    adaption: 'heating_neutral_adaption',
    stoerung: 'heating_neutral_stoerung',
};

/** The additions a Wertezuordnung may carry: a duration's unit or a point in time's format. */
export type MappingAddition = 'einheit' | 'zeitformat';

/** The shape of a Bedeutung's Wertezuordnung, stored under `<bedeutung>Zuordnung`. */
export interface MappingShape {
    /** The neutral values in panel order; each maps to a list of device values. */
    readonly keys: readonly NeutralKey[];
    /** The additions the Bedeutung may store — exactly one of them is stored where there are two. */
    readonly additions: readonly MappingAddition[];
    /**
     * The neutral value a boolean device value `true` reads as, unless „Wert umkehren“ is on (the
     * ioBroker convention: `true` is the active, the reported state); the other keys read `false`.
     * Only Bedeutungen with it show a boolean data point as the switch „Wert umkehren“.
     */
    readonly trueKey?: NeutralKey;
    /**
     * What a pick stores when recognition finds no mapping for the picked data point: a convention
     * of the Bedeutung itself, no technology knowledge (a Fehlercode 0 is „keiner“). Recognition's
     * mapping, where it finds one, wins; a set mapping stays as on every pick.
     */
    readonly preset?: Readonly<Partial<Record<NeutralKey, readonly (string | number | boolean)[]>>>;
}

/** One Thermostat-Bedeutung of the catalogue. */
export interface ThermostatMeaning {
    /** The unnumbered field name. */
    readonly field: MeaningField;
    /** The JS types a pick of the Bedeutung accepts. */
    readonly valueTypes: readonly AllowedType[];
    /** The Wertezuordnung the Bedeutung carries; none for a plain measured or set value. */
    readonly mapping?: MappingShape;
    /** Only written, never read (a write-only companion such as „Betriebsart setzen“). */
    readonly writeOnly: boolean;
    /** The translation key of its label. */
    readonly label: string;
    /**
     * The translation key of the notice a type shows when this Bedeutung is its main Bedeutung and
     * its data point has a value type the Bedeutung does not take (ADR-0123 Nr. 5, Nachtrag
     * 2026-11-30); none where every value type it may meet is taken or it is no main Bedeutung.
     */
    readonly wrongTypeNotice?: string;
}

/** Any of the four value types — the Bedeutungen whose device encoding the Wertezuordnung maps. */
const ANY_VALUE: readonly AllowedType[] = ['boolean', 'number', 'string', 'mixed'];
/** A measured or set number. */
const NUMBER: readonly AllowedType[] = ['number'];
/** A duration as a number, or an end time as text or timestamp. */
const NUMBER_OR_TEXT: readonly AllowedType[] = ['number', 'string'];

/** A Wertezuordnung of neutral values only. */
const values = (...keys: NeutralKey[]): MappingShape => ({ keys, additions: [] });
/** A Wertezuordnung of neutral values a boolean data point may carry, `trueKey` read from `true`. */
const switchable = (trueKey: NeutralKey, ...keys: NeutralKey[]): MappingShape => ({ keys, additions: [], trueKey });
/** A Wertezuordnung of additions only. */
const additions = (...kinds: MappingAddition[]): MappingShape => ({ keys: [], additions: kinds });

/** Builds a catalogue entry; write-only only where stated. */
const meaning = (
    field: MeaningField,
    label: string,
    valueTypes: readonly AllowedType[],
    extra: Partial<Pick<ThermostatMeaning, 'mapping' | 'writeOnly' | 'wrongTypeNotice'>> = {},
): ThermostatMeaning => ({ field, label, valueTypes, writeOnly: false, ...extra });

/**
 * All Thermostat-Bedeutungen of the family, keyed by field name. The labels are literal keys, so
 * the code scan against `en.json` finds them.
 */
export const MEANINGS: Readonly<Record<MeaningField, ThermostatMeaning>> = {
    soll: meaning('soll', 'heating_soll', NUMBER, { wrongTypeNotice: 'heating_notice_setpoint_not_number' }),
    ist: meaning('ist', 'heating_ist', NUMBER, { wrongTypeNotice: 'heating_notice_actual_not_number' }),
    luftfeuchte: meaning('luftfeuchte', 'heating_luftfeuchte', NUMBER),
    betriebsart: meaning('betriebsart', 'heating_betriebsart', ANY_VALUE, {
        mapping: values('auto', 'manuell', 'aus', 'boost', 'urlaub'),
    }),
    betriebsartSetzen: meaning('betriebsartSetzen', 'heating_betriebsart_setzen', ANY_VALUE, {
        mapping: values('auto', 'manuell', 'aus'),
        writeOnly: true,
    }),
    boost: meaning('boost', 'heating_boost', ANY_VALUE, { mapping: switchable('an', 'an', 'aus') }),
    boostBeenden: meaning('boostBeenden', 'heating_boost_beenden', ANY_VALUE, {
        mapping: switchable('beenden', 'beenden'),
        writeOnly: true,
    }),
    boostRestzeit: meaning('boostRestzeit', 'heating_boost_restzeit', NUMBER_OR_TEXT, {
        mapping: additions('einheit', 'zeitformat'),
    }),
    // ADR-0120's writable boost parameter; offered by Boost und Urlaub (stage 3).
    boostDauer: meaning('boostDauer', 'heating_boost_dauer', NUMBER, { mapping: additions('einheit') }),
    urlaub: meaning('urlaub', 'heating_urlaub', ANY_VALUE, { mapping: switchable('an', 'an', 'aus') }),
    // Offered by Boost und Urlaub (stage 3): the Raumthermostat starts no Urlaub.
    urlaubBeginn: meaning('urlaubBeginn', 'heating_urlaub_beginn', NUMBER_OR_TEXT, {
        mapping: additions('zeitformat'),
    }),
    urlaubEnde: meaning('urlaubEnde', 'heating_urlaub_ende', NUMBER_OR_TEXT, { mapping: additions('zeitformat') }),
    // Offered by Boost und Urlaub (stage 3).
    urlaubTemperatur: meaning('urlaubTemperatur', 'heating_urlaub_temperatur', NUMBER),
    fenster: meaning('fenster', 'heating_fenster', ANY_VALUE, { mapping: switchable('offen', 'zu', 'offen') }),
    batterieSchwach: meaning('batterieSchwach', 'heating_batterie_schwach', ANY_VALUE, {
        mapping: switchable('schwach', 'schwach', 'ok'),
    }),
    batteriestand: meaning('batteriestand', 'heating_batteriestand', NUMBER),
    erreichbarkeit: meaning('erreichbarkeit', 'heating_erreichbarkeit', ANY_VALUE, {
        mapping: switchable('erreichbar', 'erreichbar', 'unerreichbar'),
    }),
    // The Wartungs-Bedeutungen of a device (stage 3, ADR-0119 Nachtrag 2026-11-29): each a reported
    // condition; which of them is a Störung or a Hinweis is the Meldungs-Regel's call.
    konfigurationAusstehend: meaning('konfigurationAusstehend', 'heating_konfiguration_ausstehend', ANY_VALUE, {
        mapping: switchable('ausstehend', 'ausstehend', 'ok'),
    }),
    // The radio level at the device and at the central unit, in dBm.
    funkGeraet: meaning('funkGeraet', 'heating_funk_geraet', NUMBER),
    funkZentrale: meaning('funkZentrale', 'heating_funk_zentrale', NUMBER),
    // The device's own duty-cycle limit (reached or not); the central unit's load is dutyCycleZentrale.
    dutyCycle: meaning('dutyCycle', 'heating_duty_cycle', ANY_VALUE, {
        mapping: switchable('erreicht', 'erreicht', 'ok'),
    }),
    firmware: meaning('firmware', 'heating_firmware', ANY_VALUE, {
        mapping: switchable('verfuegbar', 'verfuegbar', 'aktuell'),
    }),
    frostschutz: meaning('frostschutz', 'heating_frostschutz', ANY_VALUE, {
        mapping: switchable('aktiv', 'aktiv', 'aus'),
    }),
    // Error codes differ per device: only „keiner“ is named (its device values, preset 0); any other
    // reported value is a fault and shows its value-list label or the number.
    fehlercode: meaning('fehlercode', 'heating_fehlercode', NUMBER, {
        mapping: { keys: ['keiner'], additions: [], preset: { keiner: [0] } },
    }),
    funkausfallFrueher: meaning('funkausfallFrueher', 'heating_funkausfall_frueher', ANY_VALUE, {
        mapping: switchable('ja', 'ja', 'nein'),
    }),
    // The central unit's duty cycle in percent: a widget binding of the Servicemeldungen, in no subset
    // (it belongs to no device of the list).
    dutyCycleZentrale: meaning('dutyCycleZentrale', 'heating_duty_cycle_zentrale', NUMBER),
};

/** The subset of the catalogue a heating type offers. */
export interface MeaningSubset {
    /** The main Bedeutung: the type's main data point (ADR-0119), first in {@link meanings}. */
    readonly main: MeaningField;
    /** The Bedeutungen the type offers, in panel order. */
    readonly meanings: readonly MeaningField[];
}

/** The subset of the Raumthermostat (stage-1 spec „Was mit dem ersten Release festliegt“). */
export const ROOM_THERMOSTAT: MeaningSubset = {
    main: 'soll',
    meanings: [
        'soll',
        'ist',
        'luftfeuchte',
        'betriebsart',
        'betriebsartSetzen',
        'boost',
        'boostBeenden',
        'boostRestzeit',
        'urlaub',
        'urlaubEnde',
        'fenster',
        'batterieSchwach',
        'batteriestand',
        'erreichbarkeit',
    ],
};

/**
 * The subset of a device (stage-3 spec „Teilmengen“, ADR-0119 Nachtrag 2026-11-29): the Gerätestatus
 * and each entry of the Servicemeldungen bind one device by its reachability; picking it prefills the
 * whole device. Its valves carry their Ventilzustand in the valve list, not here.
 */
export const DEVICE: MeaningSubset = {
    main: 'erreichbarkeit',
    meanings: [
        'erreichbarkeit',
        'funkausfallFrueher',
        'funkGeraet',
        'funkZentrale',
        'dutyCycle',
        'batterieSchwach',
        'batteriestand',
        'konfigurationAusstehend',
        'firmware',
        'frostschutz',
        'fehlercode',
    ],
};

/**
 * The subset of Boost und Urlaub (stage-3 spec „Teilmengen“): the Raumthermostat's, plus the
 * parameters its ordered writes need — Boost-Dauer, Urlaub Beginn and Urlaubstemperatur — each
 * beside its kin in panel order.
 */
export const BOOST_HOLIDAY: MeaningSubset = {
    main: 'soll',
    meanings: ROOM_THERMOSTAT.meanings.flatMap((field): MeaningField[] => {
        switch (field) {
            case 'boostRestzeit':
                return [field, 'boostDauer'];
            case 'urlaubEnde':
                return ['urlaubBeginn', field, 'urlaubTemperatur'];
            default:
                return [field];
        }
    }),
};

/** The subset of the Verlauf (stage-3 spec „Teilmengen“): the actual value as main Bedeutung, the set point. */
export const HISTORY: MeaningSubset = {
    main: 'ist',
    meanings: ['ist', 'soll'],
};

/** The stored keys of one Bedeutung. */
export interface MeaningKeys {
    /** The id field. */
    readonly field: string;
    /** The object its pick stores. */
    readonly object: string;
    /** Its Wertezuordnung. */
    readonly mapping: string;
}

/**
 * A key of the binding, unnumbered or for a list entry: the one numbering rule of the family
 * (ADR-0121). Numbered per entry is the binding alone — the Bedeutungen with their object and
 * Wertezuordnung ({@link meaningKeys}) and the Kartenkopf's Bezeichnung and Unterzeile, which stand
 * with the binding ({@link headerKeys}, ADR-0123 Nr. 8). Widget values (`komfort`, `absenk`,
 * `ansicht`) belong to the widget and stay unnumbered.
 *
 * @param base - The unnumbered key.
 * @param entry - The entry number of a list entry; none for a single-room type.
 * @returns The key with the number before every suffix.
 */
export const entryKey = (base: string, entry?: number): string => `${base}${entry ?? ''}`;

/**
 * The stored keys of a Bedeutung, unnumbered or for a list entry.
 *
 * @param field - The Bedeutung's field name.
 * @param entry - The entry number of a list entry (ADR-0121); none for a single-room type.
 * @returns The keys, the number before every suffix (`soll3`, `soll3Object`, `betriebsart3Zuordnung`).
 */
export const meaningKeys = (field: MeaningField, entry?: number): MeaningKeys => {
    const base = entryKey(field, entry);
    return { field: base, object: `${base}Object`, mapping: `${base}Zuordnung` };
};

/** The Kartenkopf keys of a binding. */
export interface HeaderKeys {
    /** Bezeichnung: the name in the Kartenkopf. */
    readonly name: string;
    /** Unterzeile: the second line below it. */
    readonly subLine: string;
}

/**
 * The Kartenkopf keys of a binding, unnumbered or for a list entry ({@link entryKey}).
 *
 * @param entry - The entry number of a list entry; none for a single-room type.
 */
export const headerKeys = (entry?: number): HeaderKeys => ({
    name: entryKey('bezeichnung', entry),
    subLine: entryKey('unterzeile', entry),
});

/**
 * The list entries of a house type (ADR-0121 Nachtrag 2026-11-28): counted by one counter for every
 * Haus-Typ, each entry the numbered binding of a subset (`soll3`, `soll3Object`, `bezeichnung3`).
 */
export const ENTRY_LIST = {
    /** The counter. */
    counter: 'eintragAnzahl',
    /** The host subscribes up to two trailing digits (ADR-0121). */
    max: 99,
} as const;

/** The valve list: flat, counted, one id field per valve (ADR-0119, ADR-0121). */
export const VALVE_LIST = {
    /** The base field: valves are stored as `ventil1…ventilN`, each with `ventil{m}Object`. */
    field: 'ventil',
    /** The counter. */
    counter: 'ventilAnzahl',
    /** A valve value is a level. */
    valueTypes: NUMBER,
    /** The label of one valve. */
    label: 'heating_ventil',
    /**
     * The label of the hidden base field: read only by the assistant (`describe_widget_type` lists
     * hidden fields), so it says to leave the field empty and where the valves go (ADR-0121).
     */
    baseLabel: 'heating_ventil_basis',
    /** The label of the list. */
    listLabel: 'heating_ventile',
    /** The host subscribes up to two trailing digits (ADR-0121). */
    max: 99,
} as const;

/**
 * The Ventilzustand: a companion of each valve of the valve list, not a Bedeutung (ADR-0119
 * Nachtrag 2026-11-29) — optional, prefilled on the valve's pick from the same channel.
 *
 * Stored as `ventilZustand{m}` with `ventilZustand{m}Object` and `ventilZustand{m}Zuordnung`: an id
 * key must end in its number, because the host subscribes a data key only when the key minus up to
 * two trailing digits names a declared id field (vis-2 `isIdAttribute`) — the hidden base field
 * `ventilZustand` declares them all, as `ventil` declares the valves.
 */
export const VALVE_STATE = {
    /** The base field: `ventilZustand1…N`, numbered like the valves. */
    field: 'ventilZustand',
    /** A device reports its valve state as a number of a value list, or as text. */
    valueTypes: ANY_VALUE,
    /** Its Wertezuordnung: adjusted, adaption running, fault. */
    mapping: values('justiert', 'adaption', 'stoerung'),
    /** The label of one valve's state. */
    label: 'heating_ventil_zustand',
    /** The label of the hidden base field: read only by the assistant (ADR-0121). */
    baseLabel: 'heating_ventil_zustand_basis',
} as const;
