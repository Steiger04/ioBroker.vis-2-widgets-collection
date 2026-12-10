/**
 * The Uhrzeit-Steller (ADR-0136 no. 4, ADR-0138 no. 6): a Tageszeit set by steps, for the Wecker and the Zeitraum.
 *
 * @module lib/datetime/TimeSetter
 * @remarks
 * Two spinbuttons, hour and minute, each between its + above and its − below; the ± are pointer targets of at least
 * {@link CONTROL_EDGE} px without a tab stop of their own (the shared ± key, `lib/widgetFamily/StepButton`). The steps
 * are `lib/datetime/timeSteps`'s: the minute by the Minutenschritt with carry, a value off the grid to the next grid
 * value, the hour round all 24 hours, nothing below a lower bound. Under 12 hours AM or PM stands beside the digits
 * and the hour still runs through all 24; there is no AM/PM key. Every digit keeps its Ziffernplatz, the hour two.
 *
 * Holding a ± repeats at a fixed rate without acceleration — the first repeat after {@link HOLD_DELAY} ms, then every
 * {@link HOLD_RATE} ms. A press or hold is the Steller's own: it shows what it has stepped to and reports, once, at its
 * end (release, cancel, leave, a lock, a refused step, the Steller going), the final value — the caller sees no
 * gesture, only „set to X“ (`onSet`), as from a key step or a click without a press. What a press or hold has stepped
 * to lives in a {@link TimeHold} of this module ({@link useTimeHold}): a type that shows the Tageszeit elsewhere as
 * well (the Wecker's Nächste-Zeile, the Zeitraum's head and hint line) creates it above the Steller and reads
 * {@link TimeHold.at} from it, so those parts follow the press at once while nothing is written. That is the
 * Steller's only timer, and it runs only while held. It writes nothing: when to write is the caller's (after the
 * Schreibkette's rest, ADR-0134 no. 3). While nothing is set or the value is unreadable, the first step starts from
 * the caller's start value.
 */
import { Box, Typography } from '@mui/material';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactElement } from 'react';

import { translate } from '../translate';
import type { TextWidths } from '../widgetFamily/stageChoice';
import { StepButton } from '../widgetFamily/StepButton';
import { CONTROL_EDGE } from './controlEdge';
import Digits from './Digits';
import { formatterOf } from './formatters';
import { framedUnitText } from './framedUnits';
import { TIME_TEXT, type TimeText } from './timeAndDate';
import { has12Hours } from './timeOfDay';
import { stepEnds, stepTime, type StepDirection, type TimeField } from './timeSteps';

/** The first repeat of a held ± after this many ms (a Startwert). */
export const HOLD_DELAY = 500;

/** Then a repeat every this many ms (a Startwert). */
export const HOLD_RATE = 150;

/** What a press or hold of a ± has stepped to, until it ends: the Steller's, readable where it is created. */
export interface TimeHold {
    /** The Tageszeit stepped to in minutes after midnight; none while no ± is pressed. */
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
    /** The ± keys' edge in px; never below {@link CONTROL_EDGE}. */
    readonly key: number;
    /** The ± symbol in px. */
    readonly icon: number;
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
    /** The measured widths of a time (`lib/datetime/timeAndDate`). */
    readonly textWidths: TextWidths<TimeText>;
    /** A lock for a while (loading, a sequence running): `aria-disabled`, the focus stays, no step. */
    readonly locked?: boolean;
    /**
     * Set to a final Tageszeit: by a key step, a click without a press (a screen reader), or once at the end of a
     * pointer press or hold of a ±, with the value it stepped to.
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

/** The accessible name of a ±. */
function keyName(field: TimeField, direction: StepDirection, step: number, lang: string): string {
    if (field === 'hour') {
        return translate(direction === 'up' ? 'datetime_steller_stunde_spaeter' : 'datetime_steller_stunde_frueher');
    }
    return translate(
        direction === 'up' ? 'datetime_vorlesen_spaeter' : 'datetime_vorlesen_frueher',
        framedUnitText('minute', step, lang),
    );
}

/** A press or hold in progress: its timer and the Tageszeit it last stepped to. */
interface Hold {
    readonly field: TimeField;
    readonly direction: StepDirection;
    timer: ReturnType<typeof setTimeout> | undefined;
    at: number;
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
    // A pointer press steps at once; the click that follows its release must not step again.
    const pressed = useRef(false);

