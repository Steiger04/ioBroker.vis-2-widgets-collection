/**
 * What starts and what ends a Boost of a Heizzone (stage-1 spec „Bedienen“, ADR-0120 „Boost läuft“
 * and its Nachtrag 2026-11-29).
 *
 * @module widgets/families/heating/shared/boostStep
 * @remarks
 * One rule for every heating type that starts or ends a Boost — the Raumthermostat's segment and
 * Boost und Urlaub's Boost surface:
 * - **Start:** `boost` = `an` — with the device's duration, or after the duration a type writes first
 *   (an ordered write, `widgets/families/heating/shared/useOrderedWrite`).
 * - **End:** `boostBeenden` = `beenden` while it is bound, else `boost` = `aus`.
 *
 * The step names a Bedeutung and a neutral value, and exists only where the write module's step
 * question says so (`widgets/families/heating/shared/useOrderedWrite` `stepExists`, ADR-0120 Nachtrag 2026-11-30 K5):
 * without it there is no Boost to start or end. Pure.
 */
import { stepExists } from './useOrderedWrite';
import type { NeutralKey } from './meaningCatalog';
import type { ZoneReading } from './zoneReading';

/** The step a tap on Boost takes: a Bedeutung of the zone and the neutral value it writes. */
export interface BoostStep {
    readonly field: 'boost' | 'boostBeenden';
    readonly neutral: Extract<NeutralKey, 'an' | 'aus' | 'beenden'>;
}

/**
 * The step that starts a Boost, or ends the running one.
 *
 * @param zone - The Heizzonen-Lesung of the zone.
 * @param boosting - Whether Boost runs (the status rule's „Boost läuft“).
 * @returns The Bedeutung and the neutral value a tap writes; none where that step does not exist.
 */
export function boostStep(zone: ZoneReading, boosting: boolean): BoostStep | undefined {
    let step: BoostStep = { field: 'boost', neutral: 'an' };
    if (boosting) {
        step =
            zone.meaning('boostBeenden').kind === 'unbound'
                ? { field: 'boost', neutral: 'aus' }
                : { field: 'boostBeenden', neutral: 'beenden' };
    }
    return stepExists(zone, step) ? step : undefined;
}
