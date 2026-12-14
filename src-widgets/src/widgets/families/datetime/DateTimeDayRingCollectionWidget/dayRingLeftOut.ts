/**
 * What the Tagesring leaves out: what is set up, counts for its Mini-Dialog and is not to be seen.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/dayRingLeftOut
 * @remarks
 * The Zählliste of the Tagesring (ADR-0122 Nachtrag „the Mini-Dialog rule holds for every type of the family that
 * only shows“): lines of the Ringlegende (with legend and Terminquelle set), the Terminbögen, sunrise and sunset
 * (while a Standort holds: not while it is awaited or cannot be used), the date and the seconds. Labels of the drawing — the hours, the numerals, the minute
 * ticks — and the short form of the date count not, nor parts the chosen Darstellung does not have. It hangs on the
 * box and the settings, never on the day. In the Lichtphasen (ADR-0145) the lines of the next changes stand in place of
 * the legend's and the current Lichtphase in place of sunrise and sunset, both while a Standort holds; they have no
 * Terminbögen. Pure.
 */
import { appointmentCountOf } from '@/widgets/families/datetime/shared/appointmentFields';
import { showsLess } from '@/widgets/families/datetime/shared/leftOutReasons';
import type { DateForm, DayRingInput, DayRingSettings } from './dayRingPlan';

/** What is left out of the Zählliste; nothing that is switched off. */
export interface RingLeftOut {
    /** How many lines of the legend set up have no room; in the Lichtphasen of the next changes. */
    readonly legend: number;
    readonly arcs: boolean;
    /** Sunrise and sunset; in the Lichtphasen the current Lichtphase. */
    readonly sun: boolean;
    readonly date: boolean;
    readonly seconds: boolean;
}

/** What a Darstellung shows of the Zählliste; what it does not have is not there. */
export interface CountedShown {
    readonly legend?: number;
    readonly arcs?: boolean;
    readonly sun?: boolean;
    readonly date: DateForm;
    readonly seconds: boolean;
}

/** How many next changes the Lichtphasen list below the ring. */
export const CHANGE_LINES = 3;

/**
 * Whether the settings show the Lichtphasen; no box changes the Darstellung (ADR-0127).
 *
 * @param settings - The settings.
 * @param settings.data - The widget's data.
 * @returns Whether they do.
 */
export const showsLightPhases = ({ data }: Pick<DayRingSettings, 'data'>): boolean =>
    data.darstellung === 'lichtphasen';

/**
 * How many lines of the legend are set up: `termineAnzahl`, with a legend and a Terminquelle; in the Lichtphasen
 * the next changes, with a Standort.
 *
 * @param settings - The settings.
 * @returns The lines.
 */
export function legendLinesOf(settings: DayRingSettings): number {
    const { data, hasAppointments, hasPlace } = settings;
    if (showsLightPhases(settings)) {
        return hasPlace ? CHANGE_LINES : 0;
    }
    return hasAppointments && data.legendeZeigen ? appointmentCountOf(data.termineAnzahl) : 0;
}

/** The parts of the Zählliste: each counts for the Mini-Dialog. */
export const RING_PARTS = {
    legend: 'content',
    arcs: 'content',
    sun: 'content',
    date: 'content',
    seconds: 'content',
} as const;

/**
 * Whether anything is left out: then the whole surface opens the Mini-Dialog (`widgets/families/datetime/shared/leftOutReasons`).
 *
 * @param leftOut - What is left out.
 * @returns Whether there is more to see.
 */
export const isWorthDialog = (leftOut: RingLeftOut): boolean => showsLess(RING_PARTS, leftOut, false);

/**
 * What the ring leaves out of what is set up.
 *
 * @param shown - What it shows.
 * @param settings - The settings.
 * @returns What is missing.
 */
export function ringLeftOutOf(shown: CountedShown, settings: DayRingInput): RingLeftOut {
    const { data, hasAppointments, placeHolds } = settings;
    const phases = showsLightPhases(settings);
    return {
        // The changes count while the Standort holds, as sunrise and sunset do.
        legend: phases && !placeHolds ? 0 : Math.max(0, legendLinesOf(settings) - (shown.legend ?? 0)),
        arcs: !phases && hasAppointments && !shown.arcs,
        sun: placeHolds && (phases || data.sonnenzeitenZeigen) && !shown.sun,
        // The Lichtphasen show no date: none is missing.
        date: !phases && data.datumZeigen && !shown.date,
        seconds: data.sekundenZeigen && !shown.seconds,
    };
}

/**
 * What the clock face leaves out of what is set up: only the date can go; the second hand never does, and the face
 * has no Termine and no sun.
 *
 * @param date - The form of its date.
 * @param settings - The settings.
 * @param settings.data - The widget's data.
 * @returns What is missing.
 */
export const dialLeftOutOf = (date: DateForm, { data }: DayRingSettings): RingLeftOut => ({
    legend: 0,
    arcs: false,
    sun: false,
    date: data.datumZeigen && !date,
    seconds: false,
});
