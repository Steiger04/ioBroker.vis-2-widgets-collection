/**
 * The Lichtphasen of the Tagesring (ADR-0145 no. 4): their fixed colours and names, the band of a day around the ring
 * and the next changes.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/ringLightPhases
 * @remarks
 * The phases and their changes are the family's (`widgets/families/datetime/DateTimeDayRingCollectionWidget/lightPhases`). The band goes by the clock in the
 * widget's zone, as the sky of the 24-hour ring does (`ringAxis`): midnight at the bottom, noon at the top; an hour the
 * clock repeats keeps the colours it had the first time. The colours are the same in every theme and never the
 * theme's: Tag light blue, Goldene Stunde orange, Blaue Stunde blue, the twilights and the night darker and darker
 * blue; the band lies between the neutral hairlines of the track, so it holds its shape on any card. Pure, but for a
 * small store of the days last counted.
 */
import { daySpanOf } from '@/widgets/families/datetime/shared/calendarDay';
import { lightPhasesOf, type LightPhase, type LightPhaseChange } from './lightPhases';
import type { DaySun } from '@/widgets/families/datetime/shared/sunCore';
import { clockMinutesOf } from './ringAxis';

/** The colour of each Lichtphase, the same in every theme. */
export const LIGHT_PHASE_COLORS: Readonly<Record<LightPhase, string>> = {
    day: '#7cc0f0',
    goldenHour: '#f2a64a',
    blueHour: '#3f68c4',
    nauticalTwilight: '#2c4488',
    astronomicalTwilight: '#1e2b5e',
    night: '#141b3a',
};

/** The key of the name of each Lichtphase. */
export const LIGHT_PHASE_NAMES: Readonly<Record<LightPhase, string>> = {
    day: 'datetime_lichtphase_tag',
    goldenHour: 'datetime_lichtphase_goldene_stunde',
    blueHour: 'datetime_lichtphase_blaue_stunde',
    nauticalTwilight: 'datetime_lichtphase_nautische_daemmerung',
    astronomicalTwilight: 'datetime_lichtphase_astronomische_daemmerung',
    night: 'datetime_lichtphase_nacht',
};

/** Minutes on a clock in a day. */
const MINUTES_OF_DAY = 24 * 60;

/** An angle of the band in degrees, to a hundredth. */
const degreesOf = (minutes: number): number => Math.round((minutes / MINUTES_OF_DAY) * 36000) / 100;

/** The Lichtphasen of a day and of the next one. */
export interface LightPhasesAround {
    /** The phase the day starts in. */
    readonly first: LightPhase;
    /** The changes of the day and of the next one, in order. */
    readonly changes: readonly LightPhaseChange[];
}

/** The days counted last, by place, start and zone: the parts of one ring and the rings of a view share them. */
const counted = new Map<string, LightPhasesAround>();

/** How many days are kept. */
const KEPT = 16;

/**
 * The Lichtphasen of a day and of the next one, the same for the band, the Ringmitte and the changes: each draws what
 * the others say. Where the phase changes at midnight itself, the change stands at the start of the next day.
 *
 * @param day - The day with its place (`widgets/families/datetime/shared/sunCore`).
 * @param zone - The IANA name of the widget's zone.
 * @returns Its first phase and the changes of both days.
 */
export function lightPhasesAround(day: DaySun['day'], zone: string): LightPhasesAround {
    const key = `${day.place.latitude} ${day.place.longitude} ${day.from} ${zone}`;
    const known = counted.get(key);
    if (known) {
        return known;
    }
    const today = lightPhasesOf(day.from, day.to, day.place);
    const next = daySpanOf({ at: day.to, zone });
    const tomorrow = lightPhasesOf(next.from, next.to, day.place);
    const last = today.changes[today.changes.length - 1]?.phase ?? today.first;
    const around: LightPhasesAround = {
        first: today.first,
        changes: [
            ...today.changes,
            ...(tomorrow.first === last ? [] : [{ at: next.from, phase: tomorrow.first }]),
            ...tomorrow.changes,
        ],
    };
    if (counted.size >= KEPT) {
        counted.delete(counted.keys().next().value as string);
    }
    counted.set(key, around);
    return around;
}

/**
 * The band of a day around the ring: each phase from its change to the next, by the clock.
 *
 * @param day - The day with its place.
 * @param zone - The IANA name of the widget's zone.
 * @returns A conic gradient from midnight at the bottom clockwise, with a hard edge at each change.
 */
export function lightPhaseBandOf(day: DaySun['day'], zone: string): string {
    const { first, changes } = lightPhasesAround(day, zone);
    const stretches: { phase: LightPhase; from: number }[] = [{ phase: first, from: 0 }];
    for (const { at, phase } of changes.filter(change => change.at < day.to)) {
        // An hour the clock repeats goes back on the clock: what comes again stays where the band already is.
        const from = Math.max(clockMinutesOf(at, zone), stretches[stretches.length - 1].from);
        stretches.push({ phase, from });
    }
    const stops = stretches.map(
        ({ phase, from }, index) =>
            `${LIGHT_PHASE_COLORS[phase]} ${degreesOf(from)}deg ${degreesOf(stretches[index + 1]?.from ?? MINUTES_OF_DAY)}deg`,
    );
    return `conic-gradient(from 180deg, ${stops.join(', ')})`;
}

/**
 * The Lichtphase at a moment of the day, as the band shows it.
 *
 * @param phases - The phases of the day ({@link lightPhasesAround}).
 * @param phases.first - The phase the day starts in.
 * @param phases.changes - The changes of the day and of the next one.
 * @param at - The moment in ms; a change in its minute has happened.
 * @returns The phase.
 */
export const lightPhaseAt = ({ first, changes }: LightPhasesAround, at: number): LightPhase =>
    changes.filter(change => change.at <= at).pop()?.phase ?? first;

/**
 * The next changes after a moment.
 *
 * @param phases - The phases of the day ({@link lightPhasesAround}).
 * @param phases.changes - The changes of the day and of the next one.
 * @param at - The moment in ms; a change in its minute has happened.
 * @param count - How many at most.
 * @returns The changes; fewer where the two days have fewer.
 */
export const nextChangesOf = ({ changes }: LightPhasesAround, at: number, count: number): readonly LightPhaseChange[] =>
    changes.filter(change => change.at > at).slice(0, count);
