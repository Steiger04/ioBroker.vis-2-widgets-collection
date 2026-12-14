/**
 * The axis of the 24-hour ring: noon at the top, clockwise, by the time of day on the clock in the widget's zone.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/ringAxis
 * @remarks
 * The ring goes by the clock, not by the share of the day (the Himmelsband does): on the days the clocks change, 12
 * stays at the top, an hour that is skipped is never reached, and the Jetzt-Marke jumps back once a year when an hour
 * is repeated. Pure.
 */
import { MINUTE } from '@/widgets/families/datetime/shared/durations';
import { formatterOf } from '@/widgets/families/datetime/shared/formatters';

/** Minutes on a clock in a day. */
const MINUTES_OF_DAY = 24 * 60;

/** The hours the ring names, at the bottom, on the left, at the top and on the right. */
export const RING_HOURS = [0, 6, 12, 18] as const;

/** An hour the ring names. */
export type RingHour = (typeof RING_HOURS)[number];

/**
 * The angle of a time on the clock: 0° at noon (the top), clockwise.
 *
 * @param minutes - Minutes since midnight on the clock, 0 to 1440.
 * @returns The angle in degrees, 0 to 360.
 */
export const angleOfClock = (minutes: number): number =>
    (((((minutes - MINUTES_OF_DAY / 2) / MINUTES_OF_DAY) * 360) % 360) + 360) % 360;

/**
 * The time on the clock of a moment in a zone, in whole minutes since midnight.
 *
 * @param at - The moment in ms.
 * @param zone - The IANA name of the zone.
 * @returns The minutes, 0 to 1439.
 */
export function clockMinutesOf(at: number, zone: string): number {
    const parts = formatterOf('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
        timeZone: zone,
    }).formatToParts(Math.floor(at / MINUTE) * MINUTE);
    const value = (type: Intl.DateTimeFormatPartTypes): number =>
        Number(parts.find(part => part.type === type)?.value ?? 0);
    return value('hour') * 60 + value('minute');
}

/**
 * Where the Jetzt-Marke stands for a moment: the angle of its time on the clock in the zone.
 *
 * @param at - The moment in ms.
 * @param zone - The IANA name of the zone.
 * @returns The angle in degrees.
 */
export const angleOfMoment = (at: number, zone: string): number => angleOfClock(clockMinutesOf(at, zone));
