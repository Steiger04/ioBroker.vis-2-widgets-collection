/**
 * Gerätestatus field definitions (heating family, ADR-0118 Nachtrag 2026-11-29, ADR-0123).
 *
 * @remarks
 * One device bound per Bedeutung of the device subset, the main Bedeutung `erreichbarkeit`; every
 * Bedeutung is an id field with its `<field>Object` (typed by the `${string}Object` index of the
 * common-object fields), a Wertezuordnung is stored under `<bedeutung>Zuordnung`. The valve list is
 * `ventil1…ventilN` with `ventil{m}Object`, counted by `ventilAnzahl`, without a zone reference; each
 * valve may carry its Ventilzustand `ventilZustand{m}` with its object and Wertezuordnung. The
 * Homematic-Zusatz switch `servicemeldungenZentrale` looks at the bound device.
 */
export interface HeatingDeviceStatusFieldsRxData {
    /** The device's name in its Kartenkopf; unset shows the translated type name. */
    bezeichnung?: string;
    /** Optional second line of the Kartenkopf. */
    unterzeile?: string;
    /** The main Bedeutung: the device's reachability. */
    erreichbarkeit?: string;
    /** An earlier radio failure (sticky unreach). */
    funkausfallFrueher?: string;
    /** The radio level at the device, in dBm. */
    funkGeraet?: string;
    /** The radio level at the central unit, in dBm. */
    funkZentrale?: string;
    /** The device's duty-cycle limit reached. */
    dutyCycle?: string;
    /** Low battery. */
    batterieSchwach?: string;
    /** Battery level (voltage or percent). */
    batteriestand?: string;
    /** Configuration pending. */
    konfigurationAusstehend?: string;
    /** Firmware update available. */
    firmware?: string;
    /** Frost protection active. */
    frostschutz?: string;
    /** Error code. */
    fehlercode?: string;
    /**
     * Number of valves in the valve list (`ventil1…ventilN`).
     *
     * @default 0
     */
    ventilAnzahl?: number;
    /**
     * The Homematic-Zusatz „Servicemeldungen der Zentrale“ for the bound device; no Suchbereich.
     *
     * @default false
     */
    servicemeldungenZentrale?: boolean;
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
    /** Valve values and their Ventilzustand, by their generated names. */
    [key: `ventil${number}`]: string | undefined;
    [key: `ventilZustand${number}`]: string | undefined;
    /** The Wertezuordnungen, by their generated names. */
    [key: `${string}Zuordnung`]: Record<string, unknown> | string | undefined;
}
