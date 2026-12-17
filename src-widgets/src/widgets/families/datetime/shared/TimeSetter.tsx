/**
 * The Uhrzeit-Steller (ADR-0136 no. 4, ADR-0138 no. 6): a Tageszeit set by steps, for the Wecker and the Zeitraum.
 *
 * @module widgets/families/datetime/shared/TimeSetter
 * @remarks
 * Two wheels, hour and minute: the value with its neighbours, the earlier one above and the later one below, each in
 * the Neutralstufe at a smaller size (ADR-0136 Nachtrag 2026-12-13). One draws a wheel, up for later, or takes a
 * neighbour; the value itself is a spinbutton for the keyboard. The neighbours are pointer targets of at least
 * {@link CONTROL_EDGE} px without a tab stop of their own, named by what they do. Let go in motion a wheel runs on a
 * little; every row glides to its place by a transition of the browser, none under `prefers-reduced-motion`. The steps
 * are `widgets/families/datetime/shared/timeSteps`'s: the minute by the Minutenschritt with carry, a value off the grid to the next grid
 * value, the hour round all 24 hours, nothing below a lower bound. Under 12 hours AM or PM stands beside the digits
 * and the hour still runs through all 24; there is no AM/PM key. Every digit keeps its Ziffernplatz, the hour two.
 *
 * Holding a neighbour repeats at a fixed rate without acceleration — the first repeat after {@link HOLD_DELAY} ms, then every
 * {@link HOLD_RATE} ms. A press, hold or drag is the Steller's own: it shows what it has stepped to and reports, once, at its
 * end (release, cancel, leave, a lock, a refused step, the Steller going), the final value — the caller sees no
 * gesture, only „set to X“ (`onSet`), as from a key step or a click without a press. What a press or hold has stepped
 * to lives in a {@link TimeHold} of this module ({@link useTimeHold}): a type that shows the Tageszeit elsewhere as
 * well (the Wecker's Nächste-Zeile, the Zeitraum's head and hint line) creates it above the Steller and reads
 * {@link TimeHold.at} from it, so those parts follow the press at once while nothing is written. That is the
 * Steller's only timer, and it runs only while held. It writes nothing: when to write is the caller's (after the
 * Schreibkette's rest, ADR-0134 no. 3). While nothing is set or the value is unreadable, the first step starts from
 * the caller's start value.
 */
import { Box, ButtonBase, Typography } from '@mui/material';
import {
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type KeyboardEvent,
    type PointerEvent,
    type ReactElement,
} from 'react';

import { translate } from '@/core/util/translate';
import type { TextWidths } from '@/widgets/families/shared/stageChoice';
import { useReducedMotion } from '@/widgets/families/shared/motion';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import { CONTROL_EDGE } from '@/widgets/families/shared/controlEdge';
import Digits, { Colon } from './Digits';
import { formatterOf } from '@/widgets/families/shared/formatters';
import { framedUnitText } from './framedUnits';
import { SET_TIME_TEXT, TIME_TEXT, type TimeText } from './timeAndDate';
import { has12Hours } from './timeOfDay';
import { stepEnds, stepTime, type StepDirection, type TimeField } from './timeSteps';

/** The first repeat of a held neighbour after this many ms (a Startwert). */
export const HOLD_DELAY = 500;

/** Then a repeat every this many ms (a Startwert). */
export const HOLD_RATE = 150;

/** What a press, hold or drag has stepped to, until it ends: the Steller's, readable where it is created. */
export interface TimeHold {
    /** The Tageszeit stepped to in minutes after midnight; none while no wheel is. */
    readonly at: number | undefined;
}

/** Kept out of the interface: how the Steller sets a hold. Only the Steller sets it. */
const SETTERS = new WeakMap<TimeHold, (at: number | undefined) => void>();

/** A hold that was not made by {@link useTimeHold}: nothing sets it. */
const NEVER_SET = (): void => undefined;

