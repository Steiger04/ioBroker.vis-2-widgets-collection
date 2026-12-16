/**
 * Writing the Stellwerte of a type of the family (ADR-0134 with its Nachtrag, ADR-0144, ADR-0143): the one way
 * Wecker, Zeitraum and Kalender write, tell „Nicht gespeichert“ and speak.
 *
 * @module widgets/families/datetime/shared/stellwerte
 * @remarks
 * A type asks once per widget for the writing ({@link useStellwertWriting}) and once per Stellwert for its handle
 * ({@link useStellwert}), naming the Stellwert's Art (ADR-0142 Nachtrag 2026-12-08). The handle knows the stored form,
 * the data point's type and the widget's zone: it reads the value by its Art (the readers of
 * `widgets/families/datetime/shared/valueForms` and `widgets/families/datetime/shared/weekdays`), tells whether it is operable and whether its data point
 * forbids writing, takes a value by its meaning into the stored form ({@link Stellwert.step}), and tells the panel the
 * Stellwert's note from the same reading (`widgets/families/datetime/shared/stellwertNote`). A type keeps only meaning and drawing. Nothing
 * here writes by itself: a type writes only from the handler of a user action ({@link StellwertWriting.write}), never
 * on mount, by a timer or an effect, and never retries.
 *
 * - **Way:** each Stellwert through its Schreibkette with `ack: false`, confirmed within the family's five seconds
 *   (ADR-0144); several Stellwerte of one action as one sequence on the chain (`widgets/families/datetime/shared/writeSequence`), each further
 *   step once the one before is taken, a rejected step ending it.
 * - **When:** a discrete action at once, a stepping one after the chain's rest (ADR-0134 Nr. 3).
 * - **What:** the steps the action touched, also unchanged; „switch on when changed“ adds Aktiv = on as the last
 *   step, only while Aktiv is bound and off (Nr. 4).
 * - **Shown:** the reported values; a value not saved goes back to the reported one, and its Stellwert is
 *   {@link Stellwert.notSaved} until the next action at the widget or a new reported value of it (ADR-0143 Nr. 5).
 * - **Spoken:** one polite live region per widget ({@link StellwertLiveRegion}) says once what the user's own action
 *   changes; never a Fremdänderung, an echo or the Lage (ADR-0143 Nr. 7).
 * - **Locks:** a Stellwert that cannot be written has no controls ({@link Stellwert.operable}); a loading one and the
 *   Stellwerte of a running sequence are locked for a while ({@link Stellwert.held}), with `aria-disabled`, so the
 *   focus stays (Nr. 3).
 */
