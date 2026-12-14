/**
 * The Offene Eingabe of the Zeitraum (ADR-0138 Nr. 4, 5, 7, 8; ADR-0134 Nr. 5, 6, 8): the open Stellfläche, what it
 * holds of Von and Bis that is not written yet, and what each event makes of it.
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/periodInput
 * @remarks
 * An event goes in ({@link stellflaecheStep}: opening from Von or Bis, a press of a head, a step of the Uhrzeit-Steller,
 * a tap on a day, a pill, discarding, writing again, closing, the report of a write); out come the next Stellfläche and
 * what to do — the ends to write in their order, that the user acted, the end to ask for next. What it shows
 * ({@link stellflaecheView}: the ends, the held ones, the pressed head, the hint, a conflict) follows from the
 * Stellfläche and the reported ends; a Fremdänderung is the `ts` an end reports now.
 *
 * The Offene Eingabe lies over the reported values: an end it holds is shown in place of the reported one, never
 * written while Von and Bis do not fit together, and discarded on closing. A tap that makes them fit is written at
 * once, the touched ends in the order Von, Bis; nothing is pushed along; a step is written after the rest and shown
 * until its outcome. What a sequence does not save is the Offene Eingabe again, marked as not saved, written again only
 * by the user. A Fremdänderung of a held end is a conflict that warns and never blocks. The type's own (ADR-0138,
 * Karte Q16). Pure: the content carries the writes out through the Schreibkette.
 */
