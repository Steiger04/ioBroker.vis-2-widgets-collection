/**
 * Verlauf field definitions (heating family, ADR-0118 Nachtrag 2026-11-29, ADR-0123).
 *
 * @remarks
 * The zone binding: main Bedeutung `ist`, then `soll`, each an id field with its `<field>Object`
 * (typed by the `${string}Object` index of the common-object fields); the valve list is
 * `ventil1…ventilN` with `ventil{m}Object`, counted by `ventilAnzahl`.
 */
export interface HeatingHistoryFieldsRxData {
    /** The widget's name in its Kartenkopf; unset shows the translated type name. */
    bezeichnung?: string;
    /** Optional second line of the Kartenkopf. */
    unterzeile?: string;
    /** The main Bedeutung: the zone's measured temperature. */
    ist?: string;
    /** The set point. */
    soll?: string;
    /**
     * Number of valves in the valve list (`ventil1…ventilN`).
     *
     * @default 0
     */
    ventilAnzahl?: number;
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
    /** Valve values by their generated names. */
    [key: `ventil${number}`]: string | undefined;
}
