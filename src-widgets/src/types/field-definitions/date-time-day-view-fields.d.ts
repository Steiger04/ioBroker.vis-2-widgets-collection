import type {
    DateTimeClockFieldsRxData,
    DateTimeEventsFieldsRxData,
    DateTimeLocationFieldsRxData,
} from './date-time-fields';

/**
 * Uhr und Tagesblick field definitions (date-and-time family, ADR-0127): every group of the family, and its own.
 */
export interface DateTimeDayViewFieldsRxData
    extends DateTimeClockFieldsRxData, DateTimeLocationFieldsRxData, DateTimeEventsFieldsRxData {
    /**
     * How the sun is shown; only the Tagesblick has Sonnendarstellungen (ADR-0127).
     *
     * @default 'tageskurve'
     */
    sonnendarstellung?: 'tageskurve' | 'himmelsband' | 'himmel' | 'horizont' | 'keine';
    /** The `_calName` of the calendar of the Terminquelle whose entries are Feiertage here (ADR-0139 Nachtrag 2026-12-08). */
    feiertagskalender?: string;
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
