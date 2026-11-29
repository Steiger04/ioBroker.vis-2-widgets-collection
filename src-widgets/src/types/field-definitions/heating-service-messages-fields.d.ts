/**
 * Servicemeldungen field definitions (heating family, ADR-0118 Nachtrag 2026-11-29, ADR-0121, ADR-0123).
 *
 * @remarks
 * The scaffold of the type: its Kartenkopf texts and its widget values. Its devices are list
 * entries — the device binding with their number before every suffix (`erreichbarkeit3`,
 * `bezeichnung3`), counted by `eintragAnzahl` — and join with the type's own tickets, as do the
 * Homematic-Zusatz switch `servicemeldungenZentrale` and its `suchbereich`.
 */
export interface HeatingServiceMessagesFieldsRxData {
    /** The widget's own name in its Kartenkopf; unset shows the translated type name. */
    bezeichnung?: string;
    /** Optional second line of the Kartenkopf. */
    unterzeile?: string;
    /** Number of devices (list entries). */
    eintragAnzahl?: number;
    /** The Homematic-Zusatz „Servicemeldungen der Zentrale“. */
    servicemeldungenZentrale?: boolean;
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
}
