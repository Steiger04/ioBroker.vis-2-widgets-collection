/**
 * The status rule of a Heizzone: the chip of its Kartenkopf, its hint line and the status of its
 * tile (stage-1 spec „Status-Chip“, „Hinweiszeile“; ADR-0120, ADR-0123, ADR-0124).
 *
 * @module lib/heating/zoneStatus
 * @remarks
 * One rule for every heating type that shows a Heizzone — the Raumthermostat and each list entry
 * of a house type, told apart only by the entry number the Heizzonen-Lesung is bound to.
 *
 * Everything reads reported values through the Heizzonen-Lesung (`lib/heating/zoneReading`) and its
 * stored Wertezuordnung (guard rail „Gemeldet statt behauptet“): a Bedeutung that is unbound, has no
 * value, has not reported yet or reports a value without a mapping says nothing.
 *
 * Chip, by precedence: Störung „Nicht erreichbar“ (`störung`) · window open (`kühl`) · Aus
 * (`neutral`) · Boost with its remaining time where known (`heizt`) · Urlaub (`neutral`) · with a
 * reported valve „Heizt“ above 0 (`heizt`), else „Hält“ · the operating mode (`neutral`). A bound
 * valve that has not reported counts as none; there is no „Heizt“ from set-point above actual. A
 * Hinweis (battery low) leaves the chip alone, and so does a valve's Ventilzustand: its opening
 * stays reported, „Heizt“ follows from it alone. A Boost chip that counts down names the text a plan
 * counts instead (`planText`, its longest form), so an arrangement does not change with the seconds.
 *
 * Hint line, by precedence: the first Meldung of the Meldungs-Regel (`lib/heating/deviceMessages`
 * — Störung „Keine Funkverbindung seit …“ with the reachability's `lc`, then Störung „Ventil
 * gestört“ / „Ventil-Adaption läuft“ from a valve's Ventilzustand (ADR-0119 Nachtrag 2026-11-29, only
 * where it is bound), then Hinweis battery low;
 * level, texts and their precedence stand once in its cause table) · window open with the reported
 * set-point · Aus · Boost · Urlaub until its end · the operating mode's text. Only Störung and Hinweis tone it (ADR-0124 Nr. 2); the tile's
 * Meldung is the hint line's. Chip and hint line keep their own precedence lists, as the spec states
 * them: they share most steps but not all (no battery in the chip, no valve level in the hint line).
 *
 * Short line (Kurzzeile) of a list entry (ADR-0123 Nachtrag 2026-11-28): the hint line in short
 * form, by the same precedence and with the same Meldung — the battery's text shortened — whose quiet
 * case is „Betriebsart · Ventil x %“ instead of the operating mode's text: the operating mode's
 * display text (or „–“ while bound and not reported), the valve mean (or „–“ while none has reported
 * a number), each left out while unbound. A house type has no widget-level hint line; its entries
 * show this one.
 *
 * - **Aus** is active when the operating mode reads `aus`, or — where Aus writes the set-point's
 *   real minimum (`zoneOff`) — when the reported set-point equals that minimum.
 * - **Boost läuft** (ADR-0120 and its Nachtrag): Boost reported and mapped → its value; else the
 *   remaining time > 0; else the operating mode reads `boost`. The remaining time counts on locally
 *   from its last report (`ts`), in the mapping's unit, or towards the end time of its time format.
 * - **Abblendung** ({@link DIMMED_OPACITY}): `unreachable` decides it; the types draw it.
 * - **Urlaub aktiv**: Urlaub reported and mapped → its value; else the operating mode reads
 *   `urlaub`. Its end shows only while it lies ahead — a default such as `2000_01_01 00:00` means
 *   „no period“. **Geplant** (ADR-0120 Nachtrag 2026-11-29): active with a reported Beginn still
 *   ahead — chip, hint line and short line say nothing of the Urlaub until its Beginn (nor the
 *   operating mode's text `urlaub`); `plannedHoliday` carries it for the Urlaub surface.
 */
import { messageCause, messagesOf, type MessageLevel } from './deviceMessages';
import { formatDuration, formatReading, formatSince, formatUntil, NO_VALUE } from './readingFormat';
import { durationMs } from './duration';
import { parseTimePoint } from './timePoint';
import { translate } from '../translate';
import { zoneOff } from './zoneOff';
import type { TileStatus } from './SizeStages';
import type { NeutralKey } from './meaningCatalog';
import type { HeatingTone } from './tones';
import type { ZoneReading } from './zoneReading';

