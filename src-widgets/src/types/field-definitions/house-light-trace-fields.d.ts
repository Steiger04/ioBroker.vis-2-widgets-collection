/**
 * Lichtspur field definitions (house family, ADR-0147). The devices are no fields: they stand in the device list of the
 * installation.
 */
export interface HouseLightTraceFieldsRxData {
    /** The widget's name in its Kartenkopf; unset shows the translated type name. */
    bezeichnung?: string;
    /**
     * The upper bound of the size stages: `einfach` never shows more than Einfach.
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
