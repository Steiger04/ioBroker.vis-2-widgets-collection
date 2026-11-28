/**
 * Raumübersicht field definitions (heating family, ADR-0121 with its Nachtrag 2026-11-28, ADR-0123).
 *
 * @remarks
 * List entries carry the room-thermostat binding with their number before every suffix: `soll3`,
 * `soll3Object` (typed by the `${string}Object` index of the common-object fields),
 * `betriebsart3Zuordnung`, `bezeichnung3`, counted by `eintragAnzahl`. The unnumbered base fields
 * stay empty. Valves are the flat list `ventil1…ventilN` with `ventil{m}Object` and their zone
 * `ventil{m}Zone` (the entry number), counted by `ventilAnzahl`.
 */

/** The numbered keys of an entry's binding: the Bedeutungen and the Kartenkopf texts. */
type HeatingEntryKey = `${
    | 'soll'
    | 'ist'
    | 'luftfeuchte'
    | 'betriebsart'
    | 'betriebsartSetzen'
    | 'boost'
    | 'boostBeenden'
    | 'boostRestzeit'
    | 'urlaub'
    | 'urlaubEnde'
    | 'fenster'
    | 'batterieSchwach'
    | 'batteriestand'
    | 'erreichbarkeit'
    | 'bezeichnung'
    | 'unterzeile'
    | 'ventil'}${number}`;

export interface HeatingRoomOverviewFieldsRxData {
    /** The widget's own name in its Kartenkopf; unset shows the translated type name. */
    bezeichnung?: string;
    /** Optional text before the Zusammenfassung in the Kartenkopf's second line. */
    unterzeile?: string;
    /**
     * Number of list entries (Heizzonen).
     *
     * @default 0
     */
    eintragAnzahl?: number;
    /** Number of valves in the valve list (`ventil1…ventilN`). */
    ventilAnzahl?: number;
    /**
     * Comfort temperature the pill of an entry's dialog writes into its `soll{n}`.
     *
     * @default 21
     */
    komfort?: number;
    /**
     * Setback temperature the pill of an entry's dialog writes into its `soll{n}`.
     *
     * @default 17
     */
    absenk?: number;
    /**
     * Upper bound of the size stages.
     *
     * @default 'voll'
     */
    ansicht?: 'voll' | 'einfach';
    /**
     * Inhaltsabstand inside the card, in the theme's spacing units (0–4).
     *
     * @default 1.5
     */
    inhaltsabstand?: number;
    /** The entries' bindings and texts, the valves, and the Wertezuordnungen, by their generated names. */
    [key: HeatingEntryKey]: string | undefined;
    [key: `ventil${number}Zone`]: number | undefined;
    [key: `${string}Zuordnung`]: Record<string, unknown> | string | undefined;
}