/**
 * The Abblendung (CONTEXT; ADR-0124 Nachtrag 2026-11-29): the opacity at which every heating type
 * draws what an unreachable Heizzone shows — its values, its last reported set-point — while it stays
 * operable. One strength for the family; not the fading of circuits outside a Fußbodenheizung's
 * selected zone, which marks the selection.
 */
export const DIMMED_OPACITY = 0.4;

/** The style of the Abblendung: its opacity while `unreachable`, faded in and out unless motion is reduced. */
export function dimmedSx(unreachable: boolean, reducedMotion: boolean): { opacity: number; transition: string } {
    return { opacity: unreachable ? DIMMED_OPACITY : 1, transition: reducedMotion ? 'none' : 'opacity 0.3s' };
}

/**
 * The remaining time a Boost chip is planned with at least (ms): ten hours, the countdown's longest
 * form below a day — hours, minutes and seconds — so a plan does not shrink while it counts down.
 */
const PLANNED_REMAINING = 10 * 3_600_000;

/** The hint line's text of an operating mode without an Übersteuerung (literal keys). */
const MODE_HINTS = { manuell: 'heating_hinweis_manuell', auto: 'heating_hinweis_auto' } as const;

/** A Meldung: what tones the hint line and the tile's sign (ADR-0124 Nr. 2) — the Meldungs-Regel's level. */
export type ZoneMessage = MessageLevel;

/** The chip of the Kartenkopf. */
export interface ZoneChip {
    readonly text: string;
    readonly tone: HeatingTone;
    /**
     * The text a type's plan counts where the chip's own text changes while it shows (the Boost's
     * countdown): its longest form, so the arrangement holds while it counts down. Its text where
     * left out.
     */
    readonly planText?: string;
}

/** The hint line. */
export interface ZoneHint {
    readonly text: string;
    /** The Meldung it reports; none for a quiet line. */
    readonly message?: ZoneMessage;
}

/** The status of one Heizzone. */
export interface ZoneStatus {
    /** The chip; none when nothing is known to show. */
    readonly chip?: ZoneChip;
    /** The hint line; none when there is nothing to say. */
    readonly hint?: ZoneHint;
    /** The short line of a list entry; none when there is nothing to say. */
    readonly line?: ZoneHint;
    /** The device is not reachable: drawn dimmed, still operable. */
    readonly unreachable: boolean;
    /** The device is off — the rule of the chip „Aus“, also lighting the pill Aus. */
    readonly off: boolean;
    /** The neutral value of the reported operating mode; none while unknown or unmapped. */
    readonly mode?: NeutralKey;
    /** Boost runs (ADR-0120 „Boost läuft“) — the chip's rule, also lighting the pill Boost. */
    readonly boosting: boolean;
    /** The running Boost's remaining time (ms), counted on from its last report; none while unknown. */
    readonly boostRemaining?: number;
    /** The running Urlaub with its end where it lies ahead; none while no Urlaub runs (also while geplant). */
    readonly holiday?: { readonly end: number | undefined };
    /**
     * The geplant Urlaub (ADR-0120 Nachtrag 2026-11-29): active by its reading, its reported Beginn
     * still ahead; with its end where it lies ahead. None otherwise.
     */
    readonly plannedHoliday?: { readonly begin: number; readonly end: number | undefined };
    /** What the tile's sign and accessible name show. */
    readonly tile: TileStatus;
    /** A remaining time counts on screen: render again every second. */
    readonly counting: boolean;
}

/** When the status is read. */
export interface ZoneStatusContext {
    /** The current time (ms). */
    readonly now: number;
    /** The host language. */
    readonly lang: string;
}

/** A running Boost: its remaining time where known (ms). */
interface Boost {
    readonly remaining: number | undefined;
}