import { useCallback, useContext, useEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import { InMiniDialogContext } from '@/widgets/families/shared/MiniDialog';
import isOidReadOnly from '@/core/state/isOidReadOnly';
import useValueState, { type UseValueStateReturn, type WriteTicket } from '@/core/state/useValueState';
import writeSequence from './writeSequence';
import { translate } from '@/core/util/translate';
import { PATIENCE, useReported } from '@/widgets/families/shared/missing';
import { useWidgetZone } from '@/widgets/families/shared/now';
import { STELLWERT_LABELS, type StellwertName } from './stellwertFields';
import {
    fitsDataPoint,
    prefilledForm,
    writtenValue,
    type SetValue,
    type StellwertArt,
    type Written,
} from './stellwertForms';
import { useStellwertNote } from './stellwertNote';
import {
    readActive,
    readCalendarDay,
    readMoment,
    readTimeOfDay,
    reportsNothing,
    type ActiveReading,
    type CalendarDayReading,
    type MomentReading,
    type TimeOfDayReading,
} from './valueForms';
import { readWeekdays, type WeekdaysReading } from './weekdays';

/** How long a written value may take to come back as a reported update: the family's patience (ADR-0134 Nr. 8). */
export const STELLWERT_DEADLINE = PATIENCE;

/**
 * Where a Stellwert stands: `unbound` — no data point; `loading` — bound, its value not there yet (at most the
 * family's five seconds); `notSet` — none after the five seconds, or empty (ADR-0143 Nr. 1); `value` — it reports one.
 */
export type StellwertStatus = 'unbound' | 'loading' | 'notSet' | 'value';

/** What a value reads as, per Art. */
export interface StellwertReadings {
    readonly tageszeit: TimeOfDayReading;
    readonly kalendertag: CalendarDayReading;
    /** `ohneZone`: a time on the clock of a zone not known yet; it reads once the zone is known. */
    readonly zeitpunkt: MomentReading | { readonly kind: 'ohneZone' };
    readonly wochentage: WeekdaysReading;
    readonly aktiv: ActiveReading;
}

/** A value of an Art by its meaning, as a user sets it. */
export type StellwertSet<A extends StellwertArt> = Extract<SetValue, { kind: A }>;

/** One Stellwert an action writes: its value in the stored form; none, it is not written. Made by {@link Stellwert.step}. */
export interface StellwertStep {
    readonly name: StellwertName;
    readonly value: Written | undefined;
}

/** One Stellwert of a widget, as the type shows and writes it, read by its Art. */
export interface Stellwert<A extends StellwertArt = StellwertArt> {
    readonly name: StellwertName;
    /** Whether a data point is bound. */
    readonly bound: boolean;
    readonly status: StellwertStatus;
    /**
     * Its value — the reported one; while being stepped, the value given last — read by its Art in its stored form.
     * None while it reports none, and where it is not read: no Art, a form or a data point's type that does not fit the
     * Art, or a value that does not read in the form.
     */
    readonly read: StellwertReadings[A] | undefined;
    /** It reports a value, and that is not read ({@link Stellwert.read}). */
    readonly unreadable: boolean;
    /** Bound, with an Art, and its stored form and its data point's type fit the Art: only then is it read and written. */
    readonly fits: boolean;
    /** Its value is read and written on the widget's zone: a Zeitpunkt, or a form `tag` (ADR-0137, ADR-0143 no. 6). */
    readonly needsZone: boolean;
    /** It fits, and neither its data point nor the widget („Nur anzeigen“) forbids writing: only then has it controls. */
    readonly operable: boolean;
    /**
     * Bound, and its data point says it cannot be written, while the user did not choose „Nur anzeigen“ (read as the
     * Sperre reads it): what a Platzhinweis names (ADR-0143 no. 3).
     */
    readonly readOnly: boolean;
    /** Locked for a while — its value loads, or a sequence that writes it runs: `aria-disabled`, never `disabled`. */
    readonly held: boolean;
    /** A sequence that writes it is running: its controls are locked for a while. */
    readonly inSequence: boolean;
    /** The user's last action did not save it, and nothing newer of it was reported. */
    readonly notSaved: boolean;
    /** The `ts` reported last: it changes with every reported value, a Fremdänderung among them. */
    readonly ts: unknown;
    /** A value by its meaning, in the stored form, as the step an action writes; its value none where nothing is written. */
    readonly step: (set: StellwertSet<A>) => StellwertStep;
}

/** How a type reads a Stellwert. */
export interface StellwertHow<A extends StellwertArt> {
    /** Its Art; none: nothing of its value is read (an Art of the type this version does not know). */
    readonly art: A | undefined;
    /** What its form has to fit, in words, for its note; by default the name of the Stellwert. */
    readonly artName?: string;
    /** A stored setting that decides how it reads and that this version does not know, as stored, for its note. */
    readonly unknownSetting?: string;
    /** Its note tells only a missing data point: a Stellwert the type's settings do not use. */
    readonly quiet?: boolean;
}

/** How an action writes. */
export interface WriteHow {
    /** `discrete` (switch, tap on a day, duration pill): at once; `stepping` (a wheel, weekday toggles): after the rest. */
    readonly kind: 'discrete' | 'stepping';
    /**
     * „Switch on when changed“: the step of Aktiv to on, added as the last step while Aktiv is bound, writable and reads
     * off.
     */
    readonly activate?: StellwertStep;
}

/** What the live region says: the text, and a count so that the same text is said again. */
export interface Announcement {
    readonly text: string;
    readonly count: number;
}

/** A „nicht gespeichert“ of one Stellwert: the action it came from and the `ts` reported when it was written. */
interface NotSavedMark {
    readonly action: number;
    readonly ts: unknown;
}

/** What became of the steps of one action, once every outcome is settled. */
export interface WriteReport {
    /** No newer action at the widget came in the meantime. */
    readonly current: boolean;
    /**
     * The Stellwerte the action did not save, in its order: rejected, without an echo in time, or never sent because
     * an earlier step of the sequence ended it.
     */
    readonly notSaved: readonly StellwertName[];
}

/** The writing of one widget. */
export interface StellwertWriting {
    /**
     * Writes what one user action touched, in this order. Only ever from the handler of a user action. Resolves once
     * the outcome of every step is settled (at most the family's five seconds).
     */
    readonly write: (steps: readonly StellwertStep[], how: WriteHow) => Promise<WriteReport>;
    /** An action at the widget that writes nothing: it ends „nicht gespeichert“ as well. */
    readonly acted: () => void;
    /** Has the live region say a text once: only what the user's own action changes. */
    readonly announce: (text: string) => void;
    /** What the live region says. */
    readonly announcement: Announcement | undefined;
}

/** What only the writing needs of a step: the Stellwert's Schreibkette, its `ts`, and whether it is writable and off. */
interface StepInside {
    readonly chain: UseValueStateReturn<true>;
    readonly ts: unknown;
    readonly writable: boolean;
    /** Aktiv reads off: writable, a value that reads, and off. Empty or unreadable is no „off“ (ADR-0143). */
    readonly off: boolean;
}

/** What only the handles need of the writing: the last action, the „nicht gespeichert“ and the running sequence. */
interface WritingInside {
    readonly action: number;
    readonly notSaved: Readonly<Partial<Record<StellwertName, NotSavedMark>>>;
    readonly sequence: readonly StellwertName[];
}

/** Kept out of the interfaces: each step made by a handle with what only the writing needs of it. */
const STEPS = new WeakMap<StellwertStep, StepInside>();

/** Where a writing keeps what only the handles need, out of its interface. */
const INSIDE = Symbol('writing inside');

/** A writing as this module makes it. */
type WritingWithInside = StellwertWriting & { readonly [INSIDE]?: WritingInside };

const NO_SEQUENCE: readonly StellwertName[] = [];
const NO_MARKS: WritingInside = { action: 0, notSaved: {}, sequence: NO_SEQUENCE };

/**
 * The writing of a widget: one per widget.
 *
 * @returns The writing.
 */
export function useStellwertWriting(): StellwertWriting {
    const [action, setAction] = useState(0);
    const actionRef = useRef(0);
    const [notSaved, setNotSaved] = useState<Readonly<Partial<Record<StellwertName, NotSavedMark>>>>({});
    const [sequence, setSequence] = useState(NO_SEQUENCE);
    const [announcement, setAnnouncement] = useState<Announcement | undefined>(undefined);
    const announcedRef = useRef(0);
    const mountedRef = useRef(false);
    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
        };
    }, []);

    const announce = useCallback((text: string): void => {
        setAnnouncement(previous => ({ text, count: (previous?.count ?? 0) + 1 }));
    }, []);

    /** A new action: what the last one left („nicht gespeichert“, its announcement) goes. */
    const nextAction = useCallback((): number => {
        actionRef.current += 1;
        setAction(actionRef.current);
        setAnnouncement(undefined);
        return actionRef.current;
    }, []);

    const acted = useCallback((): void => void nextAction(), [nextAction]);

    const write = useCallback(
        (steps: readonly StellwertStep[], how: WriteHow): Promise<WriteReport> => {
            const thisAction = nextAction();
            /** A step to write: a value, and a Stellwert that can be written. */
            type Sending = { readonly step: StellwertStep; readonly inside: StepInside; readonly value: Written };
            const toWrite = (step: StellwertStep | undefined): Sending | undefined => {
                const inside = step && STEPS.get(step);
                return step?.value !== undefined && inside?.writable ? { step, inside, value: step.value } : undefined;
            };
            const written = steps.map(toWrite).filter((each): each is Sending => each !== undefined);
            const { activate } = how;
            const activation = activate?.value !== undefined ? toWrite(activate) : undefined;
            if (
                written.length &&
                activation &&
                !written.some(({ step }) => step.name === activation.step.name) &&
                activation.inside.off
            ) {
                written.push(activation);
            }
            if (!written.length) {
                return Promise.resolve({ current: true, notSaved: [] });
            }

            /** Follows a step to its outcome: not saved marks its Stellwert and is said once per action. */
            const follow = (ticket: WriteTicket, { step, inside }: Sending): void => {
                void ticket.outcome.then(result => {
                    if (result !== 'notSaved' || !mountedRef.current || thisAction !== actionRef.current) {
                        return;
                    }
                    setNotSaved(marks => ({ ...marks, [step.name]: { action: thisAction, ts: inside.ts } }));
                    if (announcedRef.current !== thisAction) {
                        announcedRef.current = thisAction;
                        announce(translate('datetime_stellmeldung_nicht_gespeichert'));
                    }
                });
            };

            const names = written.map(({ step }) => step.name);
            const isSequence = written.length > 1;
            const run = (): void => {
                if (isSequence && mountedRef.current) {
                    setSequence(names);
                }
            };
            const discrete = how.kind === 'discrete';
            if (discrete) {
                run();
            }
            return writeSequence(
                written.map((each, index) => ({
                    value: each.value,
                    chain: {
                        updateValue: (value, options) => {
                            const ticket = each.inside.chain.updateValue(value, options);
                            if (ticket) {
                                follow(ticket, each);
                                if (index === 0 && !discrete) {
                                    // A sequence runs once its first step has left the rest and was taken.
                                    void ticket.taken.then(taken => taken && run());
                                }
                            }
                            return ticket;
                        },
                    },
                })),
                discrete ? { immediate: true } : undefined,
            ).then(async ({ tickets }) => {
                if (isSequence && mountedRef.current) {
                    setSequence(running => (running === names ? NO_SEQUENCE : running));
                }
                const outcomes = await Promise.all(tickets.map(ticket => ticket.outcome));
                return {
                    current: thisAction === actionRef.current,
                    // A step never sent, or sent and not saved; one dropped for a newer value is that value's.
                    notSaved: names.filter((_name, index) => index >= tickets.length || outcomes[index] === 'notSaved'),
                };
            });
        },
        [announce, nextAction],
    );

    const writing: WritingWithInside = {
        write,
        acted,
        announce,
        announcement,
        [INSIDE]: { action, notSaved, sequence },
    };
    return writing;
}

