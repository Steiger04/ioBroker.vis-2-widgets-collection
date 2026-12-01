/**
 * Servicemeldungen field definitions (heating family, ADR-0118 Nachtrag 2026-11-29, ADR-0121, ADR-0123).
 *
 * @remarks
 * Its devices are list entries: the device binding with their number before every suffix
 * (`erreichbarkeit3`, `funkGeraet3Object` — typed by the `${string}Object` index of the common-object
 * fields —, `batterieSchwach3Zuordnung`, `bezeichnung3`), counted by `eintragAnzahl`. The unnumbered
 * base fields stay empty. Valves are the flat list `ventil1…ventilN` with `ventil{m}Object`, their
 * device `ventil{m}Zone` (the entry number) and their Ventilzustand `ventilZustand{m}`, counted by
 * `ventilAnzahl`. `dutyCycleZentrale` is the central unit's duty cycle. The Homematic-Zusatz switch
 * `servicemeldungenZentrale` with its `suchbereich`.
 */

/** The numbered keys of a device's binding: the Bedeutungen, the Kartenkopf texts and the valves. */
type HeatingDeviceEntryKey = `${
    | 'erreichbarkeit'
    | 'funkausfallFrueher'
    | 'funkGeraet'
    | 'funkZentrale'
    | 'dutyCycle'
    | 'batterieSchwach'
    | 'batteriestand'
    | 'konfigurationAusstehend'
    | 'firmware'
    | 'frostschutz'
    | 'fehlercode'
    | 'bezeichnung'
    | 'unterzeile'
    | 'ventil'
    | 'ventilZustand'}${number}`;

export interface HeatingServiceMessagesFieldsRxData {
    /** The widget's own name in its Kartenkopf; unset shows the translated type name. */
    bezeichnung?: string;
    /** Optional second line of the Kartenkopf. */
    unterzeile?: string;
    /**
     * Number of devices (list entries).
     *
     * @default 0
     */
    eintragAnzahl?: number;
    /** Number of valves in the valve list (`ventil1…ventilN`). */
    ventilAnzahl?: number;
    /** The central unit's duty cycle in percent, shown in the footer while bound. */
    dutyCycleZentrale?: string;
    /** The Homematic-Zusatz „Servicemeldungen der Zentrale“. */
    servicemeldungenZentrale?: boolean;
    /** Where the Zusatz looks: the beginning of an object id; empty means every hm-rpc instance. */
    suchbereich?: string;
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
    /**
     * While no Meldung stands, Voll lists the watched devices instead of „Keine Meldungen“.
     *
     * @default false
     */
    geraeteOhneMeldung?: boolean;
    /** The devices' bindings and texts, the valves, and the Wertezuordnungen, by their generated names. */
    [key: HeatingDeviceEntryKey]: string | undefined;
    [key: `ventil${number}Zone`]: number | undefined;
    [key: `${string}Zuordnung`]: Record<string, unknown> | string | undefined;
}
