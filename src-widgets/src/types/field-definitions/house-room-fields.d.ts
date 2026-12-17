/**
 * Raum field definitions (house family, ADR-0147). The devices are no fields: they stand in the device list of the
 * installation.
 */
export interface HouseRoomFieldsRxData {
    /** The id of the room in the device list; unset shows how to choose one. Never its name, which may change. */
    raum?: string;
    /** The widget's name in its Kartenkopf; unset shows the name of the room. */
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
