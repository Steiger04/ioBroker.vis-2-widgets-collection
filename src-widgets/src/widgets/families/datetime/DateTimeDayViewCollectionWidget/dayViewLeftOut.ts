/**
 * What the Tagesblick leaves out: what is set up and not to be seen.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/dayViewLeftOut
 * @remarks
 * Every plan carries it (`dayViewPlan`), so it hangs on the box and the settings, never on the day. What is merely
 * smaller or shorter — the date in its short form, the small drawing of the sun — is there. Pure.
 */
import { appointmentCount } from './appointmentsNeed';
import { everythingOf } from './dayViewContents';
import type { Content, DayViewSettings } from './dayViewPart';
import { sunViewOf } from './sunViews';

/** What is left out; nothing that is switched off or cannot be shown for want of a Standort. */
export interface LeftOut {
    readonly seconds: boolean;
    readonly date: boolean;
    readonly week: boolean;
    readonly moon: boolean;
    /** The drawing of the sun; the „Himmel im Hintergrund“ is none, it belongs to the card. */
    readonly drawing: boolean;
    /** The times of the sun. */
    readonly times: boolean;
    /** How many of the appointments set up have no line, whatever there is today. */
    readonly appointments: number;
    readonly holiday: boolean;
}

/**
 * How each part counts for the Mini-Dialog: the moon only decorates the date, the rest is content (ADR-0122 Nachtrag
 * 2026-12-04, a widget that shows everything, no. 2).
 */
export const DAY_VIEW_PARTS = {
    seconds: 'content',
    date: 'content',
    week: 'content',
    moon: 'sign',
    drawing: 'content',
    times: 'content',
    appointments: 'content',
    holiday: 'content',
} as const;

/**
 * What a content leaves out.
 *
 * @param shown - What is shown.
 * @param settings - The settings.
 * @returns What is missing.
 */
export function leftOutOf(shown: Content, settings: DayViewSettings): LeftOut {
    const everything = everythingOf(settings);
    const appointments = appointmentCount(settings);
    return {
        seconds: everything.seconds && !shown.seconds,
        date: !!everything.date && !shown.date,
        week: everything.week && !shown.week,
        moon: everything.moon && !shown.moon,
        drawing: !!everything.sun && !sunViewOf(settings).onCard && shown.sun !== 'drawing' && shown.sun !== 'small',
        times: !!everything.sun && !shown.sun,
        appointments: Math.max(0, appointments - shown.lines),
        // Its line is the last.
        holiday: everything.lines > appointments && shown.lines < everything.lines,
    };
}
