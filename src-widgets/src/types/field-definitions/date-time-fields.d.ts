/**
 * The fields of the date-and-time family, typed by the source that reads them: a type is made of the groups it
 * names (`widgets/families/datetime/shared/WidgetSources`), and a source reads its group alone. What only one type has is that
 * type's own (ADR-0127).
 */

/**
 * The family fields of the clock (`widgets/families/datetime/shared/clockFields`, `widgets/families/datetime/shared/dateFields`): every type of the family
 * has a group of them (ADR-0129), made of those that act in it; `stundenformat`, `zeitzone` and `zeitquelle` are
 * in each. A type that lacks a field reads it as unset.
 */
export interface DateTimeClockFieldsRxData {
    /**
     * Whether the time of day shows its seconds.
     *
     * @default false
     */
    sekundenZeigen?: boolean;
    /**
     * Whether the colon between the hours and minutes of the running time blinks.
     *
     * @default false
     */
    doppelpunktBlinken?: boolean;
    /**
     * How fast it blinks: lit and out a second each, half a second or a quarter.
     *
     * @default 'normal'
     */
    blinktempo?: 'ruhig' | 'normal' | 'schnell';
    /**
     * The Stundenformat of every time in the widget: as its language writes it, 24 or 12 hours.
     *
     * @default 'sprache'
     */
    stundenformat?: 'sprache' | 'h24' | 'h12';
    /**
     * Whether the date is shown, with its calendar week and the phase of the moon.
     *
     * @default true
     */
    datumZeigen?: boolean;
    /**
     * The Datumsformat (ADR-0128): weekday, day and month, the same with the year or abbreviated, as ioBroker
     * writes dates, or by `datumsmuster`.
     *
     * @default 'lang'
     */
    datumsformat?: 'lang' | 'langJahr' | 'kurz' | 'system' | 'muster';
    /** The pattern of the date, e.g. `DD-MMM`; empty is `DD.MM.YYYY`. */
    datumsmuster?: string;
    /**
     * Whether the calendar week stands beside the date.
     *
     * @default true
     */
    kalenderwocheZeigen?: boolean;
    /**
     * Whether the phase of the moon stands beside the date, as a sign.
     *
     * @default true
     */
    mondZeigen?: boolean;
    /** The IANA name of the zone everything in the widget is shown in; empty is the device's. */
    zeitzone?: string;
    /**
     * The clock everything in the widget goes by: the device's or the ioBroker server's.
     *
     * @default 'geraet'
     */
    zeitquelle?: 'geraet' | 'server';
}

/**
 * The Standort: only a type that shows a sun has it.
 */
export interface DateTimeLocationFieldsRxData {
    /** The latitude of the widget's own Standort, as a number or a text; empty is that of ioBroker. */
    standortBreite?: number | string;
    /** The longitude of the widget's own Standort. */
    standortLaenge?: number | string;
}

/**
 * The group „Termine und Feiertag“ (ADR-0130).
 */
export interface DateTimeEventsFieldsRxData {
    /** The id of the data point with the list of appointments (ADR-0130); without one none are shown. */
    termine?: string;
    /**
     * How many appointments are shown at most (1–10).
     *
     * @default 3
     */
    termineAnzahl?: number;
    /** The id of the data point with the name of the next holiday. */
    feiertagName?: string;
    /** The id of the data point with the date of the next holiday. */
    feiertagDatum?: string;
    /** The id of the data point with the name of today's holiday; it counts on the day it was written. */
    feiertagHeute?: string;
}
