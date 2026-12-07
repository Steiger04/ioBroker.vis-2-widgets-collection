/**
 * Hook for local value state management with type conversion and debounced backend writes.
 *
 * @module hooks/useValueState
 * @remarks
 * This hook is used by multiple widgets to keep a local “optimistic” value in sync with ioBroker state.
 * It supports:
 * - type-aware conversion via the configured `OidObject.type`
 * - throttled/debounced writes via {@link module:hooks/useDebounce}, or an immediate write on the same
 *   binding (ADR-0110 Nr. 5)
 * - a short “ignore window” to avoid immediately re-applying backend echoes while the user is interacting
 * - two outputs of one backend decision: `hasForeignChange` (Fremdänderung, CONTEXT — any change
 *   another party made) and `hasBackendChange` (Signifikante Backend-Änderung, CONTEXT — a
 *   Fremdänderung that also passes the jitter filter); ADR-0087 and its 2026-11-02 addendum
 * - on request of the caller, confirmed writing (ADR-0144): the outcome of each value sent — taken
 *   (the socket answered), saved (a reported update with a new `ts` within the caller's deadline) or
 *   not saved (rejected, or no such update), which takes the optimistic value back. Without the
 *   request none of it runs: no extra state and no extra render.
 *
 * The decision logic is exported as pure transitions ({@link convertToOidType},
 * {@link isSignificantBackendChange}, {@link decideBackendChange} — the useOptimisticNumber /
 * useEditorHistory pattern) so the echo/significance contract is testable without React.
 * The hook itself is a thin shell: context reads, the observation state carrying the last
 * decision's `next` state (decided while rendering, when the observed snapshot changes), the
 * ignore window as state a timer closes, and the write wiring.
 */

import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CollectionContext } from '../components/CollectionProvider';
import isNumber from '../lib/helper/isNumber';
import isOidReadOnly from '../lib/helper/isOidReadOnly';
import useDebounce from './useDebounce';
import type { OidObject, OidType, CommonObjectFieldsRxData, DelayFieldsRxData } from '../types';
import { type VisRxWidgetState } from '@iobroker/types-vis-2';
import { DEFAULT_WRITE_DELAY_MS, VALUE_NOT_CHANGED_TIMESTAMP } from '../lib/constants';

/**
 * Converts a primitive value to the configured ioBroker OID type.
 *
 * @param value - Value to convert.
 * @param oidType - Target type as configured by the selected OID.
 * @returns The converted value or `undefined` if the conversion is not valid.
 * @remarks
 * Conversion rules:
 * - `string`: `String(value)`
 * - `number`: only converts if the input is numeric
 * - `boolean`: only the string `"true"` (case-insensitive) becomes `true`
 * - `mixed`: attempts boolean → number → string
 */
export function convertToOidType(
    value: string | number | boolean,
    oidType: OidType | undefined,
): string | number | boolean | undefined {
    switch (oidType) {
        case 'string':
            return String(value);
        case 'number':
            return isNumber(value) ? Number(value) : undefined;
        /*
         * Mixed type: tries to convert in this order:
         * - "true"/"false" (case-insensitive) → boolean
         * - numeric values → number
         * - everything else → string
         *
         * Note: numeric booleans (1/0) are treated as numbers, not booleans.
         */
        case 'mixed':
            return /^true$/i.test(String(value))
                ? true
                : /^false$/i.test(String(value))
                  ? false
                  : isNumber(value)
                    ? Number(value)
                    : String(value);
        /*
         * Boolean type: only the string "true" (case-insensitive) becomes true.
         * All other values (including "1", "yes", etc.) become false.
         */
        case 'boolean':
            return /^true$/i.test(String(value));
        default:
            return value;
    }
}

