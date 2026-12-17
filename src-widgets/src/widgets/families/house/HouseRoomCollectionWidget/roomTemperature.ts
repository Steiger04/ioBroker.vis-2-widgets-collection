/**
 * The temperature of a room: the mean of what its sensors report.
 *
 * @module widgets/families/house/HouseRoomCollectionWidget/roomTemperature
 * @remarks
 * A sensor that reports nothing readable does not count; that it does not is said beside the number, as of every
 * device. Pure.
 */
import type { DeviceSituation, HouseSituation } from '@/widgets/families/house/shared/houseSituation';
import { UNKNOWN } from '@/widgets/families/house/shared/HouseSizeStages';
import { inCelsius } from '@/widgets/families/house/shared/weather';

/** The unit of a sensor whose object names none. */
const CELSIUS = '°C';

/** A temperature as it is written. */
export interface RoomTemperature {
    /** The number in the language of the host, with one decimal; {@link UNKNOWN} where nobody knows. */
    readonly number: string;
    readonly unit: string;
}

/** A number with one decimal in a language. */
function written(value: number, lang: string): string {
    try {
        return new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value);
    } catch {
        return value.toFixed(1);
    }
}

/**
 * The temperature of a room.
 *
 * @param devices - The devices of the room.
 * @param situation - The Lage des Hauses.
 * @param situation.current - Whether what they say is of now.
 * @param lang - The language.
 * @returns It; `undefined` without a sensor.
 */
export function roomTemperature(
    devices: readonly DeviceSituation[],
    { current }: Pick<HouseSituation, 'current'>,
    lang: string,
): RoomTemperature | undefined {
    const sensors = devices.filter(({ device }) => device.kind === 'temperature');
    if (!sensors.length) {
        return undefined;
    }
    const unitOf = ({ unit }: DeviceSituation): string => unit?.trim() || CELSIUS;
    const reported = sensors.flatMap(one => (typeof one.state === 'number' ? [{ value: one.state, one }] : []));
    const same = new Set(reported.map(({ one }) => unitOf(one))).size <= 1;
    const unit = same ? unitOf(reported[0]?.one ?? sensors[0]) : CELSIUS;
    // Not a mean of a part that jumps with every sensor that answers.
    if (!current || !reported.length || sensors.some(({ pending }) => pending)) {
        return { number: UNKNOWN, unit };
    }
    const sum = reported.reduce((all, { value, one }) => all + (same ? value : inCelsius(value, unitOf(one))), 0);
    return { number: written(sum / reported.length, lang), unit };
}

/**
 * The same with the degree sign alone, where there is no room for the unit: „16,8°“.
 *
 * @param temperature - The temperature.
 * @param temperature.number - Its number.
 * @param temperature.unit - Its unit.
 * @returns The text; {@link UNKNOWN} where nobody knows.
 */
export function shortTemperature({ number, unit }: RoomTemperature): string {
    if (number === UNKNOWN) {
        return UNKNOWN;
    }
    return unit.startsWith('°') ? `${number}°` : `${number} ${unit}`;
}