/** `ohneZone`: read once the zone is known. */
const WITHOUT_ZONE = { kind: 'ohneZone' } as const;

/**
 * A value read by its Art in a form that fits: a Zeitpunkt on the clock of a zone not known yet reads `ohneZone`.
 *
 * @param art - The Art.
 * @param value - The value.
 * @param form - The stored form, for a Tageszeit, a Kalendertag, a Zeitpunkt or Wochentage.
 * @param zone - The widget's zone; none while it is not known.
 * @returns What it reads as; none where it does not read.
 */
function readByArt(
    art: StellwertArt,
    value: unknown,
    form: string,
    zone: string | undefined,
): StellwertReadings[StellwertArt] | undefined {
    switch (art) {
        case 'tageszeit':
            return readTimeOfDay(value, form);
        case 'kalendertag':
            return readCalendarDay(value, form);
        case 'zeitpunkt':
            return (
                readMoment(value, form, zone) ??
                (zone === undefined && readMoment(value, form, 'UTC') ? WITHOUT_ZONE : undefined)
            );
        case 'wochentage':
            return readWeekdays(value, form);
        case 'aktiv':
            return readActive(value);
    }
}

/**
 * One Stellwert of the widget, by the name of its id field and its Art. Tells the panel its note.
 *
 * @param name - The Stellwert.
 * @param writing - The widget's writing.
 * @param how - How the type reads it: its Art, and what its note needs beyond that.
 * @returns Its handle.
 */
