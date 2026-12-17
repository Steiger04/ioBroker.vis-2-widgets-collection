/**
 * What a data point that is written to says of itself: the value of a command and how a duration is written, as a pick
 * prefills them in „Haus einrichten“ (ADR-0147).
 *
 * @module widgets/families/house/shared/setup/commandDraft
 * @remarks
 * What the object does not say is never guessed: a wrong value would start what should stop, a wrong unit would let
 * sixty seconds be sixty minutes. It stays open in the working copy, the window asks for it, and a command of which a
 * part is open is none for the widgets (`gardenDevices`). Pure.
 */
import { convertToOidType } from '@/core/state/useValueState';
import type { OidType } from '@/types';
import { valueListOf } from '@/widgets/families/shared/mappingEncoding';
import type { DeviceValue, MappingUnit } from '@/widgets/families/shared/valueMapping';
import type { ValueCommand, WrittenDuration } from '../gardenDevices';

/** The value of a command as long as nobody has said it. */
const OPEN = '';

/** The units as the objects name them. */
const UNIT_NAMES: Readonly<Record<MappingUnit, RegExp>> = {
    s: /^(s|secs?\.?|seconds?|sek\.?|sekunden?)$/i,
    min: /^(min\.?|mins|minutes?|minuten?)$/i,
};

/**
 * The values a data point can be told.
 *
 * @param common - The `common` of its object.
 * @returns Each value with its name: its value list, else `true` and `false`; none where anything can be typed.
 */
export const commandValuesOf = (
    common: ioBroker.StateCommon | null | undefined,
): readonly (readonly [value: DeviceValue, name: string])[] =>
    (common && valueListOf(common)) ??
    (common?.type === 'boolean'
        ? [
              [true, 'true'],
              [false, 'false'],
          ]
        : []);

/**
 * A command at a data point: `true` where it is a button or a switch, else the value is still to be said.
 *
 * @param oid - The id of the data point.
 * @param common - The `common` of its object; `undefined` where it could not be read.
 * @returns The command.
 */
export const commandAt = (oid: string, common: ioBroker.StateCommon | undefined): ValueCommand => ({
    oid,
    value: common?.type === 'boolean' && !valueListOf(common) ? true : OPEN,
});

/**
 * Whether it is still to be said what a command writes.
 *
 * @param command - The command.
 * @returns Whether it is.
 */
export const lacksValue = (command: ValueCommand): boolean => command.value === OPEN;

/**
 * What is typed, as a value of the data point.
 *
 * @param text - What is typed.
 * @param type - The type of the data point.
 * @returns The value; an open one ({@link lacksValue}) for nothing and for what the data point does not take.
 */
export const deviceValueOf = (text: string, type: ioBroker.CommonType | undefined): DeviceValue =>
    text.trim() ? (convertToOidType(text.trim(), type as OidType | undefined) ?? OPEN) : OPEN;

const positive = (value: unknown): value is number => typeof value === 'number' && value > 0 && Number.isFinite(value);

/**
 * How a duration is written to a data point, as far as its object says it.
 *
 * @param common - The `common` of its object; `undefined` where it could not be read.
 * @returns How it is written; the unit may be open ({@link lacksUnit}).
 */
export function writtenDurationOf(common: ioBroker.StateCommon | undefined): WrittenDuration {
    const name = common?.unit?.trim() ?? '';
    const unit = (Object.keys(UNIT_NAMES) as MappingUnit[]).find(one => UNIT_NAMES[one].test(name));
    const { max, step } = common ?? {};
    return {
        // Only the working copy ever lacks it: the list is read without such a duration.
        ...(unit ? { unit } : ({} as { unit: MappingUnit })),
        written: common?.type === 'string' ? 'text' : 'number',
        ...(positive(max) ? { max } : {}),
        ...(positive(step) ? { step } : {}),
    };
}

/**
 * Whether it is still to be said in which unit a duration is written.
 *
 * @param duration - How it is written.
 * @returns Whether it is.
 */
export const lacksUnit = (duration: WrittenDuration): boolean => !(duration.unit as MappingUnit | undefined);