/**
 * A hold for an Uhrzeit-Steller, created where the Tageszeit it steps is shown as well: hand it to the Steller as
 * `hold`, read {@link TimeHold.at}.
 *
 * @returns The hold.
 */
export function useTimeHold(): TimeHold {
    const [at, set] = useState<number | undefined>(undefined);
    return useMemo(() => {
        const hold: TimeHold = { at };
        SETTERS.set(hold, set);
        return hold;
    }, [at]);
}

/** What the Steller shows: a Tageszeit, or that there is none to show. */
export type TimeSetterValue =
    /** A Tageszeit in minutes after midnight. */
    | { readonly kind: 'time'; readonly minutes: number }
    /** Nothing is set (or it is still loading). */
    | { readonly kind: 'leer' }
    /** The value does not read in its form. */
    | { readonly kind: 'unlesbar' };

/** The Steller's sizes, from the type's plan. */
export interface TimeSetterSizes {
    /** The room of a neighbour above and below the digits, its pointer target, in px; never below {@link CONTROL_EDGE}. */
    readonly key: number;
    /** The neighbours' digits in px. */
    readonly neighbour: number;
    /** The digits in px. */
    readonly digits: number;
    /** AM and PM in px. */
    readonly period: number;
    /** The digits' line height in em. */
    readonly line: number;
}

/** Props of {@link TimeSetter}. */
export interface TimeSetterProps {
    /** What it shows while not pressed: the reported or the optimistic value. */
    readonly value: TimeSetterValue;
    /** Where the first step starts while nothing readable is set, minutes after midnight. */
    readonly start: number;
    /** The Minutenschritt: 1, 5, 10 or 15. */
    readonly step: number;
    /** A lower bound in minutes after midnight (a Zeitpunkt not before now); none: every Tageszeit. */
    readonly min?: number;
    /** The stored `stundenformat`. */
    readonly hours: unknown;
    /** The language of the widget. */
    readonly lang: string;
    readonly sizes: TimeSetterSizes;
    /** The measured widths of a time (`widgets/families/datetime/shared/timeAndDate`). */
    readonly textWidths: TextWidths<TimeText>;
    /** A lock for a while (loading, a sequence running): `aria-disabled`, the focus stays, no step. */
    readonly locked?: boolean;
    /**
     * Set to a final Tageszeit: by a key step, a click without a press (a screen reader), or once at the end of a
     * press, hold or drag, with the value it stepped to.
     */
    readonly onSet: (minutes: number) => void;
    /** Where it keeps a press or hold, for the caller to read; by default its own. */
    readonly hold?: TimeHold;
}

/** Minutes of an hour, in ms. */
const MINUTE_MS = 60_000;

/** The unit formatters of a minute, written out, by language: made once. */
const minuteFormatters = new Map<string, Intl.NumberFormat>();

/** A count of minutes written out, as a screen reader reads it: „30 Minuten“. */
function minutesSpoken(count: number, lang: string): string {
    let formatter = minuteFormatters.get(lang);
    if (!formatter) {
        formatter = new Intl.NumberFormat(lang, { style: 'unit', unit: 'minute', unitDisplay: 'long' });
        minuteFormatters.set(lang, formatter);
    }
    return formatter.format(count);
}

/** A Tageszeit's digits and AM or PM, as the language writes them under its Stundenformat. */
interface ShownParts {
    readonly hour: string;
    readonly minute: string;
    readonly period?: string;
    readonly periodFirst: boolean;
}

