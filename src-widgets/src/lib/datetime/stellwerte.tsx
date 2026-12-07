/**
 * Writing the Stellwerte of a type of the family (ADR-0134 with its Nachtrag, ADR-0144, ADR-0143): the one way
 * Wecker, Zeitraum and Kalender write, tell „Nicht gespeichert“ and speak.
 *
 * @module lib/datetime/stellwerte
 * @remarks
 * A type asks once per widget for the writing ({@link useStellwertWriting}) and once per Stellwert for its handle
 * ({@link useStellwert}). Nothing here writes by itself: a type writes only from the handler of a user action
 * ({@link StellwertWriting.write}), never on mount, by a timer or an effect, and never retries.
 *
 * - **Way:** each Stellwert through its Schreibkette with `ack: false`, confirmed within the family's five seconds
 *   (ADR-0144); several Stellwerte of one action as one sequence on the chain (`hooks/writeSequence`), each further
 *   step once the one before is taken, a rejected step ending it.
 * - **When:** a discrete action at once, a stepping one after the chain's rest (ADR-0134 Nr. 3).
 * - **What:** the steps the action touched, also unchanged; „switch on when changed“ adds Aktiv = on as the last
 *   step, only while Aktiv is bound and off (Nr. 4).
 * - **Shown:** the reported values; a value not saved goes back to the reported one, and its Stellwert is
 *   {@link Stellwert.notSaved} until the next action at the widget or a new reported value of it (ADR-0143 Nr. 5).
 * - **Spoken:** one polite live region per widget ({@link StellwertLiveRegion}) says once what the user's own action
 *   changes; never a Fremdänderung, an echo or the Lage (ADR-0143 Nr. 7).
 * - **Locks:** a Stellwert that cannot be written has no controls ({@link Stellwert.writable}); a loading one and the
 *   Stellwerte of a running sequence are locked for a while ({@link Stellwert.held}), with `aria-disabled`, so the
 *   focus stays (Nr. 3).
 */