/**
 * Determines whether a backend value change should be treated as significant.
 *
 * @param prevValue - Previously observed value.
 * @param currentValue - Newly observed value.
 * @returns `true` if the change is considered significant.
 * @remarks
 * This is only evaluated when the backend "last change" timestamp has changed.
 * Type-aware (ADR-0087): while both sides coerce to finite numbers, a delta of
 * at least 1 is significant (the numeric jitter filter); as soon as one side
 * does not coerce (pure strings like `"#ff0000"` or `"an"`/`"aus"`), ANY change
 * is significant — the former `NaN >= 1` comparison silently swallowed those
 * forever.
 */
export function isSignificantBackendChange(
    prevValue: string | number | boolean | undefined | null,
    currentValue: string | number | boolean | undefined | null,
): boolean {
    const prevStr = String(prevValue ?? '');
    const currStr = String(currentValue ?? '');

    if (prevStr === currStr) {
        return false;
    }

    const prevNum = Number(prevValue ?? 0);
    const currNum = Number(currentValue ?? 0);

    if (!Number.isFinite(prevNum) || !Number.isFinite(currNum)) {
        return true;
    }

    return Math.abs(prevNum - currNum) >= 1;
}

/** Observed backend snapshot the significance decision runs over. */
export interface BackendChangeState {
    /** Last observed `lc` of the bound state (`undefined` until the first observation). */
    lc: number | undefined;
    /** Last observed raw value. */
    value: string | number | boolean | undefined | null;
}

/** Result of {@link decideBackendChange}: both flags plus the state to carry forward. */
export interface BackendChangeDecision {
    /**
     * Fremdänderung (CONTEXT): another party changed the state — neither the own write
     * (sentinel), nor its echo (ignore window), nor the first observation; the `lc` moved.
     * No value filter (ADR-0087 addendum 2026-11-02).
     */
    foreign: boolean;
    /**
     * Signifikante Backend-Änderung (CONTEXT): a {@link BackendChangeDecision.foreign} change
     * that also passes {@link isSignificantBackendChange} (the numeric jitter filter, ADR-0087).
     */
    significant: boolean;
    /** State to remember for the next decision. */
    next: BackendChangeState;
}

/**
 * Pure significance decision over one observed backend snapshot.
 *
 * @param prev - Previously observed state (the last decision's `next`).
 * @param current - The observation landing this render (`lc` + raw value).
 * @param current.lc - Last-change timestamp of the observed state.
 * @param current.value - Raw value of the observed state.
 * @param inIgnoreWindow - Whether the ignore window of an own write is open (its echo is absorbed).
 * @returns The decision plus the state to remember.
 * @remarks
 * Precedence (first match wins):
 * 1. own optimistic write (`lc` = the {@link VALUE_NOT_CHANGED_TIMESTAMP} sentinel) → neither flag
 * 2. inside the ignore window → neither flag (the own write's backend echo)
 * 3. first observation (`prev.lc === undefined`) → neither flag (initialisation)
 * 4. otherwise `foreign` iff `lc` changed (Fremdänderung); `significant` iff `foreign` AND the
 *    value change is significant ({@link isSignificantBackendChange}) — ADR-0087 addendum
 *    2026-11-02: the second output of the same decision, not a second decision.
 */
export function decideBackendChange(
    prev: BackendChangeState,
    current: { lc: number | undefined; value: string | number | boolean | undefined | null },
    inIgnoreWindow: boolean,
): BackendChangeDecision {
    if (current.lc === VALUE_NOT_CHANGED_TIMESTAMP) {
        return {
            foreign: false,
            significant: false,
            next: { lc: VALUE_NOT_CHANGED_TIMESTAMP, value: current.value },
        };
    }

    const next: BackendChangeState = { lc: current.lc, value: current.value };

    if (inIgnoreWindow || prev.lc === undefined) {
        return { foreign: false, significant: false, next };
    }

    const foreign = prev.lc !== current.lc;

    return { foreign, significant: foreign && isSignificantBackendChange(prev.value, current.value), next };
}

/** The snapshot the hook last decided over, the state carried forward and the decision. */
interface Observation {
    oid: string | undefined;
    lc: unknown;
    value: unknown;
    /** Observed only for confirmed writing: a new `ts` is the echo of a sent value (ADR-0144 Nr. 3). */
    ts: unknown;
    next: BackendChangeState;
    foreign: boolean;
    significant: boolean;
}

