/**
 * Verlauf field definitions (heating family, ADR-0118 Nachtrag 2026-11-29, ADR-0123).
 *
 * @remarks
 * The scaffold of the type: its Kartenkopf texts and its widget values. The zone binding (main
 * Bedeutung `ist`, then `soll` and the valve list) joins with the type's own ticket; its objects are
 * typed by the `${string}Object` index of the common-object fields.
 */
export interface HeatingHistoryFieldsRxData {
    /** The widget's name in its Kartenkopf; unset shows the translated type name. */
    bezeichnung?: string;
    /** Optional second line of the Kartenkopf. */
    unterzeile?: string;
    /** The main Bedeutung: the zone's measured temperature. */
    ist?: string;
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