/** What the remaining-time Bedeutung says: whether time is left, and how much where known. */
function remainingOf(zone: ZoneReading, now: number): { left: boolean; remaining: number | undefined } {
    const reading = zone.meaning('boostRestzeit');
    if (reading.kind !== 'reported') {
        return { left: false, remaining: undefined };
    }
    const { mapping } = reading;
    if (mapping?.zeitformat) {
        const end = parseTimePoint(reading.value, mapping.zeitformat);
        return end === undefined ? { left: false, remaining: undefined } : { left: end > now, remaining: end - now };
    }
    if (reading.number === undefined) {
        return { left: false, remaining: undefined };
    }
    const left = reading.number > 0;
    if (!mapping?.einheit) {
        // A duration without a unit: running, but its time is not known.
        return { left, remaining: undefined };
    }
    const total = durationMs(reading.number, mapping.einheit);
    // The time of the last report: `ts`, else `lc`.
    const since = reading.ts ?? reading.lc;
    return { left, remaining: left ? total - Math.max(0, now - (since ?? now)) : undefined };
}

/** The running Boost, or none. */
function boostOf(zone: ZoneReading, now: number, mode: NeutralKey | undefined): Boost | undefined {
    const rest = remainingOf(zone, now);
    const boost = zone.meaning('boost').neutral;
    let running: boolean;
    if (boost === 'an' || boost === 'aus') {
        running = boost === 'an';
    } else {
        running = rest.left || mode === 'boost';
    }
    return running ? { remaining: rest.left ? rest.remaining : undefined } : undefined;
}

/** A reported point in time of the Urlaub, read in its stored time format; none without one. */
function timePointOf(zone: ZoneReading, field: 'urlaubBeginn' | 'urlaubEnde'): number | undefined {
    const reading = zone.meaning(field);
    const format = reading.mapping?.zeitformat;
    return reading.kind === 'reported' && format ? parseTimePoint(reading.value, format) : undefined;
}

/** An active Urlaub: its end where it lies ahead, and its Beginn where that still lies ahead (geplant). */
interface Holiday {
    readonly end: number | undefined;
    readonly plannedBegin: number | undefined;
}

/** The active Urlaub — running or geplant — with its end where it lies ahead, or none. */
function holidayOf(zone: ZoneReading, now: number, mode: NeutralKey | undefined): Holiday | undefined {
    const holiday = zone.meaning('urlaub').neutral;
    const active = holiday === 'an' || holiday === 'aus' ? holiday === 'an' : mode === 'urlaub';
    if (!active) {
        return undefined;
    }
    const end = timePointOf(zone, 'urlaubEnde');
    const begin = timePointOf(zone, 'urlaubBeginn');
    return {
        end: end !== undefined && end > now ? end : undefined,
        plannedBegin: begin !== undefined && begin > now ? begin : undefined,
    };
}

/** The chip's tone as the tile's dot shows it: a Meldung's tone has its own sign. */
const dotTone = (tone: HeatingTone | undefined): TileStatus['tone'] =>
    tone === 'heizt' || tone === 'kühl' ? tone : 'neutral';

/**
 * Reads the status of a Heizzone.
 *
 * @param zone - The Heizzonen-Lesung of the zone.
 * @param context - The current time and the host language.
 * @returns Chip, hint line, whether the device is unreachable, the tile's status and whether a
 *   remaining time counts.
 */
