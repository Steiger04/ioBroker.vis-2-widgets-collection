import type { DateTimeClockFieldsRxData } from './date-time-fields';

/** The Deutungen of an entry (ADR-0131): how its state turns into a Bezugspunkt. */
export type PointDeutung = 'zeitpunkt' | 'restdauer' | 'aenderung' | 'aktualisierung' | 'termin';

/** The keys of entry n (ADR-0121: the number stands before every suffix). */
type PointEntryKey = `${
    | 'bezeichnung'
    | 'symbol'
    | 'datenpunkt'
    | 'deutung'
    | 'form'
    | 'einheit'
    | 'gesamtdauer'
    | 'suchwort'
    | 'aufloesung'
    | 'nachAblauf'
    | 'bedingung'}${number}`;

/**
 * Zeitpunkte field definitions (date-and-time family, ADR-0127, ADR-0131): the family fields that act in it, the
 * widget's own and the fields of its numbered entries. Time and date of the Tagesblick do not act here: only the
 * Stundenformat of the Unterzeile, the zone and the clock.
 */
export interface DateTimePointsFieldsRxData extends Pick<
    DateTimeClockFieldsRxData,
    'stundenformat' | 'zeitzone' | 'zeitquelle'
> {
    /**
     * The order of the rows: as in the list, or by time.
     *
     * @default 'fest'
     */
    reihenfolge?: 'fest' | 'zeit';
    /**
     * Whether a row names its Bezugspunkt below its name.
     *
     * @default true
     */
    unterzeileZeigen?: boolean;
    /**
     * How many entries the list holds (0–99).
     *
     * @default 0
     */
    eintragAnzahl?: number;
    [key: PointEntryKey]: string | undefined;
    [key: `ausKommentar${number}`]: boolean | undefined;
    [key: `warnschwelle${number}`]: number | string | undefined;
    [key: `warnschwelle${number}Einheit`]: string | undefined;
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
