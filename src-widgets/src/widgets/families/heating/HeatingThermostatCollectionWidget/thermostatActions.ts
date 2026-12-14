/**
 * The Raumthermostat's actions: what each of its keys writes where, and whether it may (stage-1 spec
 * „Bedienen“; ADR-0120 with its Nachträge, ADR-0118 Nachtrag 2026-11-27 K4).
 *
 * @module widgets/families/heating/HeatingThermostatCollectionWidget/thermostatActions
 * @remarks
 * A pure module over the Heizzonen-Lesung, the status and the widget values `komfort` / `absenk`.
 * Every action names its target Bedeutung, the device value a tap writes, whether it is lit and
 * whether it is locked; the content draws it and hangs the write of its target on it — one state
 * per action (ADR-0120). An action exists only where its step exists — the write module's step
 * question (`widgets/families/heating/shared/useOrderedWrite` `stepWrite`, ADR-0120 Nachtrag 2026-11-30 K5): target
 * bound and writable, a device value it takes („Runtime honesty“).
 *
 * A segment pill exists only for a neutral value its target maps to a device value; a tap writes
 * the first device value of the mapping.
 *
 * - **Absenk / Komfort** write the widget's temperature into the set-point, also while it has not
 *   reported; lit while the reported set-point equals it.
 * - **Aus** (`widgets/families/heating/shared/zoneOff`) goes through the operating mode's value `aus` where its target
 *   maps it, else through the set-point's real minimum; without either there is no Aus. Lit by the
 *   status's rule of the chip „Aus“.
 * - **Auto / Manuell** write the operating mode's target („Betriebsart setzen“ while bound, else
 *   „Betriebsart“); they also end a running Urlaub, as the CCU WebUI does. Lit while the reported
 *   operating mode reads their value — a device value without a mapping lights none.
 * - **Boost** starts with `boost` = `an` (the device's duration). While Boost runs it lights, and a
 *   tap ends it: `boostBeenden` = `beenden` while bound, else `boost` = `aus`. It is there only
 *   while the action a tap takes now is writable.
 * - **Urlaub** shows only while Urlaub runs, lit, with its end where it lies ahead. It is never
 *   started here; where `urlaub` itself is writable a tap writes its `aus`, else it only shows.
 * - **Steps** down and up are the Heizzone's ± pair (`widgets/families/heating/shared/setpointSteps`): one step of the
 *   set-point's scale, locked at the limit they head for and while the set-point has not reported,
 *   and they write only a value other than the reported one.
 * - **Ring** of the dial: a drag writes the value under the pointer into the set-point on release —
 *   the pointer gives the value, so the action names none; locked while the set-point has not
 *   reported.
 */
import optionalNumber from '@/lib/helper/optionalNumber';
import { boostStep } from '@/widgets/families/heating/shared/boostStep';
import {
    setpointSteps,
    type SetpointStepKey,
    type SetpointSteps,
} from '@/widgets/families/heating/shared/setpointSteps';
import { stepWrite, type WriteStep } from '@/widgets/families/heating/shared/useOrderedWrite';
import { operatingModeTarget, zoneOff } from '@/widgets/families/heating/shared/zoneOff';
import type { MeaningField, NeutralKey } from '@/widgets/families/heating/shared/meaningCatalog';
import type { DeviceValue } from '@/widgets/families/heating/shared/valueMapping';
import type { ZoneReading } from '@/widgets/families/heating/shared/zoneReading';
import type { ZoneStatus } from '@/widgets/families/heating/shared/zoneStatus';

/** The Bedeutungen an action of the Raumthermostat writes. */
export type ActionField = Extract<
    MeaningField,
    'soll' | 'betriebsart' | 'betriebsartSetzen' | 'boost' | 'boostBeenden' | 'urlaub'
>;

/** The keys of the pills of Groß. */
export type PillKey = 'absenk' | 'komfort' | 'aus';

/** The keys of the operating-mode segment. */
export type ModeKey = Extract<NeutralKey, 'auto' | 'manuell' | 'boost' | 'urlaub'>;

/** The key of the dial's ring. */
export type RingKey = 'ring';

/** The keys of all actions. */
type ActionKey = PillKey | ModeKey | SetpointStepKey | RingKey;

