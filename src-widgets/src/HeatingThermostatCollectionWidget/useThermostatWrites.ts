/**
 * The writes of the Bedeutungen the Raumthermostat's actions target (ADR-0120: one state per
 * action).
 *
 * @module HeatingThermostatCollectionWidget/useThermostatWrites
 * @remarks
 * One write chain (`lib/heating/useMeaningWrite`) per {@link ActionField}, bound to the Bedeutung as
 * the Heizzonen-Lesung reads it: the content hangs the write of an action's target on the action and
 * names no Bedeutung itself. The set-point's write is the one of the Heizzone's ± pair
 * (`lib/heating/setpointSteps`), so ±, ring and pills share one chain. The record's type follows the action module's target list, so a new
 * target cannot be left without its write.
 */
import { useSetpointWrite } from '../lib/heating/setpointSteps';
import { useMeaningWrite, type MeaningWrite } from '../lib/heating/useMeaningWrite';
import type { ZoneReading } from '../lib/heating/zoneReading';
import type { ActionField } from './thermostatActions';

/**
 * The write of every Bedeutung an action of the Raumthermostat targets.
 *
 * @param zone - The Heizzonen-Lesung of the zone.
 * @returns One write per target Bedeutung.
 */
export function useThermostatWrites(zone: ZoneReading): Record<ActionField, MeaningWrite> {
    return {
        // The set-point's write is the Heizzone's (the ± pair's): one chain per state.
        soll: useSetpointWrite(zone),
        betriebsart: useMeaningWrite(zone.meaning('betriebsart')),
        betriebsartSetzen: useMeaningWrite(zone.meaning('betriebsartSetzen')),
        boost: useMeaningWrite(zone.meaning('boost')),
        boostBeenden: useMeaningWrite(zone.meaning('boostBeenden')),
        urlaub: useMeaningWrite(zone.meaning('urlaub')),
    };
}