    const stepFrom = (from: number, field: TimeField, direction: StepDirection): number | undefined =>
        stepTime(from, field, direction, latest.current.step, latest.current.min);

    /** Ends a press or hold and reports the value it stepped to, once. */
    const endHold = (): void => {
        const current = hold.current;
        if (!current) {
            return;
        }
        clearTimeout(current.timer);
        clearInterval(current.timer);
        hold.current = null;
        latest.current.setHeldAt(undefined);
        latest.current.onSet(current.at);
    };

    const repeat = (): void => {
        const current = hold.current;
        const next =
            current && !latest.current.locked ? stepFrom(current.at, current.field, current.direction) : undefined;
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
        const at = stepFrom(latest.current.base, field, direction);
        if (at === undefined) {
            return;
        }
        latest.current.setHeldAt(at);
        const current: Hold = { field, direction, at, timer: undefined };
        current.timer = setTimeout(() => {
            repeat();
            if (hold.current === current) {
                current.timer = setInterval(repeat, HOLD_RATE);
            }
        }, HOLD_DELAY);
        hold.current = current;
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

    const key = (field: TimeField, direction: StepDirection): ReactElement => (
        <Box
            sx={{
                display: 'flex',
                justifyContent: 'center',
                touchAction: 'none',
                userSelect: 'none',
                WebkitTouchCallout: 'none',
            }}
        >
            <StepButton
                direction={direction}
                label={keyName(field, direction, step, lang)}
                marker={`data-datetime-step-${field}`}
                disabled={stepTime(base, field, direction, step, min) === undefined}
                size={Math.max(CONTROL_EDGE, sizes.key)}
                iconSize={sizes.icon}
                tabStop={false}
                locked={locked}
                onClick={() => {
                    if (pressed.current) {
                        pressed.current = false;
                    } else if (!latest.current.locked) {
                        const next = stepFrom(latest.current.base, field, direction);
                        if (next !== undefined) {
                            latest.current.onSet(next);
                        }
                    }
                }}
                pointer={{
                    onPointerDown: event => {
                        if (event.button === 0) {
                            startHold(field, direction);
                        }
                    },
                    onPointerUp: endHold,
                    onPointerCancel: () => {
                        pressed.current = false;
                        endHold();
                    },
                    onPointerLeave: () => {
                        pressed.current = false;
                        endHold();
                    },
                }}
            />
        </Box>
    );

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
                    display: 'flex',
                    justifyContent: field === 'hour' ? 'flex-end' : 'flex-start',
                    borderRadius: 1,
                    outline: 'none',
                    '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
                }}
            >
                <span
                    style={{
                        display: 'inline-flex',
                        justifyContent: 'flex-end',
                        fontSize: sizes.digits,
                        minWidth: `${2 * digit + digitLeft + digitRight}em`,
                    }}
                >
                    <Digits
                        text={blank ? '00' : field === 'hour' ? shown.hour : shown.minute}
                        font={sizes.digits}
                        line={sizes.line}
                        textWidths={textWidths}
                        blank={blank}
                    />
                </span>
            </Box>
        );
    };

    const column = (field: TimeField): ReactElement => (
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
            {key(field, 'up')}
            {spin(field)}
            {key(field, 'down')}
        </Box>
    );

    const period =
        with12Hours && shown.period !== undefined ? (
            <Typography
                variant="inherit"
                component="span"
                data-datetime-period=""
                sx={{
                    ...TIME_TEXT,
                    fontSize: sizes.period,
                    minWidth: `${textWidths.period}em`,
                    textAlign: 'center',
                    px: 0.5,
                }}
            >
                {blank ? '' : shown.period}
            </Typography>
        ) : null;

    return (
        <Box
            data-datetime-time-setter=""
            sx={{ display: 'inline-flex', alignItems: 'center', ...TIME_TEXT }}
        >
            {shown.periodFirst ? period : null}
            {column('hour')}
            <Typography
                variant="inherit"
                component="span"
                sx={{ fontSize: sizes.digits, lineHeight: sizes.line, ...TIME_TEXT }}
            >
                :
            </Typography>
            {column('minute')}
            {shown.periodFirst ? null : period}
        </Box>
    );
}