/** Nothing observed yet: the first observation of a bound OID initialises without a flag. */
const UNOBSERVED: Observation = {
    oid: undefined,
    lc: undefined,
    value: undefined,
    ts: undefined,
    next: { lc: undefined, value: undefined },
    foreign: false,
    significant: false,
};

/** A sent value waiting for its echo: its token and the `ts` reported when it was sent. */
interface AwaitedEcho {
    token: number;
    ts: unknown;
}

const NO_ECHOES: readonly AwaitedEcho[] = [];

/** The settled outcome of a value given to the chain (ADR-0144 Nr. 2). */
export type WriteResult = 'saved' | 'notSaved' | 'dropped';

/**
 * Where the last value given to the chain stands: `waiting` in the debounce, `sent` to the socket,
 * `taken` (the socket answered), `saved` (its echo arrived within the deadline) or `notSaved`.
 */
export type WriteStatus = 'waiting' | 'sent' | 'taken' | 'saved' | 'notSaved';

/** The outcome of the last value given to the chain, as the caller shows it. */
export interface WriteOutcome {
    /** The value as sent (converted to the OID type). */
    readonly value: string | number | boolean;
    readonly status: WriteStatus;
    /** The socket's rejection (e.g. `permissionError`, `NOT_CONNECTED`), for `notSaved` by rejection. */
    readonly error?: unknown;
}

/**
 * What a confirmed write hands back for one value.
 *
 * @remarks
 * A value the debounce drops has no outcome of its own (`taken` false, `outcome` `dropped`); the last
 * one sent counts. Once the widget is gone, an outcome not decided by then stays open.
 */
export interface WriteTicket {
    /** `true` once the socket answered; `false` on a rejection, a dropped value or a passed deadline. */
    readonly taken: Promise<boolean>;
    /** The settled outcome. */
    readonly outcome: Promise<WriteResult>;
}

/** Options of {@link module:hooks/useValueState.default}. */
export interface UseValueStateOptions {
    /**
     * Confirmed writing (ADR-0144): report the outcome of each value sent; `deadline` (ms) is how long
     * after the send its echo may take. Asked for once per binding; without it nothing changes.
     */
    confirm?: { deadline: number };
}

/** One value on its way through a confirmed write: the hook's bookkeeping, outside of React state. */
interface PendingWrite {
    token: number;
    value: string | number | boolean;
    resolveTaken: (taken: boolean) => void;
    resolveOutcome: (result: WriteResult) => void;
    answered: boolean;
    echoed: boolean;
    decided: boolean;
    timer?: ReturnType<typeof setTimeout>;
}

/** Options of {@link UseValueStateReturn.updateValue}. */
export interface UpdateValueOptions {
    /**
     * Send past the debounce: the value goes to `context.setValue` at once and a waiting value is
     * dropped. The optimistic patch and the ignore window stay, so the echo is no Fremdänderung
     * (ADR-0087). A debounce would swallow the press value of a short Taster-Betätigung.
     */
    immediate?: boolean;
}

/**
 * Return type for {@link module:hooks/useValueState.default}; `Confirmed` is whether the caller asked
 * for confirmed writing ({@link UseValueStateOptions.confirm}).
 */
export interface UseValueStateReturn<Confirmed extends boolean = false> {
    /** Current (optimistic) value for the configured OID. */
    value: string | number | boolean | undefined | null;

    /**
     * Signifikante Backend-Änderung (CONTEXT): the last observation was a Fremdänderung that
     * passes the numeric jitter filter (delta ≥ 1 while both sides are numeric, ADR-0087).
     * A state, not an event — it stays true until the next observation decides otherwise.
     */
    hasBackendChange: boolean;

    /**
     * Fremdänderung (CONTEXT): the last observation was a change by another party, of ANY size
     * (ADR-0087 addendum 2026-11-02). The Slider syncs on this; Input and Light2 keep
     * {@link UseValueStateReturn.hasBackendChange}. A state, not an event, like that flag.
     */
    hasForeignChange: boolean;

