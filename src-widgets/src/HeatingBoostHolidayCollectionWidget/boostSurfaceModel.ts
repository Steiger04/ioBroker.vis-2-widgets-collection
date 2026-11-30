/**
 * What the Boost surface of Boost und Urlaub shows and writes (stage-3 spec „Boost und Urlaub (Typ)“,
 * ADR-0120 Nachtrag 2026-11-29).
 *
 * @module HeatingBoostHolidayCollectionWidget/boostSurfaceModel
 * @remarks
 * A pure module over the Heizzonen-Lesung and the zone's status (`lib/heating/zoneStatus`):
 * - **Duration pills** 5, 10, 15 and 30 min exist only while a writable Boost-Dauer with its unit is
 *   bound (ADR-0120 Nachtrag 2026-11-29): each writes its minutes in that unit
 *   (`lib/heating/duration`), and a pill whose device value lies outside the duration's own limits
 *   does not exist — the device would refuse it.
 *   Without them the card says „Dauer wie am Gerät eingestellt“.
 * - **The reported duration** (Boost-Dauer reported, with its unit) preselects its pill and gives the
 *   ring its full circle.
 * - **Start** writes the ordered sequence duration (where a pill is chosen), then Boost = an
 *   (`lib/heating/useOrderedWrite`); it exists only while Boost is writable and maps `an`.
 * - **End** follows the family's Boost rule (`lib/heating/boostStep`): „Boost beenden“ while bound,
 *   else Boost = aus; it exists only while that target is writable and maps its value.
 * - **Ring:** its full circle is the chosen or reported duration, else the first remaining time
 *   reported since the start — never less than the remaining time it shows.
 *
 * Without a writable start or end the surface only shows (guard rail „Gemeldet statt behauptet“).
 */
import { boostStep, type BoostStep } from '../lib/heating/boostStep';
import { deviceDuration, durationMs } from '../lib/heating/duration';
import type { WriteStep } from '../lib/heating/useOrderedWrite';
import type { ZoneReading } from '../lib/heating/zoneReading';
import type { ZoneStatus } from '../lib/heating/zoneStatus';

/** The minutes of the duration pills, in display order (the design canvas). */
export const BOOST_PILL_MINUTES = [5, 10, 15, 30] as const;

/** One duration pill: its minutes and the device value it writes into the Boost-Dauer. */
export interface BoostDurationPill {
    readonly minutes: number;
    readonly value: number;
}

/** What the Boost surface shows and may write. */
export interface BoostSurfaceModel {
    /** Boost runs (the status rule's „Boost läuft“). */
    readonly running: boolean;
    /** The running Boost's remaining time (ms), counted on from its last report; none while unknown. */
    readonly remaining?: number;
    /** The duration pills; none without a writable Boost-Dauer with its unit. */
    readonly pills?: readonly BoostDurationPill[];
    /** The reported Boost-Dauer (ms); none while unbound, not reported or without unit. */
    readonly reported?: number;
    /** The minutes of the pill the reported duration preselects; none where it matches no pill. */
    readonly preselected?: number;
    /** Whether a tap starts Boost: Boost is writable and maps `an`, and Boost does not run. */
    readonly canStart: boolean;
    /** The step that ends the running Boost; none while Boost does not run or its target is not writable. */
    readonly end?: WriteStep;
}

/** Whether a step's target is writable and maps its neutral value. */
const writes = (zone: ZoneReading, step: BoostStep): boolean => {
    const target = zone.meaning(step.field);
    return target.writable && target.writeValue(step.neutral) !== undefined;
};

/** The duration pills of a writable Boost-Dauer with its unit, inside its limits. */
function pillsOf(zone: ZoneReading): BoostDurationPill[] | undefined {
    const duration = zone.meaning('boostDauer');
    const unit = duration.mapping?.einheit;
    if (!duration.writable || !unit) {
        return undefined;
    }
    const { minValue, maxValue } = duration.object;
    return BOOST_PILL_MINUTES.flatMap(minutes => {
        const value = deviceDuration(minutes, unit);
        const inside =
            value !== undefined &&
            (typeof minValue !== 'number' || value >= minValue) &&
            (typeof maxValue !== 'number' || value <= maxValue);
        return inside ? [{ minutes, value }] : [];
    });
}

/**
 * The Boost surface of a Heizzone.
 *
 * @param zone - The Heizzonen-Lesung of the zone.
 * @param status - The zone's status: whether Boost runs, and its remaining time.
 * @returns What the surface shows and may write.
 */
export function boostSurface(
    zone: ZoneReading,
    status: Pick<ZoneStatus, 'boosting' | 'boostRemaining'>,
): BoostSurfaceModel {
    const running = status.boosting;
    const duration = zone.meaning('boostDauer');
    const unit = duration.mapping?.einheit;
    const reported =
        duration.kind === 'reported' && duration.number !== undefined && unit
            ? durationMs(duration.number, unit)
            : undefined;
    const pills = pillsOf(zone);
    const preselected = pills?.find(pill => reported !== undefined && pill.minutes * 60_000 === reported)?.minutes;
    const stop = boostStep(zone, true);

    return {
        running,
        ...(status.boostRemaining === undefined ? {} : { remaining: status.boostRemaining }),
        ...(pills ? { pills } : {}),
        ...(reported === undefined ? {} : { reported }),
        ...(preselected === undefined ? {} : { preselected }),
        canStart: !running && writes(zone, boostStep(zone, false)),
        ...(running && writes(zone, stop) ? { end: stop } : {}),
    };
}

/**
 * The ordered sequence „Boost starten“ writes: the chosen duration, then Boost = an.
 *
 * @param model - The Boost surface.
 * @param minutes - The minutes of the chosen pill; none for the device's own duration.
 * @returns The steps, the trigger last.
 */
export function boostStartSteps(model: BoostSurfaceModel, minutes: number | undefined): WriteStep[] {
    const pill = model.pills?.find(candidate => candidate.minutes === minutes);
    return [...(pill ? [{ field: 'boostDauer' as const, value: pill.value }] : []), { field: 'boost', neutral: 'an' }];
}

/**
 * The full circle of the ring (ms): the chosen or reported duration, else the first remaining time
 * reported since the start (`peak`, the largest seen while Boost runs) — never less than the remaining
 * time it shows.
 *
 * @param model - The Boost surface.
 * @param chosen - The minutes of the chosen pill; none without.
 * @param peak - The largest remaining time seen since Boost started (ms); none without.
 * @returns The full circle; none while nothing is known.
 */
export function boostFullCircle(
    model: BoostSurfaceModel,
    chosen: number | undefined,
    peak: number | undefined,
): number | undefined {
    const base = chosen === undefined ? model.reported : chosen * 60_000;
    const full = Math.max(base ?? 0, peak ?? 0, model.remaining ?? 0);
    return full > 0 ? full : undefined;
}