/** The parts a Tageszeit is shown in. */
function shownParts(minutes: number, lang: string, with12Hours: boolean): ShownParts {
    const parts = formatterOf(lang, {
        hour: with12Hours ? 'numeric' : '2-digit',
        hourCycle: with12Hours ? 'h12' : 'h23',
        minute: '2-digit',
        timeZone: 'UTC',
    }).formatToParts(minutes * MINUTE_MS);
    const valueOf = (type: Intl.DateTimeFormatPartTypes): string | undefined =>
        parts.find(part => part.type === type)?.value;
    const typeIndex = (type: Intl.DateTimeFormatPartTypes): number => parts.findIndex(part => part.type === type);
    const period = valueOf('dayPeriod');
    return {
        hour: valueOf('hour') ?? '',
        minute: valueOf('minute') ?? '',
        ...(period !== undefined && { period }),
        periodFirst: period !== undefined && typeIndex('dayPeriod') < typeIndex('hour'),
    };
}

/** What a screen reader hears for a spinbutton while nothing readable is set. */
const missingSpoken = (kind: 'leer' | 'unlesbar'): string =>
    translate(kind === 'leer' ? 'datetime_vorlesen_nicht_gesetzt' : 'datetime_vorlesen_unlesbar');

/** The accessible name of a neighbour. */
function keyName(field: TimeField, direction: StepDirection, step: number, lang: string): string {
    if (field === 'hour') {
        return translate(direction === 'up' ? 'datetime_steller_stunde_spaeter' : 'datetime_steller_stunde_frueher');
    }
    return translate(
        direction === 'up' ? 'datetime_vorlesen_spaeter' : 'datetime_vorlesen_frueher',
        framedUnitText('minute', step, lang),
    );
}

/** A press, hold or drag in progress: its timer, the Tageszeit it began at and the one it last stepped to. */
interface Hold {
    readonly field: TimeField;
    readonly direction?: StepDirection;
    readonly from: number;
    timer: ReturnType<typeof setTimeout> | undefined;
    at: number;
}

/** A pointer on a wheel: where it came down, and once it moves what the wheel has turned. */
interface Grip {
    readonly id: number;
    readonly field: TimeField;
    readonly y: number;
    readonly from: number;
    turning: boolean;
    /** Where it was last and how fast it went, in px per ms. */
    last: { y: number; at: number };
    speed: number;
}

/** From so many px on a pointer turns the wheel; below, it taps. */
const GRIP = 6;

/** So many px turn the wheel by one step at most: a long way round stays within a thumb's reach. */
const PITCH = 40;

/** How long a wheel runs on at the speed it is let go with, in ms. */
const RUN_ON = 110;

/** Held still for so long before it is let go, it does not run on, in ms. */
const STILL = 50;

/** The field of the wheel an event comes from. */
const fieldOf = (wheel: HTMLElement): TimeField => (wheel.dataset.datetimeWheel === 'hour' ? 'hour' : 'minute');

/** A click this soon after a drag is its end, in ms. */
const DRAG_CLICK = 80;

/** The rows a wheel draws on either side: the neighbour, and the one that follows it in. */
const ROWS = [-2, -1, 0, 1, 2] as const;

/**
 * So many steps from a Tageszeit, as far as the lower bound lets them go.
 *
 * @param from - The Tageszeit in minutes after midnight.
 * @param field - What steps.
 * @param count - How many, negative for earlier.
 * @param step - The Minutenschritt.
 * @param min - The lower bound.
 * @returns Where they end and how many they were.
 */
function stepsFrom(
    from: number,
    field: TimeField,
    count: number,
    step: number,
    min: number | undefined,
): { at: number; steps: number } {
    const direction = count < 0 ? 'down' : 'up';
    let at = from;
    let steps = 0;
    while (steps < Math.abs(count)) {
        const next = stepTime(at, field, direction, step, min);
        if (next === undefined) {
            break;
        }
        at = next;
        steps += 1;
    }
    return { at, steps: count < 0 ? -steps : steps };
}

/** How long a wheel takes to settle on a step, in ms. */
const SETTLE = 180;

/**
 * AM or PM beside the digits of a Tageszeit one sets: small, on their line.
 *
 * @param props - Component props.
 * @param props.text - What it reads.
 * @param props.digits - The size of the digits in px.
 * @param props.font - Its own size in px.
 * @param props.line - The digits' line height in em.
 * @param props.width - The width of the wider of the two in em.
 * @returns The text in its place.
 */