    /**
     * Sperre (CONTEXT): the control must be disabled — the widget is display-only
     * (`onlyDisplay`) or the BOUND object is not writable (`write === false`).
     * Deliberately wider than the {@link UseValueStateReturn.updateValue} guard.
     */
    locked: boolean;

    /**
     * Updates the local widget value and writes it to the backend, behind the debounce by default.
     *
     * @param value - New value (string/number/boolean). `null` is intentionally not supported.
     * @param options - See {@link UpdateValueOptions}.
     * @returns With confirmed writing the value's {@link WriteTicket} (`undefined` for a value the
     * guards stop); otherwise nothing.
     */
    updateValue: (
        value: string | number | boolean,
        options?: UpdateValueOptions,
    ) => Confirmed extends true ? WriteTicket | undefined : void;

    /**
     * Confirmed writing only ({@link UseValueStateOptions.confirm}): where the last value given to the
     * chain stands. `undefined` before the first value and always without the request.
     */
    outcome: WriteOutcome | undefined;
}

/**
 * Manages a value associated with an OID, including conversion and debounced writes.
 *
 * @param idName - Name of the OID property (e.g. `"oid"`, `"oid1"`, `"oid2"`).
 * @param options - See {@link UseValueStateOptions}; without them the chain works as it always did.
 * @returns An object containing the current value, both backend-change flags, the Sperre
 * (`locked`) and an update function.
 * @example
 * ```tsx
 * const { value, updateValue, hasBackendChange } = useValueState('oid');
 *
 * return (
 *   <TextField
 *     value={String(value ?? '')}
 *     error={hasBackendChange}
 *     onChange={e => updateValue(e.target.value)}
 *   />
 * );
 * ```
 * @remarks
 * Delay configuration is read from `DelayFieldsRxData` when available. A missing or non-numeric
 * delay/interval writes with the field defaults — 300 ms debounce, 200 ms throttle (see
 * {@link module:hooks/useDebounce}); an explicit `0` writes at once. The echo-ignore window
 * spans `Number(delay) || 300` (a configured `0` still yields 300) plus 1500 ms.
 *
 * Confirmed writing (ADR-0144): the deadline runs from the moment a value is sent. The echo is the next
 * reported update with a new `ts` (an unchanged value keeps its `lc`); sent values take the echoes in
 * order, and an echo is never a Fremdänderung, also after the ignore window. Saved needs the echo and
 * the socket's answer, in either order. Not saved — a rejection, or no echo by the deadline — takes the
 * optimistic value back to the value last reported, unless a newer report arrived or a newer value was
 * given since.
 */
