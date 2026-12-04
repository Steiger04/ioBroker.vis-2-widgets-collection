/**
 * The room the time of day needs in the Tagesblick.
 *
 * @module DateTimeDayViewCollectionWidget/clockNeed
 * @remarks
 * Counted with the widest time its settings allow, not with the one it is: the size never follows the
 * clock. Its width is an estimate on the wide side of the usual fonts.
 */
import { formatTimeOfDay } from '../lib/datetime/timeOfDay';

import type { DayViewInput, PartNeed } from './dayViewPart';

/** The size of the time at Maßstab 1, in px. */
const CLOCK_FONT = 64;

/** The widths of its characters in em. „00:00“ takes 3.06. */
const DIGIT = 0.66;
const SIGN = 0.42;
const LETTER = 1;

/** An evening with two digits in each place in both Stundenformate. */
const WIDEST_TIME = Date.UTC(2026, 0, 1, 22, 0, 0);

const widthOf = (character: string): number =>
    /\d/.test(character) ? DIGIT : /[\s:.]/.test(character) ? SIGN : LETTER;

/** The time of day of a Tagesblick as text. */
export const clockText = (at: number, zone: string, { data, lang }: DayViewInput): string =>
    formatTimeOfDay(at, { lang, zone, hours: data.stundenformat, seconds: data.sekundenZeigen === true });

/** The size of the time at a Maßstab, in px. */
export const clockFont = (scale: number): number => CLOCK_FONT * scale;

/** The room the time of day needs: its widest text in one line as high as its font. */
export const clockNeed: PartNeed = (scale, input) => {
    const em = [...clockText(WIDEST_TIME, 'UTC', input)].reduce((sum, character) => sum + widthOf(character), 0);
    return { width: em * clockFont(scale), height: clockFont(scale) };
};