export function zoneStatus(zone: ZoneReading, context: ZoneStatusContext): ZoneStatus {
    const { now, lang } = context;
    const reachability = zone.meaning('erreichbarkeit');
    const unreachable = reachability.neutral === 'unerreichbar';
    // The Meldung that leads the hint line, by the cause table's precedence.
    const [meldung] = messagesOf(zone);
    const windowOpen = zone.meaning('fenster').neutral === 'offen';
    const setpointReading = zone.meaning('soll');
    const setpoint = setpointReading.number;

    const modeReading = zone.meaning('betriebsart');
    const mode = modeReading.neutral;
    const off = zoneOff(zone);
    const isOff = mode === 'aus' || (off?.kind === 'minimum' && setpoint !== undefined && setpoint === off.value);
    const boost = boostOf(zone, now, mode);
    const activeHoliday = holidayOf(zone, now, mode);
    // A geplant Urlaub is no Urlaub yet: chip, hint line and short line name it from its Beginn on.
    const planned = activeHoliday?.plannedBegin;
    const holiday = activeHoliday && planned === undefined ? { end: activeHoliday.end } : undefined;
    const valve = zone.valveMean;

    // The operating mode's display text, once it has reported — not its Urlaub while that is geplant.
    const plannedMode = planned !== undefined && mode === 'urlaub';
    const modeText = modeReading.kind === 'reported' && !plannedMode ? modeReading.text : undefined;
    const remaining = boost?.remaining === undefined ? undefined : formatDuration(boost.remaining);

    let chip: ZoneChip | undefined;
    if (unreachable) {
        const cause = messageCause('unerreichbar');
        chip = { text: translate(cause.shortText), tone: cause.level };
    } else if (windowOpen) {
        chip = { text: translate('heating_status_fenster'), tone: 'kühl' };
    } else if (isOff) {
        chip = { text: translate('heating_status_aus'), tone: 'neutral' };
    } else if (boost) {
        chip = {
            text: remaining ? translate('heating_status_boost_rest', remaining) : translate('heating_status_boost'),
            tone: 'heizt',
            planText:
                boost.remaining === undefined
                    ? undefined
                    : translate(
                          'heating_status_boost_rest',
                          formatDuration(Math.max(boost.remaining, PLANNED_REMAINING)),
                      ),
        };
    } else if (holiday) {
        chip = { text: translate('heating_status_urlaub'), tone: 'neutral' };
    } else if (typeof valve === 'number') {
        chip =
            valve > 0
                ? { text: translate('heating_status_heizt'), tone: 'heizt' }
                : { text: translate('heating_status_haelt'), tone: 'neutral' };
    } else if (modeText) {
        chip = { text: modeText, tone: 'neutral' };
    }

    let hint: ZoneHint | undefined;
    if (meldung) {
        const { sinceText } = messageCause(meldung.cause);
        hint = {
            text:
                meldung.since === undefined || !sinceText
                    ? meldung.text
                    : translate(sinceText, formatSince(meldung.since, now, lang)),
            message: meldung.level,
        };
    } else if (windowOpen) {
        hint = {
            text:
                setpoint === undefined
                    ? translate('heating_hinweis_fenster')
                    : translate(
                          'heating_hinweis_fenster_soll',
                          formatReading(setpoint, 'temperature', lang, setpointReading.unit),
                      ),
        };
    } else if (isOff) {
        hint = { text: translate('heating_hinweis_aus') };
    } else if (boost) {
        hint = {
            text: remaining ? translate('heating_hinweis_boost_rest', remaining) : translate('heating_hinweis_boost'),
        };
    } else if (holiday) {
        hint = {
            text:
                holiday.end === undefined
                    ? translate('heating_hinweis_urlaub')
                    : translate('heating_hinweis_urlaub_bis', formatUntil(holiday.end, lang)),
        };
    } else if (mode === 'manuell' || mode === 'auto') {
        hint = { text: translate(MODE_HINTS[mode]) };
    }

    // The short line: the hint line's steps, a Hinweis by its short text, the quiet case the
    // operating mode and the valve.
    let line: ZoneHint | undefined;
    if (meldung?.level === 'hinweis') {
        line = { text: meldung.shortText, message: meldung.level };
    } else if (meldung || windowOpen || isOff || boost || holiday) {
        line = hint;
    } else {
        const modePart = modeReading.kind === 'unbound' || plannedMode ? undefined : (modeText ?? NO_VALUE);
        const valvePart =
            valve === undefined
                ? undefined
                : translate('heating_kurz_ventil', valve === null ? NO_VALUE : formatReading(valve, 'percent', lang));
        const parts = [modePart, valvePart].filter((part): part is string => part !== undefined);
        line = parts.length ? { text: parts.join(' · ') } : undefined;
    }

    // The Meldung is the hint line's: only Störung and Hinweis carry one, and they lead its precedence.
    const message = hint?.message;
    const label = [chip?.text, message === 'hinweis' ? hint?.text : undefined].filter(Boolean).join(', ');

    return {
        chip,
        hint,
        ...(line ? { line } : {}),
        unreachable,
        off: isOff,
        ...(mode ? { mode } : {}),
        boosting: boost !== undefined,
        ...(boost?.remaining === undefined ? {} : { boostRemaining: boost.remaining }),
        ...(holiday ? { holiday } : {}),
        ...(planned === undefined ? {} : { plannedHoliday: { begin: planned, end: activeHoliday?.end } }),
        tile: { tone: dotTone(chip?.tone), ...(message ? { message } : {}), ...(label ? { label } : {}) },
        counting: remaining !== undefined,
    };
}
