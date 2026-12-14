import type { DateTimeClockFieldsRxData } from './date-time-fields';

/**
 * An Ort of the Weltzeit, unnumbered: Ort n stores its fields with its number (`bezeichnung2`, `zeitzone2`).
 */
export interface WorldClockPlace {
    /** Its name; empty is the city of its zone. */
    bezeichnung?: string;
    /** The IANA name of its zone; empty is the widget's zone. It cannot be bound. */
    zeitzone?: string;
}

/**
 * Weltzeit field definitions (date-and-time family, ADR-0127): the family fields of the clock that act in it, and
 * its own. No seconds and no date.
 */
export interface DateTimeWorldClockFieldsRxData extends Pick<
    DateTimeClockFieldsRxData,
    'doppelpunktBlinken' | 'blinktempo' | 'stundenformat' | 'zeitzone' | 'zeitquelle'
> {
    /**
     * Whether a strip of day and night stands below each Ort, after the sun at the principal place of its zone.
     *
     * @default true
     */
    tagesleisteZeigen?: boolean;
    /**
     * Whether the time difference and the word of the day stand below each name.
     *
     * @default true
     */
    unterzeileZeigen?: boolean;
    /**
     * Whether the time of an Ort stands quieter where the sun is below the horizon.
     *
     * @default true
     */
    nachtsAbdunkeln?: boolean;
    /**
     * The number of Orte (0–99); Ort n stores `bezeichnung{n}` and `zeitzone{n}`.
     *
     * @default 1
     */
    ortAnzahl?: number;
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
