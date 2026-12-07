/**
 * The Offene Eingabe of the Zeitraum and its two-tap logic (ADR-0138 Nr. 4, 5; ADR-0134 Nr. 5, 6, 8): what the
 * Stellfläche holds of Von and Bis that is not written yet, and what a tap on a day makes of it.
 *
 * @module DateTimePeriodCollectionWidget/periodInput
 * @remarks
 * The Offene Eingabe lies over the reported values: an end it holds is shown in place of the reported one, never
 * written while Von and Bis do not fit together, and discarded on closing. A tap that makes them fit is written at
 * once, the touched ends in the order Von, Bis; nothing is pushed along. The type's own (ADR-0138, Karte Q16). Pure.
 */
import { calendarDayOf } from '../lib/datetime/calendarDay';
import { DAY, MINUTE } from '../lib/datetime/durations';
import type { SheetSelection } from '../lib/datetime/MonthSheet';
import { clockAt, momentOnClock } from '../lib/datetime/zoneClock';
import { periodValidity, type Art, type PeriodEnd, type PeriodValidity } from './periodLage';

/** An end of the Zeitraum. */
export type EndKey = 'von' | 'bis';

/** Both ends in their order. */
export const END_KEYS: readonly EndKey[] = ['von', 'bis'];

/** Von and Bis as they read. */
export interface Ends {
    readonly von: PeriodEnd;
    readonly bis: PeriodEnd;
}

/** What the Stellfläche holds of Von and Bis that is not written. */
export interface OpenInput {
    /** The ends the user set, not written. */
    readonly von?: PeriodEnd;
    readonly bis?: PeriodEnd;
    /** The `ts` each held end reported when the user set it: a newer one is a change from outside (a conflict). */
    readonly base: Partial<Record<EndKey, unknown>>;
    /** What a sequence did not write (ADR-0134 Nr. 8): written again only by the user. */
    readonly notSaved?: boolean;
    /** The sequence that failed meant to switch Aktiv on as its last step as well. */
    readonly activate?: boolean;
    /**
     * Its ends fit together and are being written after the rest of a step: shown until the sequence's outcome is
     * settled, neither „nicht gespeichert“ nor a conflict meanwhile.
     */
    readonly writing?: boolean;
}

/**
 * The Offene Eingabe after the user set an end by a step: the end held, its `ts` as the base of a conflict.
 *
 * @param input - The Offene Eingabe so far.
 * @param key - The end.
 * @param end - What it was set to.
 * @param ts - The `ts` each end reports now.
 * @returns The Offene Eingabe.
 */
export const stepEnd = (
    input: OpenInput | undefined,
    key: EndKey,
    end: PeriodEnd,
    ts: Readonly<Record<EndKey, unknown>>,
): OpenInput => ({
    ...input,
    [key]: end,
    base: { ...input?.base, [key]: input?.writing && input.base[key] !== undefined ? input.base[key] : ts[key] },
    notSaved: undefined,
    writing: undefined,
});

/**
 * The ends as the Stellfläche shows them: the held ones over the reported ones.
 *
 * @param reported - The reported ends.
 * @param input - The Offene Eingabe; none: the reported ends.
 * @returns The ends.
 */
export const shownEnds = (reported: Ends, input: OpenInput | undefined): Ends => ({
    von: input?.von ?? reported.von,
    bis: input?.bis ?? reported.bis,
});

/** The ends an Offene Eingabe holds, in their order. */
export const heldEnds = (input: OpenInput | undefined): EndKey[] => END_KEYS.filter(key => input?.[key] !== undefined);

/**
 * Whether Von and Bis fit together.
 *
 * @param art - The Art.
 * @param ends - The ends.
 * @returns Whether they are valid.
 */
export const isValid = (art: Art, ends: Ends): boolean => periodValidity(art, ends.von, ends.bis).kind === 'gueltig';

/** How the ends of an Art lie on the Monatsblatt: the day of an end, and the end a tap on a day sets. */
export interface EndDays {
    /** The calendar day of an end that has one. */
    readonly dayOf: (end: PeriodEnd) => number | undefined;
    /** The end a tap on a day sets for the end `key`, the ends shown as they are. */
    readonly endOn: (key: EndKey, day: number, shown: Ends) => PeriodEnd;
}

/** Kalendertage: an end is its day. */
export const CALENDAR_DAYS: EndDays = {
    dayOf: end => (end.kind === 'day' ? end.day : undefined),
    endOn: (_key, day) => ({ kind: 'day', day }),
};

