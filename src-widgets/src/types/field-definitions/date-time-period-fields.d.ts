import type { DateTimeClockFieldsRxData } from './date-time-fields';

/**
 * Zeitraum field definitions (date-and-time family, ADR-0127, ADR-0137, ADR-0142): Von and Bis as Kalendertage,
 * Tageszeiten or Zeitpunkte, optional Wochentage (Tageszeiten) and Aktiv — Stellwerte the widget writes when it is
 * operated —, its operating options and the family fields that act in it: the Stundenformat (not for
 * Kalendertage), the zone and the clock.
 */
export interface DateTimePeriodFieldsRxData extends Pick<
    DateTimeClockFieldsRxData,
    'stundenformat' | 'zeitzone' | 'zeitquelle'
> {
    /** The name of the Zeitraum: the top line of its content. */
    bezeichnung?: string;
    /**
     * How Von and Bis are read and written: `kalendertage`, `tageszeiten`, `zeitpunkte`. As stored: an Art this
     * version does not know stays, and leaves Von and Bis unreadable.
     *
     * @default 'kalendertage'
     */
    art?: string;
    /** The state of Von (a Hilfs-OID). */
    von?: string;
    /** The stored form of Von, by the Art (ADR-0137 Nr. 2). */
    vonForm?: string;
    /** The state of Bis (a Hilfs-OID). */
    bis?: string;
    /** The stored form of Bis, by the Art. */
    bisForm?: string;
    /** The state of the Wochentage of Tageszeiten: a JSON list, 0 = Sunday, or BYDAY codes (ADR-0132). */
    wochentage?: string;
    /** The stored form of the Wochentage: `liste` or `kuerzel` (ADR-0132 Nachtrag 2026-12-11). */
    wochentageForm?: string;
    /** The state of Aktiv: a truth value (ADR-0137 Nr. 6). */
    aktiv?: string;
    /**
     * The step of the minutes in the Stellfläche: 1, 5, 10, 15 or 30.
     *
     * @default '5'
     */
    minutenschritt?: '1' | '5' | '10' | '15' | '30';
    /**
     * Whether the Dauer-Pillen stand on face and Stellfläche.
     *
     * @default true
     */
    dauerPillenZeigen?: boolean;
    /**
     * Whether days before today and moments before now cannot be chosen (Kalendertage, Zeitpunkte).
     *
     * @default false
     */
    vergangenheitSperren?: boolean;
    /**
     * Whether a write switches Aktiv on as its last step while it is off.
     *
     * @default false
     */
    beimAendernEinschalten?: boolean;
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