export function useStellwert<A extends StellwertArt>(
    name: StellwertName,
    writing: StellwertWriting,
    how: StellwertHow<A>,
): Stellwert<A> {
    const { art } = how;
    const { widget, values } = useContext(CollectionContext);
    const chain = useValueState(name, { confirm: { deadline: STELLWERT_DEADLINE } });
    const zoneReading = useWidgetZone();
    const zone = typeof zoneReading === 'string' ? zoneReading : undefined;
    const data = widget.data as unknown as Record<string, unknown>;
    const id = data[name];
    const bound = typeof id === 'string' && id.trim() !== '';
    const value = chain.value;
    // Wrapped, so that a reported null is a value (empty), not one still awaited.
    const reported = useReported(bound && value === undefined ? undefined : { value });
    const loading = bound && reported === undefined;
    const missing = bound && reported === null;
    // Empty by the Leer-Regel of the readers (ADR-0131), so that a value the reader calls empty is never a value here.
    const status: StellwertStatus = !bound
        ? 'unbound'
        : loading
          ? 'loading'
          : missing || reportsNothing(value)
            ? 'notSet'
            : 'value';
    const object = data[`${name}Object`] as { type?: unknown; write?: unknown } | undefined;
    const type = object?.type;
    const stored = data[`${name}Form`];
    // A Wochentage form not stored reads as the pick prefills it, by the id alone (ADR-0132 Nachtrag 2026-12-11).
    const form =
        typeof stored === 'string'
            ? stored
            : art === 'wochentage' && bound
              ? prefilledForm('wochentage', { id, type })
              : undefined;
    const fits = bound && art !== undefined && fitsDataPoint(art, form, type);
    const read = (fits && status === 'value' ? readByArt(art, value, form ?? '', zone) : undefined) as
        StellwertReadings[A] | undefined;
    const unreadable = status === 'value' && read === undefined;
    // Writable, told apart once with the Sperre's reading (ADR-0142 Nachtrag 2026-12-08 no. 3): the data point forbids
    // it, or the user chose „Nur anzeigen“ — together the chain's lock.
    const pointForbids = bound && isOidReadOnly({ write: object?.write as boolean | undefined });
    const displayOnly = isOidReadOnly({ onlyDisplay: data.onlyDisplay as boolean | string | undefined });
    const writable = bound && !pointForbids && !displayOnly;
    const ts = bound ? values[`${id}.ts`] : undefined;
    const marks = (writing as WritingWithInside)[INSIDE] ?? NO_MARKS;
    const mark = marks.notSaved[name];
    const inSequence = marks.sequence.includes(name);
    // What the panel says under the Stellwert (ADR-0142 no. 9), from the same reading.
    useStellwertNote(name, {
        stellwert: { bound, status, missing, value, type, unreadable },
        kind: how.quiet ? undefined : art,
        form: form ?? stored,
        kindName: how.artName ?? translate(STELLWERT_LABELS[name]),
        unknownSetting: how.unknownSetting,
        operation:
            name === 'aktiv' &&
            data.beimAendernEinschalten === true &&
            (!bound || pointForbids) &&
            translate('datetime_ausfall_einschalten'),
    });
    const active = art === 'aktiv' ? (read as ActiveReading | undefined) : undefined;
    const inside: StepInside = { chain, ts, writable, off: writable && active?.kind === 'aktiv' && !active.on };
    return {
        name,
        bound,
        status,
        read,
        unreadable,
        fits,
        needsZone: art !== undefined && (art === 'zeitpunkt' || form === 'tag'),
        operable: writable && fits,
        readOnly: pointForbids && !displayOnly,
        held: loading || inSequence,
        inSequence,
        notSaved: mark !== undefined && mark.action === marks.action && Object.is(mark.ts, ts),
        ts,
        step: set => {
            const step: StellwertStep = { name, value: writtenValue(set, { form, type, zone }) };
            STEPS.set(step, inside);
            return step;
        },
    };
}