function useValueState(idName: string, options?: undefined): UseValueStateReturn;
function useValueState(
    idName: string,
    options: UseValueStateOptions & { confirm: { deadline: number } },
): UseValueStateReturn<true>;
function useValueState(idName: string, options?: UseValueStateOptions): UseValueStateReturn<boolean>;
function useValueState(idName: string, options?: UseValueStateOptions): UseValueStateReturn<boolean> {
    const { setState, setValue, widget, getPropertyValue, values } = useContext(CollectionContext);

    const oidObject = widget.data[`${idName}Object` as keyof CommonObjectFieldsRxData] as OidObject | undefined;

    const value = getPropertyValue(idName);

    // Sperre: decided against the object actually bound, not the root `write` copy.
    const onlyDisplay = (widget.data as Partial<CommonObjectFieldsRxData>).onlyDisplay;
    const objectWrite = oidObject?.write;
    const locked = useMemo(() => isOidReadOnly({ onlyDisplay, write: objectWrite }), [onlyDisplay, objectWrite]);

    // The ignore window of the own write: open from the write until a timer closes it.
    const [inIgnoreWindow, setInIgnoreWindow] = useState(false);
    const ignoreTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    useEffect(() => () => clearTimeout(ignoreTimerRef.current), []);

    // Echo-ignore window only — the write itself debounces in useDebounce.
    const delay = Number((widget.data as Partial<DelayFieldsRxData>).delay) || DEFAULT_WRITE_DELAY_MS;

    // Confirmed writing is the caller's request (ADR-0144 Nr. 1); its deadline runs from the send.
    const deadline = options?.confirm?.deadline;
    const confirming = deadline !== undefined;

    const oid = oidObject?._id;
    const currentLc = oid ? values[`${oid}.lc`] : undefined;
    const currentValue = oid ? values[`${oid}.val`] : undefined;
    const currentTs = confirming && oid ? values[`${oid}.ts`] : undefined;

    // Confirmed writing: the sent values waiting for their echo (oldest first), the token up to which the
    // render recognised echoes (tokens go out in order), and the outcome of the last value given. Never set
    // without the request.
    const [awaiting, setAwaiting] = useState<readonly AwaitedEcho[]>(NO_ECHOES);
    const [echoedUpTo, setEchoedUpTo] = useState(0);
    const [outcome, setOutcome] = useState<WriteOutcome | undefined>(undefined);

    // The last observed snapshot and its decision. A changed snapshot is decided while rendering;
    // without a bound OID nothing is decided and the remembered state stays.
    const [observation, setObservation] = useState<Observation>(UNOBSERVED);
    let { foreign: hasForeignChange, significant: hasBackendChange } = observation;
    if (
        !Object.is(observation.oid, oid) ||
        !Object.is(observation.lc, currentLc) ||
        !Object.is(observation.value, currentValue) ||
        !Object.is(observation.ts, currentTs)
    ) {
        let { next } = observation;
        hasForeignChange = false;
        hasBackendChange = false;
        if (oid) {
            // The echo of the oldest sent value: a reported update with a new ts (ADR-0144 Nr. 3).
            const head = awaiting[0];
            const isEcho =
                head !== undefined &&
                currentLc !== VALUE_NOT_CHANGED_TIMESTAMP &&
                !Object.is(currentTs, observation.ts) &&
                !Object.is(currentTs, head.ts);
            if (isEcho) {
                // Never a Fremdänderung, also after the ignore window.
                next = { lc: currentLc, value: currentValue };
                setAwaiting(awaiting.slice(1));
                setEchoedUpTo(head.token);
            } else {
                const decision = decideBackendChange(next, { lc: currentLc, value: currentValue }, inIgnoreWindow);
                next = decision.next;
                hasForeignChange = decision.foreign;
                hasBackendChange = decision.significant;
            }
        }
        setObservation({
            oid,
            lc: currentLc,
            value: currentValue,
            ts: currentTs,
            next,
            foreign: hasForeignChange,
            significant: hasBackendChange,
        });
    }

    // Confirmed writing's bookkeeping: per value, outside of React state. The refs below are read only
    // in callbacks and effects. `awaiting` above holds the same values as state, because the render
    // recognises their echoes; the map here holds what only the callbacks need (promises, timer, flags).
    const pendingRef = useRef(new Map<number, PendingWrite>());
    const debouncedWriteRef = useRef<PendingWrite | undefined>(undefined);
    const tokenRef = useRef(0);
    const latestTokenRef = useRef(0);
    // The value last reported and the ts seen last, for the take-back and an echo's baseline.
    const reportedRef = useRef<BackendChangeState | undefined>(undefined);
    const seenTsRef = useRef<unknown>(undefined);
    useEffect(() => {
        if (!confirming) {
            return;
        }
        seenTsRef.current = currentTs;
        if (currentLc !== VALUE_NOT_CHANGED_TIMESTAMP) {
            reportedRef.current = { value: currentValue, lc: currentLc };
        }
    }, [confirming, currentTs, currentLc, currentValue]);
    // Whether the hook is mounted. Declared before the debounce, so its cleanup runs before the debounce
    // sends a waiting value at the unmount.
    const mountedRef = useRef(false);
    useEffect(() => {
        mountedRef.current = true;
        const pending = pendingRef.current;
        return () => {
            mountedRef.current = false;
            pending.forEach(write => clearTimeout(write.timer));
        };
    }, []);

    /** Shows the outcome of the last value given; an older value's outcome is not shown. */
    const showOutcome = useCallback((write: PendingWrite, status: WriteStatus, error?: unknown): void => {
        if (write.token === latestTokenRef.current) {
            setOutcome(error === undefined ? { value: write.value, status } : { value: write.value, status, error });
        }
    }, []);

    /** Settles a sent value; not saved takes the optimistic value back (ADR-0144 Nr. 4). */
    const decide = useCallback(
        (write: PendingWrite, result: 'saved' | 'notSaved', error?: unknown): void => {
            if (write.decided) {
                return;
            }
            write.decided = true;
            clearTimeout(write.timer);
            pendingRef.current.delete(write.token);
            setAwaiting(prev => prev.filter(echo => echo.token !== write.token));
            showOutcome(write, result, error);
            write.resolveOutcome(result);
            if (result === 'notSaved' && oid && write.token === latestTokenRef.current) {
                const reported = reportedRef.current;
                // Only while the value shown is still the optimistic one: a newer report stays.
                setState((prevState: VisRxWidgetState) =>
                    prevState.values[`${oid}.lc`] === VALUE_NOT_CHANGED_TIMESTAMP
                        ? {
                              values: {
                                  ...prevState.values,
                                  [`${oid}.val`]: reported?.value,
                                  [`${oid}.lc`]: reported?.lc,
                              },
                          }
                        : { values: prevState.values },
                );
                // The take-back is no Fremdänderung: the decision carries the reported state forward.
                setObservation(prev =>
                    prev.lc === VALUE_NOT_CHANGED_TIMESTAMP
                        ? { ...prev, next: reported ?? { lc: undefined, value: undefined } }
                        : prev,
                );
            }
        },
        [oid, setState, showOutcome],
    );

    // The echoes the render recognised reach the bookkeeping here: every value still on its way up to
    // that token got its echo (a value settled before is no longer pending).
    useEffect(() => {
        for (const write of [...pendingRef.current.values()]) {
            if (write.token <= echoedUpTo && !write.echoed && !write.decided) {
                write.echoed = true;
                if (write.answered) {
                    decide(write, 'saved');
                }
            }
        }
    }, [echoedUpTo, decide]);

    /** Sends one value of a confirmed write and follows it to its outcome. */
    const sendConfirmed = useCallback(
        (id: string, value: string | number | boolean, write: PendingWrite): void => {
            const answer = setValue(id, value);
            if (!mountedRef.current) {
                // The debounce sends its waiting value at the unmount: it goes out and its taken follows the
                // answer, but its outcome stays open — no render sees an echo any more, nothing is taken back.
                if (answer) {
                    answer.then(
                        () => write.resolveTaken(true),
                        () => write.resolveTaken(false),
                    );
                } else {
                    write.resolveTaken(false);
                }
                return;
            }
            if (!answer) {
                // Nothing went out (the context had no id to write): not taken, and not saved — the value
                // goes back like a rejected one (ADR-0144 Nr. 4).
                write.resolveTaken(false);
                decide(write, 'notSaved');
                return;
            }
            pendingRef.current.set(write.token, write);
            setAwaiting(prev => [...prev, { token: write.token, ts: seenTsRef.current }]);
            showOutcome(write, 'sent');
            write.timer = setTimeout(() => {
                if (write.echoed) {
                    // The echo came in time; saved waits for the socket's answer.
                    return;
                }
                if (!write.answered) {
                    write.resolveTaken(false);
                }
                decide(write, 'notSaved');
            }, deadline);
            answer.then(
                () => {
                    if (write.decided) {
                        return;
                    }
                    write.answered = true;
                    write.resolveTaken(true);
                    if (write.echoed) {
                        decide(write, 'saved');
                    } else {
                        showOutcome(write, 'taken');
                    }
                },
                (error: unknown) => {
                    write.resolveTaken(false);
                    decide(write, 'notSaved', error);
                },
            );
        },
        [deadline, decide, setValue, showOutcome],
    );

    /** The debounce's way out for a confirmed write: it sends the value given last. */
    const sendFromDebounce = useCallback(
        (id: string, value: string | number | boolean): void => {
            const write = debouncedWriteRef.current;
            debouncedWriteRef.current = undefined;
            if (write) {
                sendConfirmed(id, value, write);
            } else {
                void setValue(id, value);
            }
        },
        [sendConfirmed, setValue],
    );

    const debounce = useDebounce({
        oidObject,
        data: {
            delay: (widget.data as Partial<DelayFieldsRxData>).delay,
            sampleInterval: (widget.data as Partial<DelayFieldsRxData>).sampleInterval,
            sampleIntervalValue: (widget.data as Partial<DelayFieldsRxData>).sampleIntervalValue,
        },
        send: confirming ? sendFromDebounce : undefined,
    });
    const updateValue = useCallback(
        (value: string | number | boolean, options?: UpdateValueOptions): WriteTicket | undefined => {
            if (!oidObject?._id) {
                return undefined;
            }

            // Never write to a read-only state, even if a widget forgets the UI guard
            // (lenient: only an explicit common.write === false blocks).
            // The Sperre (`locked`, CONTEXT "Sperre") is deliberately WIDER than this
            // guard: Light2's Hilfs-OIDs can carry a leaked `onlyDisplay` (ADR-0096,
            // no heal) — a guard on `onlyDisplay` would stop their writes.
            if (oidObject?.write === false) {
                return undefined;
            }

            const processedValue = convertToOidType(value, oidObject?.type);

            if (processedValue === undefined || processedValue === null) {
                return undefined;
            }

            setState((prevState: VisRxWidgetState) => ({
                values: {
                    ...prevState.values,
                    [`${oidObject._id}.val`]: processedValue,
                    [`${oidObject._id}.lc`]: VALUE_NOT_CHANGED_TIMESTAMP,
                },
            }));

            clearTimeout(ignoreTimerRef.current);
            setInIgnoreWindow(true);
            ignoreTimerRef.current = setTimeout(() => setInIgnoreWindow(false), delay + 1500);
            setObservation(prev => ({
                ...prev,
                next: { lc: VALUE_NOT_CHANGED_TIMESTAMP, value: processedValue },
            }));

            if (!confirming) {
                if (options?.immediate) {
                    debounce?.cancel();
                    void setValue(oidObject._id, processedValue);
                    return undefined;
                }

                if (debounce) {
                    debounce.next(processedValue);
                }
                return undefined;
            }

            // Confirmed writing: a value still waiting in the debounce has no outcome of its own.
            const dropped = debouncedWriteRef.current;
            debouncedWriteRef.current = undefined;
            if (dropped) {
                dropped.resolveTaken(false);
                dropped.resolveOutcome('dropped');
            }

            let resolveTaken: (taken: boolean) => void = () => undefined;
            let resolveOutcome: (result: WriteResult) => void = () => undefined;
            const ticket: WriteTicket = {
                taken: new Promise<boolean>(resolve => {
                    resolveTaken = resolve;
                }),
                outcome: new Promise<WriteResult>(resolve => {
                    resolveOutcome = resolve;
                }),
            };
            tokenRef.current += 1;
            latestTokenRef.current = tokenRef.current;
            const write: PendingWrite = {
                token: tokenRef.current,
                value: processedValue,
                resolveTaken,
                resolveOutcome,
                answered: false,
                echoed: false,
                decided: false,
            };

            if (options?.immediate || !debounce) {
                debounce?.cancel();
                sendConfirmed(oidObject._id, processedValue, write);
                return ticket;
            }

            debouncedWriteRef.current = write;
            showOutcome(write, 'waiting');
            debounce.next(processedValue);
            return ticket;
        },
        [confirming, delay, debounce, oidObject, sendConfirmed, setState, setValue, showOutcome],
    );

    return {
        value,
        hasBackendChange,
        hasForeignChange,
        locked,
        updateValue,
        outcome,
    };
}

export default useValueState;