/**
 * Zeitpunkte in a zone (ADR-0138 Nr. 4): an end lies on its day on the zone's clock; a tapped day keeps the time of
 * its end, without one the start value.
 *
 * @param zone - The widget's zone.
 * @param start - The start value: minutes after midnight on the clock.
 * @returns How they lie on the sheet.
 */
export const momentDays = (zone: string, start: number): EndDays => ({
    dayOf: end => (end.kind === 'moment' ? calendarDayOf(end.at, zone) : undefined),
    endOn: (key, day, shown) => {
        const end = shown[key];
        const time = end.kind === 'moment' ? clockAt(end.at, zone) - calendarDayOf(end.at, zone) * DAY : start * MINUTE;
        return { kind: 'moment', at: momentOnClock(day * DAY + time, zone) };
    },
});

/** What a tap on a day leaves. */
export interface Tapped {
    /** The Offene Eingabe with the tapped day in it; written as a whole once {@link Tapped.valid}. */
    readonly input: OpenInput;
    /** The head pressed after the tap. */
    readonly pressed: EndKey;
    /** Von and Bis fit together: the held ends go out, as one sequence. */
    readonly valid: boolean;
}

/**
 * A tap on a day of the Monatsblatt (ADR-0138 Nr. 4): with Von pressed it sets Von and presses Bis; with Bis pressed
 * it sets Bis, or a new Von for a day before Von — no swap, no day locked behind Von; the Von day itself gives a
 * one-day Zeitraum.
 *
 * @param art - The Art.
 * @param pressed - The head pressed.
 * @param day - The day tapped.
 * @param reported - The reported ends.
 * @param input - The Offene Eingabe so far.
 * @param ts - The `ts` each end reports now.
 * @param days - How the ends of the Art lie on the sheet.
 * @param vonLocked - Von cannot be set (no controls): a day before it is taken as Bis.
 * @returns What the tap leaves.
 */
export function tapDay(
    art: Art,
    pressed: EndKey,
    day: number,
    reported: Ends,
    input: OpenInput | undefined,
    ts: Readonly<Record<EndKey, unknown>>,
    days: EndDays = CALENDAR_DAYS,
    vonLocked = false,
): Tapped {
    const shown = shownEnds(reported, input);
    const vonDay = days.dayOf(shown.von);
    const before = pressed === 'bis' && !vonLocked && vonDay !== undefined && day < vonDay;
    const key: EndKey = pressed === 'von' || before ? 'von' : 'bis';
    // A failed write is set anew by this tap: what is held now is an Offene Eingabe again.
    const next: OpenInput = {
        ...input,
        [key]: days.endOn(key, day, shown),
        base: { ...input?.base, [key]: ts[key] },
        notSaved: undefined,
    };
    const ends = shownEnds(reported, next);
    return { input: next, pressed: 'bis', valid: isValid(art, ends) };
}

/**
 * The next step of an Offene Eingabe: the end still to choose.
 *
 * @param input - The Offene Eingabe.
 * @param validity - The Gültigkeit of the shown ends.
 * @returns The end; none where none is missing.
 */
export function nextStep(input: OpenInput | undefined, validity: PeriodValidity): EndKey | undefined {
    if (!input) {
        return undefined;
    }
    const held = heldEnds(input);
    if (held.length === 1) {
        return held[0] === 'von' ? 'bis' : 'von';
    }
    if (validity.kind === 'ungueltig') {
        return validity.cause === 'vonUnlesbar' ? 'von' : 'bis';
    }
    return undefined;
}

/**
 * What the Monatsblatt of the Stellfläche shows: the range of the shown ends while they fit, else only the beginning
 * (ADR-0135: while only the beginning stands, only its disc).
 *
 * @param art - The Art.
 * @param ends - The shown ends.
 * @param days - How the ends of the Art lie on the sheet.
 * @returns The Auswahl.
 */
export function sheetSelectionOf(art: Art, ends: Ends, days: EndDays = CALENDAR_DAYS): SheetSelection {
    const von = days.dayOf(ends.von);
    const bis = days.dayOf(ends.bis);
    if (von !== undefined) {
        return isValid(art, ends) && bis !== undefined
            ? { kind: 'range', from: von, to: bis }
            : { kind: 'range', from: von };
    }
    return bis !== undefined ? { kind: 'day', day: bis } : { kind: 'none' };
}
