import type {
    DateTimeClockFieldsRxData,
    DateTimeEventsFieldsRxData,
    DateTimeLocationFieldsRxData,
} from './date-time-fields';

/**
 * Tagesring field definitions (date-and-time family, ADR-0127): the family fields that act in it, and its own.
 * The calendar week, the moon and the holiday are the Tagesblick's.
 */
export interface DateTimeDayRingFieldsRxData
    extends
        Pick<
            DateTimeClockFieldsRxData,
            | 'sekundenZeigen'
            | 'doppelpunktBlinken'
            | 'blinktempo'
            | 'stundenformat'
            | 'datumZeigen'
            | 'datumsformat'
            | 'datumsmuster'
            | 'zeitzone'
            | 'zeitquelle'
        >,
        DateTimeLocationFieldsRxData,
        Pick<DateTimeEventsFieldsRxData, 'termine' | 'termineAnzahl'> {
    /**
     * How the day is shown: as the 24-hour ring, as an analogue clock face or as the ring of the Lichtphasen
     * (ADR-0145). No box changes it.
     *
     * @default 'ring'
     */
    darstellung?: 'ring' | 'zifferblatt' | 'lichtphasen';
    /**
     * The numerals of the clock face: none, 12, 3, 6 and 9, or all twelve.
     *
     * @default 'vier'
     */
    ziffern?: 'keine' | 'vier' | 'alle';
    /**
     * Whether the centre of the ring names sunrise and sunset.
     *
     * @default true
     */
    sonnenzeitenZeigen?: boolean;
    /**
     * Whether the appointments of the ring stand below it as a list.
     *
     * @default true
     */
    legendeZeigen?: boolean;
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