import { calendarDayOf } from '@/widgets/families/datetime/shared/calendarDay';
import { DAY, MINUTE } from '@/widgets/families/datetime/shared/durations';
import type { SheetSelection } from '@/widgets/families/datetime/shared/MonthSheet';
import { clockAt, momentOnClock } from '@/widgets/families/datetime/shared/zoneClock';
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
const stepEnd = (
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
const shownEnds = (reported: Ends, input: OpenInput | undefined): Ends => ({
    von: input?.von ?? reported.von,
    bis: input?.bis ?? reported.bis,
});

/** The ends an Offene Eingabe holds, in their order. */
const heldEnds = (input: OpenInput | undefined): EndKey[] => END_KEYS.filter(key => input?.[key] !== undefined);

/**
 * Whether Von and Bis fit together.
 *
 * @param art - The Art.
 * @param ends - The ends.
 * @returns Whether they are valid.
 */
const isValid = (art: Art, ends: Ends): boolean => periodValidity(art, ends.von, ends.bis).kind === 'gueltig';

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
interface Tapped {
    /** The Offene Eingabe with the tapped day in it; written as a whole once Von and Bis fit together. */
    readonly input: OpenInput;
    /** The head pressed after the tap. */
    readonly pressed: EndKey;
}

/**
 * A tap on a day of the Monatsblatt (ADR-0138 Nr. 4): with Von pressed it sets Von and presses Bis; with Bis pressed
 * it sets Bis, or a new Von for a day before Von — no swap, no day locked behind Von; the Von day itself gives a
 * one-day Zeitraum.
 *
 * @param pressed - The head pressed.
 * @param day - The day tapped.
 * @param input - The Offene Eingabe so far.
 * @param context - What the Offene Eingabe reads of this moment: the reported ends, their `ts`, how the ends lie on
 *   the sheet, and whether Von cannot be set (a day before it is then taken as Bis).
 * @param context.reported - The reported ends.
 * @param context.ts - The `ts` each end reports now.
 * @param context.days - How the ends of the Art lie on the sheet.
 * @param context.vonLocked - Von cannot be set.
 * @returns What the tap leaves.
 */
function tapDay(
    pressed: EndKey,
    day: number,
    input: OpenInput | undefined,
    { reported, ts, days, vonLocked }: OpenInputContext,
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
    return { input: next, pressed: 'bis' };
}

/**
 * The next step of an Offene Eingabe: the end still to choose.
 *
 * @param input - The Offene Eingabe.
 * @param validity - The Gültigkeit of the shown ends.
 * @returns The end; none where none is missing.
 */
function nextStep(input: OpenInput | undefined, validity: PeriodValidity): EndKey | undefined {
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
function sheetSelectionOf(art: Art, ends: Ends, days: EndDays = CALENDAR_DAYS): SheetSelection {
    const von = days.dayOf(ends.von);
    const bis = days.dayOf(ends.bis);
    if (von !== undefined) {
        return isValid(art, ends) && bis !== undefined
            ? { kind: 'range', from: von, to: bis }
            : { kind: 'range', from: von };
    }
    return bis !== undefined ? { kind: 'day', day: bis } : { kind: 'none' };
}

/** The Stellfläche while open: its pressed head, the Offene Eingabe, and its opening (a new object per opening). */
export interface Stellflaeche {
    readonly pressed: EndKey;
    readonly input?: OpenInput;
    readonly opening: object;
}

/** What the Offene Eingabe reads of this moment besides itself. */
export interface OpenInputContext {
    readonly art: Art;
    /** The ends as they report. */
    readonly reported: Ends;
    /** The `ts` each end reports now: a newer one than a held end's base is a Fremdänderung. */
    readonly ts: Readonly<Record<EndKey, unknown>>;
    /** How the ends of the Art lie on the sheet. */
    readonly days: EndDays;
    /** Von cannot be set (no controls): a day before it is taken as Bis. */
    readonly vonLocked: boolean;
    /**
     * What a press or hold of an Uhrzeit-Steller has stepped an end to, until it ends: shown at once, written only by
     * the step that ends it.
     */
    readonly held?: { readonly key: EndKey; readonly end: PeriodEnd };
}

/** What a write took along, for its report. */
export interface SentInput {
    /** The opening it was written from. */
    readonly opening: object;
    /** The Offene Eingabe written. */
    readonly input: OpenInput;
    /** The `ts` each end reported when it was written: the base of what is held again. */
    readonly base: Readonly<Record<EndKey, unknown>>;
    /** Written after the rest of a step: shown until its outcome. */
    readonly stepping: boolean;
}

/** One event of the Stellfläche. */
export type OpenInputEvent =
    /** A tap on the field Von or Bis. */
    | { readonly kind: 'open'; readonly key: EndKey }
    /** A press of a head. */
    | { readonly kind: 'press'; readonly key: EndKey }
    /** The Uhrzeit-Steller set an end to its final value. */
    | { readonly kind: 'step'; readonly key: EndKey; readonly end: PeriodEnd }
    /** A tap on a day of the Monatsblatt. */
    | { readonly kind: 'tap'; readonly day: number }
    /** A Dauer-Pille: the Bis it sets. */
    | { readonly kind: 'pill'; readonly bis: PeriodEnd }
    /** „Verwerfen“. */
    | { readonly kind: 'discard' }
    /** „Erneut schreiben“ after „nicht gespeichert“. */
    | { readonly kind: 'retry' }
    /** ×, Escape or the backdrop. */
    | { readonly kind: 'close' }
    /** The outcome of a write: whether no newer action came, and the Stellwerte it did not save. */
    | {
          readonly kind: 'report';
          readonly sent: SentInput;
          readonly current: boolean;
          readonly notSaved: readonly string[];
      };

/** The ends to write, as one action. */
export interface OpenInputWrite {
    /** The held ends in their order. */
    readonly ends: readonly { readonly key: EndKey; readonly end: PeriodEnd }[];
    /** Aktiv = on as the last step, again: the sequence that failed meant to switch it on. */
    readonly activate: boolean;
    /** `discrete`: at once; `stepping`: after the Schreibkette's rest. */
    readonly kind: 'discrete' | 'stepping';
    /** What the report hands back. */
    readonly sent: SentInput;
}

/** What one event leaves. */
export interface OpenInputOutcome {
    /** The Stellfläche after it; none: closed. */
    readonly state: Stellflaeche | undefined;
    readonly write?: OpenInputWrite;
    /** An action at the widget that writes nothing: it ends „nicht gespeichert“ as well. */
    readonly acted?: true;
    /** The end the user is asked for next, to be said once. */
    readonly ask?: EndKey;
}

/** The hint line of the Stellfläche, by what it says. */
export type StellflaecheHint =
    /** A sequence did not save the held ends: write again or discard. */
    | { readonly kind: 'notSaved' }
    /** A held end changed from outside. */
    | { readonly kind: 'conflict'; readonly key: EndKey }
    /** The Offene Eingabe: its cause and the end still to choose. */
    | { readonly kind: 'open'; readonly validity: PeriodValidity; readonly next?: EndKey };

/** What the open Stellfläche shows. */
export interface StellflaecheView {
    readonly pressed: EndKey;
    /** The held ends over the reported ones. */
    readonly shown: Ends;
    readonly validity: PeriodValidity;
    /** Per end: the Offene Eingabe holds it („nicht gespeichert“, dashed). */
    readonly open: Readonly<Record<EndKey, boolean>>;
    /** Per end: `error` the end at fault (not while an Offene Eingabe stands), `neutral` not set. */
    readonly tone: Readonly<Record<EndKey, 'value' | 'neutral' | 'error'>>;
    /** What the Monatsblatt marks. */
    readonly selection: SheetSelection;
    /** The day of the pressed end: the sheet opens on its month. */
    readonly home: number | undefined;
    /** The held end changed from outside, and the `ts` it reports: said once per change. */
    readonly conflict?: { readonly key: EndKey; readonly ts: unknown };
    /** None: the hint line says nothing of the Offene Eingabe. */
    readonly hint?: StellflaecheHint;
}

/**
 * The Stellfläche as it shows: with what a press or hold of an Uhrzeit-Steller has stepped to, as the step that ends
 * it will leave it — an Offene Eingabe only while Von and Bis do not fit, else shown as being written (ADR-0134 Nr. 5).
 */
function shownState(state: Stellflaeche, context: OpenInputContext): Stellflaeche {
    if (!context.held) {
        return state;
    }
    const input = stepEnd(state.input, context.held.key, context.held.end, context.ts);
    const fits = isValid(context.art, shownEnds(context.reported, input));
    return { ...state, input: fits ? { ...input, notSaved: undefined, writing: true } : input };
}

/** The Offene Eingabe as it shows: none while a step's sequence runs (neither „nicht gespeichert“ nor a conflict). */
const openOf = (state: Stellflaeche): OpenInput | undefined => (state.input?.writing ? undefined : state.input);

/**
 * Holds what the user set, or writes it once Von and Bis fit together: the held ends in their order, as one action.
 */
function commit(
    state: Stellflaeche,
    input: OpenInput,
    pressed: EndKey,
    how: 'discrete' | 'stepping',
    context: OpenInputContext,
): OpenInputOutcome {
    const ends = shownEnds(context.reported, input);
    if (!isValid(context.art, ends)) {
        // The step the user is asked for next is said when it changes from what the Stellfläche showed.
        const shownBefore = shownState(state, context).input;
        const was = shownEnds(context.reported, shownBefore);
        const before = nextStep(shownBefore, periodValidity(context.art, was.von, was.bis));
        const next = nextStep(input, periodValidity(context.art, ends.von, ends.bis));
        return {
            state: { ...state, pressed, input },
            acted: true,
            ...(next && next !== before && { ask: next }),
        };
    }
    const stepping = how === 'stepping';
    return {
        // A step is written after the rest: until its outcome the Stellfläche shows what was set (ADR-0134 Nr. 3).
        state: { ...state, pressed, input: stepping ? { ...input, notSaved: undefined, writing: true } : undefined },
        write: {
            ends: heldEnds(input).map(key => ({ key, end: input[key]! })),
            activate: !!input.activate,
            kind: how,
            sent: { opening: state.opening, input, base: context.ts, stepping },
        },
    };
}

/** What a report makes of the Stellfläche it was written from; another opening is left as it is. */
function reported(
    state: Stellflaeche | undefined,
    { sent, current, notSaved }: Extract<OpenInputEvent, { kind: 'report' }>,
): Stellflaeche | undefined {
    if (!current || state?.opening !== sent.opening) {
        return state;
    }
    const failed = heldEnds(sent.input).filter(key => notSaved.includes(key));
    const aktivFailed = notSaved.includes('aktiv');
    if (!failed.length && !aktivFailed) {
        return sent.stepping && state.input?.writing ? { ...state, input: undefined } : state;
    }
    // What the sequence did not save is the Offene Eingabe again (ADR-0134 Nr. 8).
    return {
        ...state,
        input: {
            ...Object.fromEntries(failed.map(key => [key, sent.input[key]])),
            base: Object.fromEntries(failed.map(key => [key, sent.base[key]])),
            notSaved: true,
            activate: aktivFailed,
        },
    };
}

/**
 * What one event makes of the Stellfläche.
 *
 * @param state - The Stellfläche; none: closed.
 * @param event - The event.
 * @param context - What it reads of this moment; a report reads only what it carries.
 * @returns The next Stellfläche and what to do.
 */
export function stellflaecheStep(
    state: Stellflaeche | undefined,
    event: OpenInputEvent,
    context: OpenInputContext,
): OpenInputOutcome {
    if (event.kind === 'open') {
        return { state: { pressed: event.key, opening: {} } };
    }
    if (event.kind === 'report') {
        return { state: reported(state, event) };
    }
    if (!state || event.kind === 'close') {
        // Closing discards the Offene Eingabe, without asking (ADR-0134 Nr. 5).
        return { state: undefined };
    }
    const { input, pressed } = state;
    switch (event.kind) {
        case 'press':
            return { state: { ...state, pressed: event.key } };
        case 'discard':
            return { state: { ...state, input: undefined }, acted: true };
        case 'step':
            return commit(state, stepEnd(input, event.key, event.end, context.ts), pressed, 'stepping', context);
        case 'tap': {
            const tapped = tapDay(pressed, event.day, input, context);
            return commit(state, tapped.input, tapped.pressed, 'discrete', context);
        }
        case 'pill':
            return commit(
                state,
                {
                    ...input,
                    bis: event.bis,
                    base: { ...input?.base, bis: context.ts.bis },
                    notSaved: undefined,
                    writing: undefined,
                },
                'bis',
                'discrete',
                context,
            );
        case 'retry': {
            const open = openOf(state);
            return open?.notSaved
                ? commit(state, { ...open, notSaved: undefined }, pressed, 'discrete', context)
                : { state };
        }
    }
}

/**
 * What the open Stellfläche shows.
 *
 * @param stored - The Stellfläche.
 * @param context - What it reads of this moment, with what a press or hold has stepped to.
 * @returns What it shows.
 */
export function stellflaecheView(stored: Stellflaeche, context: OpenInputContext): StellflaecheView {
    const state = shownState(stored, context);
    const shown = shownEnds(context.reported, state.input);
    const validity = periodValidity(context.art, shown.von, shown.bis);
    const faulty = validity.kind === 'ungueltig' ? (validity.cause === 'vonUnlesbar' ? 'von' : 'bis') : undefined;
    const open = openOf(state);
    const toneOf = (key: EndKey): 'value' | 'neutral' | 'error' =>
        faulty === key && !open ? 'error' : shown[key].kind === 'leer' ? 'neutral' : 'value';
    const conflictKey = heldEnds(open).find(key => !Object.is(open?.base[key], context.ts[key]));
    let hint: StellflaecheHint | undefined;
    if (open?.notSaved) {
        hint = { kind: 'notSaved' };
    } else if (conflictKey) {
        hint = { kind: 'conflict', key: conflictKey };
    } else if (open) {
        const next = nextStep(open, validity);
        hint = { kind: 'open', validity, ...(next && { next }) };
    }
    return {
        pressed: state.pressed,
        shown,
        validity,
        open: { von: open?.von !== undefined, bis: open?.bis !== undefined },
        tone: { von: toneOf('von'), bis: toneOf('bis') },
        selection: sheetSelectionOf(context.art, shown, context.days),
        home: context.days.dayOf(shown[state.pressed]),
        ...(conflictKey && { conflict: { key: conflictKey, ts: context.ts[conflictKey] } }),
        ...(hint && { hint }),
    };
}
