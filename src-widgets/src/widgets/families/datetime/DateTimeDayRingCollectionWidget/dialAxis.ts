/**
 * The axis of the clock face: a 12-hour face, 12 at the top, clockwise, by the time on the clock in the widget's zone.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/dialAxis
 * @remarks
 * The hands jump: the minute hand onto the next tick each minute, the hour hand by half a degree each minute, the
 * second hand onto the next tick each second. Nothing glides. On the days the clocks change the hands follow the
 * clock, as the ring does (`ringAxis`). Pure.
 */
import { SECOND } from '@/widgets/families/datetime/shared/durations';
import { clockMinutesOf } from './ringAxis';

/**
 * Where the hour hand stands for a moment: 30° an hour, half a degree a minute.
 *
 * @param at - The moment in ms.
 * @param zone - The IANA name of the zone.
 * @returns The angle in degrees, 0 to 360.
 */
export const hourAngleOf = (at: number, zone: string): number => (clockMinutesOf(at, zone) % 720) * 0.5;

/**
 * Where the minute hand stands for a moment: on the tick of its minute.
 *
 * @param at - The moment in ms.
 * @param zone - The IANA name of the zone.
 * @returns The angle in degrees, 0 to 360.
 */
export const minuteAngleOf = (at: number, zone: string): number => (clockMinutesOf(at, zone) % 60) * 6;

/**
 * Where the second hand stands for a moment: on the tick of its second. Every zone is whole minutes off UTC.
 *
 * @param at - The moment in ms.
 * @returns The angle in degrees, 0 to 360.
 */
export const secondAngleOf = (at: number): number => (((Math.floor(at / SECOND) % 60) + 60) % 60) * 6;
