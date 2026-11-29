/**
 * Boost und Urlaub field definitions (heating family, ADR-0118 Nachtrag 2026-11-29, ADR-0120, ADR-0123).
 *
 * @remarks
 * The scaffold of the type: its Kartenkopf texts and its widget values. The zone binding (main
 * Bedeutung `soll`, the room-thermostat subset plus `boostDauer`, `urlaubBeginn`,
 * `urlaubTemperatur`, the valve list) joins with the type's own ticket; its objects are typed by the
 * `${string}Object` index of the common-object fields.
 */
export interface HeatingBoostHolidayFieldsRxData {
    /** The zone's name in its Kartenkopf; unset shows the translated type name. */
    bezeichnung?: string;
    /** Optional second line of the Kartenkopf. */
    unterzeile?: string;
    /** The main Bedeutung: the zone's set-point. */
    soll?: string;
    /**
     * Comfort temperature.
     *
     * @default 21
     */
    komfort?: number;
    /**
     * Setback temperature; the holiday temperature starts at it.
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
}
