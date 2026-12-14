/**
 * The ± pair of a Heizzone: one step down and up from its reported set-point, and the write of that
 * set-point (stage-1 spec „Bedienen → Sollwert“; ADR-0120: one Sollwert-Geber).
 *
 * @module widgets/families/heating/shared/setpointSteps
 * @remarks
 * One rule for every heating type that steps a Heizzone's set-point — the Raumthermostat and each
 * list entry of a house type, told apart only by the entry number the Heizzonen-Lesung is bound
 * to: the steps read `soll{n}` and the write goes to `soll{n}`'s data point, never to another.
 * The buttons are `SetpointStepButton`.
 *
 * - **Steps** move the reported set-point by one step of its scale (`setpointScale`: the data
 *   point's real limits, its step, else 0.5 K): locked at the limit they head for and while the
 *   set-point has not reported, and they write only a value other than the reported one. There
 *   are none while the set-point is not writable.
 * - **The write** is the set-point's write chain (`useMeaningWrite`): a step writes debounced.
 */
import { setpointScale, stepDown, stepUp } from './setpointScale';
import { useMeaningWrite, type MeaningWrite } from './useMeaningWrite';
import type { ZoneReading } from './zoneReading';

/** The keys of the steps. */
export type SetpointStepKey = 'down' | 'up';

/** One step of the ± pair. */
export interface SetpointStep<K extends SetpointStepKey = SetpointStepKey> {
    readonly key: K;
    /** The Bedeutung a tap writes. */
    readonly field: 'soll';
    /** The value a tap writes; none where a tap writes nothing now. */
    readonly value?: number;
    /** A step never shows as lit. */
    readonly active: false;
    /** Shown but not to be tapped now: at its limit, or the set-point has not reported. */
    readonly locked: boolean;
}

/** One step down and up. */
export type SetpointSteps = { readonly [K in SetpointStepKey]: SetpointStep<K> };

/**
 * The ± pair of a Heizzone: one step down and up from its reported set-point.
 *
 * @param zone - The Heizzonen-Lesung of the zone, bound to its entry number.
 * @returns Both steps; `undefined` while the set-point is not writable.
 */
export function setpointSteps(zone: ZoneReading): SetpointSteps | undefined {
    const setpoint = zone.meaning('soll');
    if (!setpoint.writable) {
        return undefined;
    }
    const reported = setpoint.number;
    const scale = setpointScale(setpoint.object);
    const step = <K extends SetpointStepKey>(key: K): SetpointStep<K> => {
        if (reported === undefined) {
            return { key, field: 'soll', active: false, locked: true };
        }
        const next = key === 'up' ? stepUp(reported, scale) : stepDown(reported, scale);
        return {
            key,
            field: 'soll',
            ...(next === reported ? {} : { value: next }),
            active: false,
            locked: key === 'up' ? reported >= scale.max : reported <= scale.min,
        };
    };
    return { down: step('down'), up: step('up') };
}

/**
 * The write of a Heizzone's set-point — the data point of its entry number's `soll`.
 *
 * @param zone - The Heizzonen-Lesung of the zone, bound to its entry number.
 * @returns The write; nothing is written while the set-point is not writable.
 */
export function useSetpointWrite(zone: ZoneReading): MeaningWrite {
    return useMeaningWrite(zone.meaning('soll'));
}

/**
 * Steps the set-point: writes the step's value, debounced; nothing for a step without a value.
 *
 * @param steps - The ± pair; none while the set-point is not writable.
 * @param write - The set-point's write ({@link useSetpointWrite}).
 * @param direction - Down or up.
 */
export function stepSetpoint(steps: SetpointSteps | undefined, write: MeaningWrite, direction: SetpointStepKey): void {
    const value = steps?.[direction].value;
    if (value !== undefined) {
        write(value);
    }
}
