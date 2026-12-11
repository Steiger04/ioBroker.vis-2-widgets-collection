import type { DateTimeClockFieldsRxData, DateTimeLocationFieldsRxData } from './date-time-fields';

/**
 * Sonne & Mond field definitions (date-and-time family, ADR-0145): the family fields that act in it, and its own.
 * It shows no time of day: of the clock group only what its lines write by.
 */
export interface DateTimeSunMoonFieldsRxData
    extends
        Pick<DateTimeClockFieldsRxData, 'stundenformat' | 'datumsformat' | 'datumsmuster' | 'zeitzone' | 'zeitquelle'>,
        DateTimeLocationFieldsRxData {
    /**
     * What it shows: the moon as a picture, the moon's cycle, or where the sun stands over the house. No box
     * changes it.
     *
     * @default 'mond'
     */
    darstellung?: 'mond' | 'mondzyklus' | 'kompass';
    /**
     * The direction the front of the Kompass's house faces, in degrees clockwise from north (0–359); 180 is south.
     *
     * @default 180
     */
    hausDrehung?: number;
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
