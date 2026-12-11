import type { DateTimeClockFieldsRxData } from './date-time-fields';

/**
 * Wecker field definitions (date-and-time family, ADR-0127, ADR-0136): its Stellwerte, its options and the family
 * fields of the clock that act in it. No seconds and no date.
 */
export interface DateTimeAlarmFieldsRxData extends Pick<
    DateTimeClockFieldsRxData,
    'stundenformat' | 'zeitzone' | 'zeitquelle'
> {
    /** The name of the Wecker, its top line; none by default. */
    bezeichnung?: string;
    /** The Tageszeit's data point (a Hilfs-OID). */
    tageszeit?: string;
    /** The stored form of the Tageszeit: `HH:mm`, `HH:mm:ss`, `minuten` or an own time pattern. */
    tageszeitForm?: string;
    /** The Wochentage's data point: a JSON list, 0 = Sunday, or BYDAY codes. */
    wochentage?: string;
    /** The stored form of the Wochentage: `liste` or `kuerzel` (ADR-0132 Nachtrag 2026-12-11). */
    wochentageForm?: string;
    /** The Aktiv data point: a truth value. */
    aktiv?: string;
    /**
     * Whether a change of Tageszeit or Wochentage switches Aktiv on.
     *
     * @default false
     */
    beimAendernEinschalten?: boolean;
    /**
     * The step of the minute.
     *
     * @default '5'
     */
    minutenschritt?: '1' | '5' | '10' | '15' | '30';
    /**
     * Whether the widget only shows its Stellwerte.
     *
     * @default false
     */
    onlyDisplay?: boolean;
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
