/**
 * What the Boost surface of Boost und Urlaub shows and writes (stage-3 spec „Boost und Urlaub (Typ)“,
 * ADR-0120 Nachtrag 2026-11-29).
 *
 * @module widgets/families/heating/HeatingBoostHolidayCollectionWidget/boostSurfaceModel
 * @remarks
 * A pure module over the Heizzonen-Lesung and the zone's status (`widgets/families/heating/shared/zoneStatus`):
 * - **Duration pills** 5, 10, 15 and 30 min exist only while a writable Boost-Dauer with its unit is
 *   bound (ADR-0120 Nachtrag 2026-11-29): each writes its minutes in that unit
 *   (`widgets/families/heating/HeatingBoostHolidayCollectionWidget/duration`), and a pill whose device value lies outside the duration's own limits
 *   does not exist — the device would refuse it.
 *   Without them the card says „Dauer wie am Gerät eingestellt“.
 * - **The reported duration** (Boost-Dauer reported, with its unit) preselects its pill and gives the
 *   ring its full circle.
 * - **Start** writes the ordered sequence duration (where a pill is chosen), then Boost = an
 *   (`widgets/families/heating/shared/useOrderedWrite`); it exists only while that step exists.
 * - **End** follows the family's Boost rule (`widgets/families/heating/shared/boostStep`): „Boost beenden“ while bound,
 *   else Boost = aus; it exists only while that step exists.
 *
 * Whether a step exists — a pill's duration, the start, the end — is the write module's step question
 * (`stepWrite`, ADR-0120 Nachtrag 2026-11-30 K5); the surface offers only steps that exist.
 * - **Ring:** its full circle is the chosen or reported duration, else the first remaining time
 *   reported since the start — never less than the remaining time it shows.
 *
 * Without a writable start or end the surface only shows (guard rail „Gemeldet statt behauptet“).
 */
import { boostStep } from '@/widgets/families/heating/shared/boostStep';
import { deviceDuration } from './duration';
import { stepWrite, type WriteStep } from '@/widgets/families/heating/shared/useOrderedWrite';
import type { ZoneReading } from '@/widgets/families/heating/shared/zoneReading';
import type { ZoneStatus } from '@/widgets/families/heating/shared/zoneStatus';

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

/** The duration pills of a writable Boost-Dauer with its unit, inside its limits. */
function pillsOf(zone: ZoneReading): BoostDurationPill[] | undefined {
    const duration = zone.meaning('boostDauer');
    const unit = duration.mapping?.einheit;
    if (!unit) {
        return undefined;
    }
    const { minValue, maxValue } = duration.object;
    const pills: BoostDurationPill[] = [];
    for (const minutes of BOOST_PILL_MINUTES) {
        const value = deviceDuration(minutes, unit);
        if (value === undefined) {
            continue;
        }
        const target = stepWrite(zone, { field: 'boostDauer', value });
        if (!target.exists && target.reason !== 'noValue') {
            // Unbound or not writable: there is no Boost-Dauer to write.
            return undefined;
        }
        const inside =
            (typeof minValue !== 'number' || value >= minValue) && (typeof maxValue !== 'number' || value <= maxValue);
        if (target.exists && inside) {
            pills.push({ minutes, value });
        }
    }
    return pills;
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
    const reported = zone.meaning('boostDauer').duration;
    const pills = pillsOf(zone);
    const preselected = pills?.find(pill => reported !== undefined && pill.minutes * 60_000 === reported)?.minutes;
    const stop = running ? boostStep(zone, true) : undefined;

    return {
        running,
        ...(status.boostRemaining === undefined ? {} : { remaining: status.boostRemaining }),
        ...(pills ? { pills } : {}),
        ...(reported === undefined ? {} : { reported }),
        ...(preselected === undefined ? {} : { preselected }),
        canStart: !running && boostStep(zone, false) !== undefined,
        ...(stop ? { end: stop } : {}),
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
