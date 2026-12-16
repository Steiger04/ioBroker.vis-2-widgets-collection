/**
 * Ordered writes at one Sollwert-Geber (ADR-0120, Decision „Ordered writes“ and its Nachtrag
 * 2026-11-29): one user action writes several Bedeutungen of the same Heizzone in a fixed order —
 * parameters first, the trigger last.
 *
 * @module widgets/families/heating/shared/useOrderedWrite
 * @remarks
 * The steps name Bedeutungen of the Heizzonen-Lesung the hook is bound to, so a sequence never
 * reaches another zone or entry (guard rail „Ein Sollwert-Geber“). Each step carries a neutral value,
 * written as the first device value of its Wertezuordnung, or a device value as it is (a time or a
 * duration the writers in `timePoint` and `duration` produced, a temperature). Every value is
 * converted to its object's type, as the write chain does it.
 *
 * - **The step question** ({@link stepWrite}, ADR-0120 Nachtrag 2026-11-30 K5): a step exists while
 *   its Bedeutung is bound and writable and it has a device value (neutral value mapped and not
 *   „nicht vorhanden“, a value its object's type takes). The models of the types ask it and offer
 *   only steps that exist, so an offered action always writes something.
 * - **Skipped:** a step that does not exist — unbound (the device's own default applies), not
 *   writable, or without a device value — is skipped and reported with its reason. A guard only:
 *   the models never hand over such a step.
 * - **No waiting for `ack`:** each write goes out once the backend has taken the one before (the
 *   socket's answer), never after the device has confirmed it; the display follows the reported
 *   values.
 * - **A failed step** (the socket rejects it) ends the sequence: the steps before it stay written,
 *   the rest is not attempted, and the result names it.
 * - **Lock:** while a sequence runs, a second trigger is dropped; `writing` says so for the controls.
 *
 * The write chain per state (`useMeaningWrite`, the set-point's ± chain) stays the way for single
 * values: no optimistic patch and no debounce here.
 */
import { useCallback, useContext, useRef, useState } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import { convertToOidType } from '@/core/state/useValueState';
import type { MeaningField, NeutralKey } from './meaningCatalog';
import type { DeviceValue } from '@/widgets/families/shared/valueMapping';
import type { ZoneReading } from './zoneReading';

import type { OidType } from '@/types';

/** One step of a sequence: a Bedeutung of the zone with a neutral value or a device value. */
export type WriteStep =
    /** Writes the first device value the Bedeutung's Wertezuordnung lists for the neutral value. */
    | { readonly field: MeaningField; readonly neutral: NeutralKey }
    /** Writes the device value as it is (converted to its object's type). */
    | { readonly field: MeaningField; readonly value: DeviceValue };

/** Why a step does not exist (and an ordered write skips it). */
export type SkipReason =
    /** No data point is bound. */
    | 'unbound'
    /** Bound, but not writable (read-only object, display-only widget, stale object). */
    | 'readOnly'
    /** No device value: the neutral value is not mapped or „nicht vorhanden“, or the value does not fit the type. */
    | 'noValue';

/** What a sequence wrote. */
export interface OrderedWriteResult {
    /** The Bedeutungen written, in order. */
    readonly written: readonly MeaningField[];
    /** The steps skipped, in order, with their reason. */
    readonly skipped: readonly { readonly field: MeaningField; readonly reason: SkipReason }[];
    /** The step the backend rejected; the steps after it were not attempted. */
    readonly failed?: { readonly field: MeaningField; readonly error: unknown };
}

/** Writes one value into a data point; settles when the backend has taken it (not on `ack`). */
export type StateWrite = (id: string, value: DeviceValue) => Promise<void>;

/** The answer to the step question: what a step writes where, or why it does not exist. */
export type StepWrite =
    /** The step exists: it writes `value` (in its object's type) into the data point `id`. */
    | { readonly exists: true; readonly id: string; readonly value: DeviceValue }
    /** The step does not exist. */
    | { readonly exists: false; readonly reason: SkipReason };

/**
 * The step question: whether a step exists, and what it writes where.
 *
 * @param zone - The Heizzonen-Lesung of the zone.
 * @param step - The step.
 * @returns The data point and the device value; else why the step does not exist.
 */
export function stepWrite(zone: ZoneReading, step: WriteStep): StepWrite {
    const reading = zone.meaning(step.field);
    if (reading.kind === 'unbound') {
        return { exists: false, reason: 'unbound' };
    }
    if (!reading.writable) {
        return { exists: false, reason: 'readOnly' };
    }
    const raw = 'neutral' in step ? reading.writeValue(step.neutral) : step.value;
    const value = raw === undefined ? undefined : convertToOidType(raw, reading.object.type as OidType | undefined);
    return value === undefined ? { exists: false, reason: 'noValue' } : { exists: true, id: reading.id, value };
}

/**
 * Whether a step exists: its Bedeutung is bound and writable and it has a device value.
 *
 * @param zone - The Heizzonen-Lesung of the zone.
 * @param step - The step.
 * @returns Whether the step writes something.
 */
export const stepExists = (zone: ZoneReading, step: WriteStep): boolean => stepWrite(zone, step).exists;

/**
 * Writes a sequence of steps to the Bedeutungen of one zone, in order.
 *
 * @param zone - The Heizzonen-Lesung of the zone.
 * @param steps - The steps, parameters first, the trigger last.
 * @param write - Writes one value into a data point.
 * @returns What was written, skipped and where the sequence failed.
 */
export async function writeInOrder(
    zone: ZoneReading,
    steps: readonly WriteStep[],
    write: StateWrite,
): Promise<OrderedWriteResult> {
    const written: MeaningField[] = [];
    const skipped: { field: MeaningField; reason: SkipReason }[] = [];
    for (const step of steps) {
        const { field } = step;
        const target = stepWrite(zone, step);
        if (!target.exists) {
            // A guard only: the models offer steps that exist.
            skipped.push({ field, reason: target.reason });
            continue;
        }
        try {
            // One after the other, so the backend receives them in order; never waiting for `ack`.
            await write(target.id, target.value);
        } catch (error) {
            return { written, skipped, failed: { field, error } };
        }
        written.push(field);
    }
    return { written, skipped };
}

/** The ordered write of one zone. */
export interface OrderedWrite {
    /**
     * Writes a sequence; dropped while another one runs.
     *
     * @param steps - The steps, parameters first, the trigger last.
     * @returns What was written; `undefined` for a dropped trigger.
     */
    readonly write: (steps: readonly WriteStep[]) => Promise<OrderedWriteResult | undefined>;
    /** A sequence is running: controls that start one are locked. */
    readonly writing: boolean;
}

/**
 * The ordered write of one zone, through the widget's socket.
 *
 * @param zone - The Heizzonen-Lesung of the zone (with its entry number, if any).
 * @returns The write and whether a sequence runs.
 */
export function useOrderedWrite(zone: ZoneReading): OrderedWrite {
    const { socket } = useContext(CollectionContext);
    const [writing, setWriting] = useState(false);
    // The lock itself: a ref, so a second trigger in the same tick sees it before a re-render.
    const running = useRef(false);

    const write = useCallback(
        async (steps: readonly WriteStep[]): Promise<OrderedWriteResult | undefined> => {
            if (running.current) {
                return undefined;
            }
            running.current = true;
            setWriting(true);
            try {
                return await writeInOrder(zone, steps, (id, value) => socket.setState(id, value, false));
            } finally {
                running.current = false;
                setWriting(false);
            }
        },
        [zone, socket],
    );

    return { write, writing };
}
