/**
 * Fußbodenheizung field definitions (heating family, ADR-0121 with its Nachtrag 2026-11-28, ADR-0123).
 *
 * @remarks
 * Zones are list entries: the room-thermostat binding with their number before every suffix:
 * `soll3`, `soll3Object` (typed by the `${string}Object` index of the common-object fields),
 * `betriebsart3Zuordnung`, `bezeichnung3`, counted by `eintragAnzahl`. The unnumbered base fields
 * stay empty. Circuits are the flat valve list `ventil1…ventilN` with `ventil{m}Object`, their zone
 * `ventil{m}Zone` (the entry number) and their label `ventil{m}Bezeichnung`, counted by
 * `ventilAnzahl`. Circuits are shown, never written.
 */

/** The numbered keys of an entry's binding: the Bedeutungen and the Kartenkopf texts. */
type HeatingFloorEntryKey = `${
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

export interface HeatingFloorFieldsRxData {
    /** The widget's own name in its Kartenkopf; unset shows the translated type name. */
    bezeichnung?: string;
    /** Optional text before the Zusammenfassung in the Kartenkopf's second line. */
    unterzeile?: string;
    /**
     * Number of zones (list entries).
     *
     * @default 0
     */
    eintragAnzahl?: number;
    /** Number of circuits (`ventil1…ventilN`). */
    ventilAnzahl?: number;
    /**
     * Comfort temperature the pill of a zone's dialog writes into its `soll{n}`.
     *
     * @default 21
     */
    komfort?: number;
    /**
     * Setback temperature the pill of a zone's dialog writes into its `soll{n}`.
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
    /** The zones' bindings and texts, the circuits, and the Wertezuordnungen, by their generated names. */
    [key: HeatingFloorEntryKey]: string | undefined;
    [key: `ventil${number}Zone`]: number | undefined;
    [key: `ventil${number}Bezeichnung`]: string | undefined;
    [key: `${string}Zuordnung`]: Record<string, unknown> | string | undefined;
}