export function DayPeriod({
    text,
    digits,
    font,
    line,
    width,
}: {
    readonly text: string;
    readonly digits: number;
    readonly font: number;
    readonly line: number;
    readonly width: number;
}): ReactElement {
    return (
        <Typography
            variant="inherit"
            component="span"
            data-datetime-period=""
            sx={{ ...TIME_TEXT, fontSize: digits, lineHeight: line, px: 0.5 }}
        >
            <span style={{ display: 'inline-block', fontSize: font, minWidth: `${width}em`, textAlign: 'center' }}>
                {text}
            </span>
        </Typography>
    );
}

/**
 * The Uhrzeit-Steller.
 *
 * @param props - See {@link TimeSetterProps}.
 * @param props.value - What it shows.
 * @param props.start - Where the first step starts without a readable value.
 * @param props.step - The Minutenschritt.
 * @param props.min - A lower bound.
 * @param props.hours - The stored `stundenformat`.
 * @param props.lang - The language.
 * @param props.sizes - Its sizes.
 * @param props.textWidths - The measured widths of a time.
 * @param props.locked - Locked for a while.
 * @param props.onSet - Set to a final Tageszeit.
 * @param props.hold - Where it keeps a press or hold.
 * @returns The Steller.
 */
export default function TimeSetter({
    value,
    start,
    step,
    min,
    hours,
    lang,
    sizes,
    textWidths,
    locked = false,
    onSet,
    hold: handedHold,
}: TimeSetterProps): ReactElement {
    // What a press or hold has stepped to, shown until it ends: in the caller's hold, else its own.
    const ownHold = useTimeHold();
    const held = handedHold ?? ownHold;
    const heldAt = held.at;
    // Every hold comes from `useTimeHold`, which keeps how it is set.
    const setHeldAt = SETTERS.get(held) ?? NEVER_SET;
    const base = heldAt ?? (value.kind === 'time' ? value.minutes : start);
    const with12Hours = has12Hours({ lang, hours });
    const shown = shownParts(base, lang, with12Hours);

    // What a timer or a handler acts on: the inputs of the last commit.
    const latest = useRef({ base, step, min, locked, onSet, setHeldAt });
    useLayoutEffect(() => {
        latest.current = { base, step, min, locked, onSet, setHeldAt };
    });
    const hold = useRef<Hold | null>(null);
    const grip = useRef<Grip | null>(null);
    // A pointer press steps at once; the click that follows its release must not step again, nor one after a drag.
    const pressed = useRef(false);
    const dragged = useRef(-Infinity);
    // How far a turning wheel stands off its step, as a part of one.
    const [turn, setTurn] = useState<{ readonly field: TimeField; readonly off: number }>();
    const reducedMotion = useReducedMotion();
    const quiet = useNeutralColors();
    const room = Math.max(CONTROL_EDGE, sizes.key);
    const line = sizes.digits * sizes.line;
    // From the digits to a neighbour; a drag covers it in fewer px where it is far.
    const apart = (line + room) / 2;
    const pitch = Math.min(PITCH, apart);

    const stepFrom = (from: number, field: TimeField, direction: StepDirection): number | undefined =>
        stepTime(from, field, direction, latest.current.step, latest.current.min);

    /** Ends a press, hold or drag and reports the value it stepped to, once; a drag back to where it began is none. */
    const endHold = (): void => {
        const current = hold.current;
        if (!current) {
            return;
        }
        clearTimeout(current.timer);
        clearInterval(current.timer);
        hold.current = null;
        latest.current.setHeldAt(undefined);
        setTurn(undefined);
        if (current.at !== current.from) {
            latest.current.onSet(current.at);
        }
    };

    const repeat = (): void => {
        const current = hold.current;
        const next =
            current?.direction && !latest.current.locked
                ? stepFrom(current.at, current.field, current.direction)
                : undefined;
        if (current && next !== undefined) {
            current.at = next;
            latest.current.setHeldAt(next);
        } else {
            endHold();
        }
    };

    const startHold = (field: TimeField, direction: StepDirection): void => {
        endHold();
        pressed.current = true;
        const from = latest.current.base;
        const at = stepFrom(from, field, direction);
        if (at === undefined) {
            return;
        }
        latest.current.setHeldAt(at);
        const current: Hold = { field, direction, from, at, timer: undefined };
        current.timer = setTimeout(() => {
            repeat();
            if (hold.current === current) {
                current.timer = setInterval(repeat, HOLD_RATE);
            }
        }, HOLD_DELAY);
        hold.current = current;
    };

    /** Turns the wheel to where the pointer has drawn it, in steps from where it began. */
    const turnTo = (held: Grip, position: number): void => {
        const { at, steps } = stepsFrom(
            held.from,
            held.field,
            Math.round(position),
            latest.current.step,
            latest.current.min,
        );
        if (hold.current) {
            hold.current.at = at;
        }
        latest.current.setHeldAt(at);
        // At the lower bound it gives a little, and no more.
        setTurn({ field: held.field, off: Math.max(-0.5, Math.min(0.5, position - steps)) });
    };

    /** The pointer comes down on a wheel. */
    const gripDown = (event: PointerEvent<HTMLElement>): void => {
        if (event.button === 0 && !latest.current.locked) {
            grip.current = {
                id: event.pointerId,
                field: fieldOf(event.currentTarget),
                y: event.clientY,
                from: latest.current.base,
                turning: false,
                last: { y: event.clientY, at: event.timeStamp },
                speed: 0,
            };
        }
    };
    /** It moves: past {@link GRIP} px it draws the wheel. */
    const gripMove = (event: PointerEvent<HTMLElement>): void => {
        const held = grip.current;
        if (!held || held.id !== event.pointerId) {
            return;
        }
        const drawn = held.y - event.clientY;
        if (!held.turning) {
            if (Math.abs(drawn) < GRIP || latest.current.locked) {
                return;
            }
            held.turning = true;
            // What the press has begun becomes the drag: it steps from where the finger came down.
            clearTimeout(hold.current?.timer);
            clearInterval(hold.current?.timer);
            hold.current = { field: held.field, from: held.from, at: held.from, timer: undefined };
            event.currentTarget.setPointerCapture?.(event.pointerId);
        }
        if (!hold.current) {
            // A lock has ended it.
            return;
        }
        const passed = event.timeStamp - held.last.at;
        if (passed > 0) {
            held.speed = 0.6 * ((held.last.y - event.clientY) / passed) + 0.4 * held.speed;
            held.last = { y: event.clientY, at: event.timeStamp };
        }
        turnTo(held, drawn / pitch);
    };
    /** It is let go: in motion the wheel runs on a little. */
    const gripUp = (event: PointerEvent<HTMLElement>): void => {
        const held = grip.current;
        grip.current = null;
        if (held?.turning && hold.current) {
            dragged.current = event.timeStamp;
            const speed = event.timeStamp - held.last.at < STILL ? held.speed : 0;
            turnTo(held, (held.y - event.clientY + speed * RUN_ON) / pitch);
        }
        endHold();
    };
    const gripCancel = (): void => {
        grip.current = null;
        pressed.current = false;
        endHold();
    };

    // The Steller going ends a hold (a stage change, a dialog closing): the value it stepped to still goes out.
    useEffect(() => endHold, []);
    // A lock ends a hold at once, not only at its next repeat.
    useEffect(() => {
        if (locked) {
            endHold();
        }
    }, [locked]);

    const onKeyDown = (field: TimeField) => (event: KeyboardEvent<HTMLElement>) => {
        const ends = (): ReturnType<typeof stepEnds> => stepEnds(base, field, step, min);
        const target = {
            ArrowUp: () => stepTime(base, field, 'up', step, min),
            ArrowDown: () => stepTime(base, field, 'down', step, min),
            Home: () => ends().first,
            End: () => ends().last,
        }[event.key];
        if (!target) {
            return;
        }
        event.preventDefault();
        const next = locked ? undefined : target();
        if (next !== undefined) {
            onSet(next);
        }
    };

    /** The pointer target over a neighbour: a tap takes its value, holding goes on to the next ones. */
    const key = (field: TimeField, direction: StepDirection): ReactElement => {
        const disabled = stepTime(base, field, direction, step, min) === undefined;
        const leave = (): void => {
            // A drag leaves it as it likes.
            if (!grip.current?.turning) {
                pressed.current = false;
                endHold();
            }
        };
        return (
            <ButtonBase
                {...{ [`data-datetime-step-${field}`]: direction }}
                aria-label={keyName(field, direction, step, lang)}
                disabled={disabled}
                disableRipple
                tabIndex={-1}
                {...(locked && { 'aria-disabled': true })}
                onClick={event => {
                    if (event.timeStamp - dragged.current < DRAG_CLICK) {
                        pressed.current = false;
                    } else if (pressed.current) {
                        pressed.current = false;
                    } else if (!latest.current.locked) {
                        const next = stepFrom(latest.current.base, field, direction);
                        if (next !== undefined) {
                            latest.current.onSet(next);
                        }
                    }
                }}
                onPointerDown={event => {
                    if (event.button === 0 && !locked) {
                        startHold(field, direction);
                    }
                }}
                onPointerUp={endHold}
                onPointerCancel={leave}
                onPointerLeave={leave}
                sx={{
                    flex: 'none',
                    width: '100%',
                    minWidth: CONTROL_EDGE,
                    height: room,
                    borderRadius: `${room / 2}px`,
                    cursor: locked ? 'default' : 'pointer',
                    '@media (hover: hover)': { '&:hover': { bgcolor: locked ? undefined : quiet.hover } },
                }}
            />
        );
    };

    const { digit, digitLeft, digitRight } = textWidths;
    const blank = heldAt === undefined && value.kind !== 'time';
    const spin = (field: TimeField): ReactElement => {
        const hour = Math.floor(base / 60);
        const minute = base % 60;
        const now = field === 'hour' ? hour : minute;
        return (
            <Box
                role="spinbutton"
                tabIndex={0}
                aria-label={translate(field === 'hour' ? 'datetime_steller_stunde' : 'datetime_steller_minute')}
                aria-valuemin={0}
                aria-valuemax={field === 'hour' ? 23 : 59}
                {...(value.kind === 'time' || heldAt !== undefined
                    ? {
                          'aria-valuenow': now,
                          'aria-valuetext':
                              field === 'hour'
                                  ? formatterOf(lang, {
                                        hour: 'numeric',
                                        hourCycle: with12Hours ? 'h12' : 'h23',
                                        timeZone: 'UTC',
                                    }).format(hour * 60 * MINUTE_MS)
                                  : minutesSpoken(minute, lang),
                      }
                    : { 'aria-valuetext': missingSpoken(value.kind) })}
                {...(locked && { 'aria-disabled': true })}
                onKeyDown={onKeyDown(field)}
                sx={{
                    width: '100%',
                    height: line,
                    borderRadius: 1,
                    outline: 'none',
                    cursor: locked ? 'default' : 'ns-resize',
                    '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
                }}
            />
        );
    };

    /**
     * The digits of a wheel: the value with its neighbours, each where it stands while the wheel turns. A row keeps its
     * element while its value is on the wheel, so a step glides.
     */
    const rows = (field: TimeField): ReactElement[] => {
        const off = turn?.field === field ? turn.off : 0;
        const small = sizes.neighbour / sizes.digits;
        return ROWS.flatMap(place => {
            const { at, steps } = stepsFrom(base, field, place, step, min);
            if (steps !== place) {
                return [];
            }
            const from = place - off;
            const distance = Math.abs(from);
            const beyond = Math.max(0, distance - 1);
            const down = Math.sign(from) * (Math.min(1, distance) * apart + beyond * 0.7 * room);
            const parts = shownParts(at, lang, with12Hours);
            // A neighbour stands over the middle of the value, of one digit or of two.
            const aside = field === 'hour' ? ((parts.hour.length - shown.hour.length) / 2) * digit * sizes.digits : 0;
            const isValue = place === 0;
            return [
                <span
                    key={field === 'hour' ? Math.floor(at / 60) : at}
                    {...{ [isValue ? 'data-datetime-wheel-value' : 'data-datetime-wheel-neighbour']: '' }}
                    style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: field === 'hour' ? 'flex-end' : 'flex-start',
                        fontSize: sizes.digits,
                        color: isValue ? undefined : quiet.label,
                        opacity: Math.max(0, 1 - beyond / 0.7),
                        transformOrigin:
                            field === 'hour'
                                ? `calc(100% - ${((parts.hour.length * digit) / 2 + digitRight).toFixed(4)}em) 50%`
                                : undefined,
                        transform: `translate(${(aside * Math.min(1, distance)).toFixed(2)}px, ${down.toFixed(2)}px) scale(${(1 - (1 - small) * Math.min(1, distance)).toFixed(4)})`,
                        transition:
                            reducedMotion || turn
                                ? 'none'
                                : `transform ${SETTLE}ms cubic-bezier(0.2, 0.8, 0.3, 1), opacity ${SETTLE}ms, color ${SETTLE}ms`,
                    }}
                >
                    <Digits
                        text={blank && isValue ? '00' : field === 'hour' ? parts.hour : parts.minute}
                        font={sizes.digits}
                        line={sizes.line}
                        textWidths={textWidths}
                        blank={blank && isValue}
                    />
                </span>,
            ];
        });
    };

    const column = (field: TimeField): ReactElement => (
        <Box
            data-datetime-wheel={field}
            onPointerDown={gripDown}
            onPointerMove={gripMove}
            onPointerUp={gripUp}
            onPointerCancel={gripCancel}
            sx={{
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                fontSize: sizes.digits,
                width: `${2 * digit + digitLeft + digitRight}em`,
                minWidth: CONTROL_EDGE,
                touchAction: 'none',
                userSelect: 'none',
                WebkitTouchCallout: 'none',
            }}
        >
            <Box
                aria-hidden
                sx={{
                    position: 'absolute',
                    inset: 0,
                    pointerEvents: 'none',
                    // The colour the card lays on every text is the value's alone.
                    '& [data-datetime-wheel-neighbour] .MuiTypography-root': { color: 'inherit' },
                }}
            >
                {rows(field)}
            </Box>
            {key(field, 'down')}
            {spin(field)}
            {key(field, 'up')}
        </Box>
    );

    const period =
        with12Hours && shown.period !== undefined ? (
            <DayPeriod
                text={blank ? '' : shown.period}
                digits={sizes.digits}
                font={sizes.period}
                line={sizes.line}
                width={textWidths.period}
            />
        ) : null;

    return (
        <Box
            data-datetime-time-setter=""
            sx={{ display: 'inline-flex', alignItems: 'center', ...SET_TIME_TEXT }}
        >
            {shown.periodFirst ? period : null}
            {column('hour')}
            <Typography
                variant="inherit"
                component="span"
                sx={{ fontSize: sizes.digits, lineHeight: sizes.line }}
            >
                <Colon rise={textWidths.colonRise} />
            </Typography>
            {column('minute')}
            {shown.periodFirst ? null : period}
        </Box>
    );
}