import { useCallback, useContext, useEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react';

import { CollectionContext } from '../../components/CollectionProvider';
import { InMiniDialogContext } from '../widgetFamily/MiniDialog';
import useValueState, { type UseValueStateReturn, type WriteTicket } from '../../hooks/useValueState';
import writeSequence from '../../hooks/writeSequence';
import { translate } from '../translate';
import { PATIENCE, isWithoutValue, useReported } from './missing';
import { readActive } from './valueForms';
import type { StellwertName } from './stellwertFields';

/** How long a written value may take to come back as a reported update: the family's patience (ADR-0134 Nr. 8). */
export const STELLWERT_DEADLINE = PATIENCE;

/**
 * Where a Stellwert stands: `unbound` — no data point; `loading` — bound, its value not there yet (at most the
 * family's five seconds); `notSet` — none after the five seconds, or empty (ADR-0143 Nr. 1); `value` — it reports one.
 */
export type StellwertStatus = 'unbound' | 'loading' | 'notSet' | 'value';

/** One Stellwert of a widget, as the type shows and writes it. */
export interface Stellwert {
    readonly name: StellwertName;
    /** Whether a data point is bound. */
    readonly bound: boolean;
    /** The value it shows: the reported one; while being stepped, the value given last. */
    readonly value: unknown;
    readonly status: StellwertStatus;
    /** Bound, and no state arrived within the five seconds: the only case of a mild Ausfallhinweis. */
    readonly missing: boolean;
    /** The `common.type` of the bound data point, as picked. */
    readonly type: unknown;
    /** Bound, and neither the data point nor the widget forbids writing: only then has it controls. */
    readonly writable: boolean;
    /** Its value is loading: the controls whose result depends on it are locked for a while. */
    readonly loading: boolean;
    /** A sequence that writes it is running: its controls are locked for a while. */
    readonly inSequence: boolean;
    /** Locked for a while ({@link Stellwert.loading} or {@link Stellwert.inSequence}): `aria-disabled`, never `disabled`. */
    readonly held: boolean;
    /** The user's last action did not save it, and nothing newer of it was reported. */
    readonly notSaved: boolean;
    /** Internal, for the writing: its Schreibkette. */
    readonly chain: UseValueStateReturn<true>;
    /** Internal, for the writing: the `ts` reported last. */
    readonly ts: unknown;
}

/** One Stellwert an action writes, and its value in the stored form; none: it is not written. */
export interface StellwertStep {
    readonly stellwert: Stellwert;
    readonly value: string | number | boolean | undefined;
}

/** How an action writes. */
export interface WriteHow {
    /** `discrete` (switch, tap on a day, duration pill): at once; `stepping` (±, weekday toggles): after the rest. */
    readonly kind: 'discrete' | 'stepping';
    /**
     * „Switch on when changed“: the Aktiv Stellwert and its value for on, added as the last step while Aktiv is bound,
     * writable and reads off.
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
    /** Internal, for the writing: the number of the last action. */
    readonly action: number;
    /** Internal, for the writing: the „nicht gespeichert“ per Stellwert. */
    readonly notSaved: Readonly<Partial<Record<StellwertName, NotSavedMark>>>;
    /** Internal, for the writing: the Stellwerte of the running sequence. */
    readonly sequence: readonly StellwertName[];
}

const NO_SEQUENCE: readonly StellwertName[] = [];

/**
 * Whether Aktiv reads off: bound, writable, a value that reads, and off. Empty or unreadable is no „off“ (ADR-0143).
 *
 * @param aktiv - The Aktiv Stellwert.
 * @returns Whether it does.
 */
const readsOff = (aktiv: Stellwert): boolean => {
    const read = aktiv.writable ? readActive(aktiv.value) : undefined;
    return read?.kind === 'aktiv' && !read.on;
};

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
            const written = steps.filter(
                (step): step is StellwertStep & { value: string | number | boolean } =>
                    step.value !== undefined && step.stellwert.writable,
            );
            const { activate } = how;
            if (
                written.length &&
                activate?.value !== undefined &&
                !written.some(({ stellwert }) => stellwert.name === activate.stellwert.name) &&
                readsOff(activate.stellwert)
            ) {
                written.push(activate as StellwertStep & { value: string | number | boolean });
            }
            if (!written.length) {
                return Promise.resolve({ current: true, notSaved: [] });
            }

            /** Follows a step to its outcome: not saved marks its Stellwert and is said once per action. */
            const follow = (ticket: WriteTicket, { stellwert }: StellwertStep): void => {
                void ticket.outcome.then(result => {
                    if (result !== 'notSaved' || !mountedRef.current || thisAction !== actionRef.current) {
                        return;
                    }
                    setNotSaved(marks => ({ ...marks, [stellwert.name]: { action: thisAction, ts: stellwert.ts } }));
                    if (announcedRef.current !== thisAction) {
                        announcedRef.current = thisAction;
                        announce(translate('datetime_stellmeldung_nicht_gespeichert'));
                    }
                });
            };

            const names = written.map(({ stellwert }) => stellwert.name);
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
                written.map((step, index) => ({
                    value: step.value,
                    chain: {
                        updateValue: (value, options) => {
                            const ticket = step.stellwert.chain.updateValue(value, options);
                            if (ticket) {
                                follow(ticket, step);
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

    return { write, acted, announce, announcement, action, notSaved, sequence };
}

/**
 * One Stellwert of the widget, by the name of its id field.
 *
 * @param name - The Stellwert.
 * @param writing - The widget's writing.
 * @returns Its handle.
 */
export function useStellwert(name: StellwertName, writing: StellwertWriting): Stellwert {
    const { widget, values } = useContext(CollectionContext);
    const chain = useValueState(name, { confirm: { deadline: STELLWERT_DEADLINE } });
    const data = widget.data as unknown as Record<string, unknown>;
    const id = data[name];
    const bound = typeof id === 'string' && id.trim() !== '';
    const value = chain.value;
    // Wrapped, so that a reported null is a value (empty), not one still awaited.
    const reported = useReported(bound && value === undefined ? undefined : { value });
    const loading = bound && reported === undefined;
    const missing = bound && reported === null;
    const status: StellwertStatus = !bound
        ? 'unbound'
        : loading
          ? 'loading'
          : missing || isWithoutValue(value)
            ? 'notSet'
            : 'value';
    const ts = bound ? values[`${id}.ts`] : undefined;
    const mark = writing.notSaved[name];
    const inSequence = writing.sequence.includes(name);
    return {
        name,
        bound,
        value,
        status,
        missing,
        type: (data[`${name}Object`] as { type?: unknown } | undefined)?.type,
        writable: bound && !chain.locked,
        loading,
        inSequence,
        held: loading || inSequence,
        notSaved: mark !== undefined && mark.action === writing.action && Object.is(mark.ts, ts),
        chain,
        ts,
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
export function activeSaysOf(aktiv: Pick<Stellwert, 'status' | 'value'>): string | undefined {
    const read = aktiv.status === 'value' ? readActive(aktiv.value) : undefined;
    if (aktiv.status === 'notSet' || read?.kind === 'leer') {
        return translate('datetime_vorlesen_nicht_gesetzt');
    }
    return aktiv.status === 'value' && read === undefined ? translate('datetime_vorlesen_wert_unlesbar') : undefined;
}