/** One action of the Raumthermostat. */
export interface ThermostatAction<K extends ActionKey = ActionKey> {
    readonly key: K;
    /** The Bedeutung a tap writes. */
    readonly field: ActionField;
    /** The device value a tap writes; none where a tap writes nothing now (or, the ring, the pointer gives it). */
    readonly value?: DeviceValue;
    /** The reported state equals what the action sets. */
    readonly active: boolean;
    /** Shown but not to be tapped now. */
    readonly locked: boolean;
    /** The end of the running Urlaub, where it lies ahead (ms) — the pill's „bis …“. */
    readonly end?: number;
}

/** All actions of the Raumthermostat. */
export interface ThermostatActions {
    /** The pills of Groß: Absenk, Komfort, Aus — each only where it exists. */
    readonly pills: readonly ThermostatAction<PillKey>[];
    /** The operating-mode segment: Auto, Manuell, Boost, the running Urlaub — each only where it exists. */
    readonly modes: readonly ThermostatAction<ModeKey>[];
    /** One step down and up on the set-point's scale; none while the set-point is not writable. */
    readonly steps?: SetpointSteps;
    /** The ring of the dial; none while the set-point is not writable. */
    readonly ring?: ThermostatAction<RingKey>;
}

/** The widget values the pills write, as stored — read through `optionalNumber` (ADR-0109 Nr. 7). */
export interface ThermostatTemperatures {
    readonly komfort?: unknown;
    readonly absenk?: unknown;
}

/** The status the actions light by. */
export type ActionStatus = Pick<ZoneStatus, 'off' | 'mode' | 'boosting' | 'holiday'>;

/** An action where its step exists: a tap writes the step's device value into its target. */
function actionOf<K extends ActionKey>(
    zone: ZoneReading,
    key: K,
    step: WriteStep & { readonly field: ActionField },
    active: boolean,
): ThermostatAction<K> | undefined {
    const target = stepWrite(zone, step);
    return target.exists ? { key, field: step.field, value: target.value, active, locked: false } : undefined;
}

/** The pills of the operating-mode segment, in display order. */
function modesOf(zone: ZoneReading, status: ActionStatus): ThermostatAction<ModeKey>[] {
    const target = operatingModeTarget(zone);
    const actions = (['auto', 'manuell'] as const).map((key): ThermostatAction<ModeKey> | undefined =>
        actionOf(zone, key, { field: target, neutral: key }, status.mode === key),
    );

    // Start or end: the family's Boost rule (`widgets/families/heating/shared/boostStep`), there only while its step exists.
    const boost = boostStep(zone, status.boosting);
    actions.push(boost && actionOf(zone, 'boost', boost, status.boosting));

    if (status.holiday) {
        const { end } = status.holiday;
        // Urlaub is never started here: where `urlaub` is not writable the pill only shows.
        const holiday: ThermostatAction<ModeKey> = actionOf(
            zone,
            'urlaub',
            { field: 'urlaub', neutral: 'aus' },
            true,
        ) ?? {
            key: 'urlaub',
            field: 'urlaub',
            active: true,
            locked: true,
        };
        actions.push(end === undefined ? holiday : { ...holiday, end });
    }
    return actions.filter(action => action !== undefined);
}

/**
 * The actions of a Raumthermostat.
 *
 * @param zone - The Heizzonen-Lesung of the zone.
 * @param status - The Raumthermostat's status (Aus, operating mode, Boost, Urlaub).
 * @param temperatures - The widget values `komfort` and `absenk`.
 * @returns Every action that exists, in display order.
 */
export function thermostatActions(
    zone: ZoneReading,
    status: ActionStatus,
    temperatures: ThermostatTemperatures,
): ThermostatActions {
    const setpoint = zone.meaning('soll');
    const reported = setpoint.number;

    const pills: ThermostatAction<PillKey>[] = [];
    for (const key of ['absenk', 'komfort'] as const) {
        const value = optionalNumber(temperatures[key]);
        const action =
            value === undefined ? undefined : actionOf(zone, key, { field: 'soll', value }, reported === value);
        if (action) {
            pills.push(action);
        }
    }
    const steps = setpointSteps(zone);
    const off = zoneOff(zone);
    const offAction =
        off &&
        actionOf(
            zone,
            'aus',
            off.kind === 'mode' ? { field: off.field, neutral: 'aus' } : { field: 'soll', value: off.value },
            status.off,
        );
    if (offAction) {
        pills.push(offAction);
    }

    return {
        pills,
        modes: modesOf(zone, status),
        // The steps exist while the set-point is writable — the ring too.
        ...(steps
            ? { steps, ring: { key: 'ring', field: 'soll', active: false, locked: reported === undefined } }
            : {}),
    };
}
