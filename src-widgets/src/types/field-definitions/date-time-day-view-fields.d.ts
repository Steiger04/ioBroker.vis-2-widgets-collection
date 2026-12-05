import type { DateTimeFieldsRxData } from './date-time-fields';

/**
 * Uhr und Tagesblick field definitions (date-and-time family, ADR-0127).
 */
export interface DateTimeDayViewFieldsRxData extends DateTimeFieldsRxData {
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