/** Out of sight, still read: the region speaks, it is not seen. */
const UNSEEN: CSSProperties = {
    position: 'absolute',
    width: 1,
    height: 1,
    margin: -1,
    padding: 0,
    border: 0,
    overflow: 'hidden',
    clip: 'rect(0 0 0 0)',
    whiteSpace: 'nowrap',
};

/**
 * The widget's polite live region: one per widget, it says once what the user's own action changes (ADR-0143 Nr. 7).
 * Each announcement is a new node, so the same text is said again.
 *
 * @param props - The widget's writing.
 * @param props.writing - The widget's writing.
 * @returns The region.
 */
export function StellwertLiveRegion({ writing }: { writing: StellwertWriting }): ReactElement {
    const { announcement } = writing;
    return (
        <div
            aria-live="polite"
            style={UNSEEN}
        >
            {announcement ? <span key={announcement.count}>{announcement.text}</span> : null}
        </div>
    );
}

/**
 * The widget's live region once more inside its Mini-Dialog: a modal dialog hides the rest of the page from
 * assistive technology, the region above the stages with it, so what the user's own action changes there is said from
 * within. Nothing outside the dialog.
 *
 * @param props - Component props.
 * @param props.writing - The widget's writing.
 * @returns The region in the Mini-Dialog, else nothing.
 */
export function StellwertDialogLiveRegion({ writing }: { writing: StellwertWriting }): ReactElement | null {
    return useContext(InMiniDialogContext) ? <StellwertLiveRegion writing={writing} /> : null;
}

/**
 * What a switch of Aktiv says beside its state (spec „Aktiv leer oder unlesbar“): „nicht gesetzt“ for an empty one,
 * „Wert unlesbar“ for one that does not read; nothing while it reads or loads.
 *
 * @param aktiv - The Stellwert of Aktiv.
 * @returns The words; none where there is nothing to say.
 */
export function activeSaysOf(aktiv: Pick<Stellwert<'aktiv'>, 'status' | 'read' | 'unreadable'>): string | undefined {
    if (aktiv.status === 'notSet' || aktiv.read?.kind === 'leer') {
        return translate('datetime_vorlesen_nicht_gesetzt');
    }
    return aktiv.unreadable ? translate('datetime_vorlesen_wert_unlesbar') : undefined;
}
