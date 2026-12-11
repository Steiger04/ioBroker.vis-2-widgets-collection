import type { DateTimeClockFieldsRxData, DateTimeEventsFieldsRxData } from './date-time-fields';

/**
 * Kalender field definitions (date-and-time family, ADR-0127, ADR-0139): the family fields of the clock that act in
 * it, the Terminquelle and the Feiertag, the bound date (a Stellwert, ADR-0142) and its own. No seconds, no date
 * format, no moon, no Standort.
 */
export interface DateTimeCalendarFieldsRxData
    extends Pick<DateTimeClockFieldsRxData, 'stundenformat' | 'zeitzone' | 'zeitquelle'>, DateTimeEventsFieldsRxData {
    /** The id of the data point of the chosen date (a Hilfs-OID); without one the Kalender only shows. */
    datum?: string;
    /** The form the date is read and written in (`YYYY-MM-DD`, `DD.MM.YYYY`, `tag` or an own date pattern). */
    datumForm?: string;
    /**
     * Whether days before today are inactive; only with a writable date.
     *
     * @default false
     */
    vergangenheitSperren?: boolean;
    /**
     * Whether the widget only shows, though its date is writable.
     *
     * @default false
     */
    onlyDisplay?: boolean;
    /**
     * Whether the Monatsblatt shows the column of the ISO calendar weeks.
     *
     * @default false
     */
    kalenderwocheZeigen?: boolean;
    /**
     * Whether every day of the Monatsblatt shows its moon — the Mondtage (ADR-0145 no. 5).
     *
     * @default false
     */
    mondtageZeigen?: boolean;
    /** The `_calName` of the calendar of the Terminquelle whose entries are Feiertage here (ADR-0139). */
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
