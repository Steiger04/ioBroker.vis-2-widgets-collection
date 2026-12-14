/**
 * The Lichtphasen: six named parts of the day by the height of the sun (ADR-0145 no. 4).
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/lightPhases
 * @remarks
 * Tag above 6°; Goldene Stunde from 6° to −4°; Blaue Stunde to −6°; Nautische Dämmerung to −12°; Astronomische
 * Dämmerung to −18°; Nacht below. The height is that of the sun's centre without the lift of the air
 * (`widgets/families/datetime/shared/sun`), as twilight is counted. A limit belongs to the brighter phase. Like the Himmelstöne they
 * follow the height and not the clock, so a polar day, where some phases never come and one reaches over midnight,
 * needs no rule of its own. Pure.
 */
import { MINUTE } from '@/widgets/families/datetime/shared/durations';
import { sunHeight, type GeoPoint } from '@/widgets/families/datetime/shared/sun';

/** The Lichtphasen, from the day down to the night. */
export const LIGHT_PHASES = [
    'day',
    'goldenHour',
    'blueHour',
    'nauticalTwilight',
    'astronomicalTwilight',
    'night',
] as const;

/** A Lichtphase. */
export type LightPhase = (typeof LIGHT_PHASES)[number];

/** The lowest height of each phase but the night, in degrees. */
const LOWEST = [6, -4, -6, -12, -18] as const;

/**
 * The Lichtphase of a sun height.
 *
 * @param height - The height of the sun in degrees (`widgets/families/datetime/shared/sun`).
 * @returns The phase.
 */
export function lightPhaseOf(height: number): LightPhase {
    const index = LOWEST.findIndex(lowest => height >= lowest);
    return LIGHT_PHASES[index < 0 ? LIGHT_PHASES.length - 1 : index];
}

/** A change of the Lichtphase. */
export interface LightPhaseChange {
    /** When, in ms, to the minute. */
    readonly at: number;
    /** The phase that begins. */
    readonly phase: LightPhase;
}

/** The Lichtphasen of a day. */
export interface LightPhaseDay {
    /** The phase the day starts in. */
    readonly first: LightPhase;
    /** The changes within the day, in order; none on a day that stays in one phase. */
    readonly changes: readonly LightPhaseChange[];
}

/**
 * The Lichtphasen of a day: the phase it starts in and every change.
 *
 * @param from - When the day starts, in ms.
 * @param to - When it ends.
 * @param place - The place.
 * @returns Its first phase and its changes.
 */
export function lightPhasesOf(from: number, to: number, place: GeoPoint): LightPhaseDay {
    const changes: LightPhaseChange[] = [];
    let height = sunHeight(from, place);
    const first = lightPhaseOf(height);
    let phase = first;
    for (let at = from; at + MINUTE <= to; at += MINUTE) {
        const next = sunHeight(at + MINUTE, place);
        const nextPhase = lightPhaseOf(next);
        if (nextPhase !== phase) {
            // The minute nearer to where the sun crosses the limit between them.
            const limit = LOWEST[Math.min(LIGHT_PHASES.indexOf(phase), LIGHT_PHASES.indexOf(nextPhase))];
            const crossing = (height - limit) / (height - next) < 0.5 ? at : at + MINUTE;
            if (crossing < to) {
                changes.push({ at: crossing, phase: nextPhase });
            }
            phase = nextPhase;
        }
        height = next;
    }
    return { first, changes };
}
