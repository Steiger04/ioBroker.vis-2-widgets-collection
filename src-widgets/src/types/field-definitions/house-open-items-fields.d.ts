/**
 * Noch offen field definitions (house family, ADR-0147). The devices are no fields: they stand in the device list of the
 * installation.
 */
export interface HouseOpenItemsFieldsRxData {
    /** The widget's name in its Kartenkopf; unset shows the translated type name. */
    bezeichnung?: string;
    /**
     * The largest size stage (ADR-0122): `einfach` keeps the name with the chip over the first rows in every box.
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
