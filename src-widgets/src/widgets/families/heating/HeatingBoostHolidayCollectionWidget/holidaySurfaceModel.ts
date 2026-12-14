/**
 * What the Urlaub surface of Boost und Urlaub shows and writes (stage-3 spec „Boost und Urlaub (Typ)“,
 * ADR-0120 Nachtrag 2026-11-29).
 *
 * @module widgets/families/heating/HeatingBoostHolidayCollectionWidget/holidaySurfaceModel
 * @remarks
 * A pure module over the Heizzonen-Lesung and the zone's status (`widgets/families/heating/shared/zoneStatus`). The card
 * keeps a draft of Beginn, Ende and temperature; the draft writes nothing (guard rail „Nichts wird
 * still geschrieben“).
 *
 * - **Active** is the status rule's Urlaub, running or geplant (its reported Beginn still ahead): the
 *   switch is on. Its reported Beginn, Ende and temperature prefill the draft while it is active.
 * - **Switching on** writes the ordered sequence (`widgets/families/heating/shared/useOrderedWrite`): Beginn (only with a
 *   writable Beginn, else the Urlaub starts at once and VON is left out), Ende, the Urlaubstemperatur
 *   where it is writable, the trigger, and — without a writable Urlaubstemperatur — the set-point last:
 *   on HmIP the party temperature is read-only and the device takes the set-point as party temperature
 *   while the operating mode reads Urlaub. Points in time go through the time-point writer in the
 *   stored time format (`widgets/families/heating/shared/timePoint`). Changing a geplant Urlaub writes the same sequence
 *   again; changing a running one leaves its past Beginn out (Ende, temperature, trigger — ADR-0120
 *   Nachtrag 2026-11-30: how a device takes a Beginn rewritten in the past is unchecked). The sequence holds only steps that exist (the write module's step question,
 *   ADR-0120 Nachtrag 2026-11-30 K5): a set-point that is not writable is left out.
 * - **The trigger and the way off** come from `widgets/families/heating/HeatingBoostHolidayCollectionWidget/holidayWrites`: `urlaub` = an / aus where
 *   it is writable, else the operating mode — Urlaub through the target that maps it, off as a return
 *   to Auto (else Manuell) like the Raumthermostat; switching off discards a geplant Urlaub the same way.
 * - **Without a writable Ende in a time format or without a trigger** the surface only shows.
 * - **Plausibility:** an Ende at least one hour after the Beginn; a Beginn not more than five minutes
 *   in the past (devices drop times behind them). The switch stays locked with the reason otherwise.
 */
import { holidayOff, holidayPlannable, holidayTimeFormat, holidayTrigger } from './holidayWrites';
import { deviceTimePoint } from '@/widgets/families/heating/shared/timePoint';
import { setpointScale, snap, type SetpointScale } from '@/widgets/families/heating/shared/setpointScale';
import { stepExists, type WriteStep } from '@/widgets/families/heating/shared/useOrderedWrite';
import type { ZoneReading } from '@/widgets/families/heating/shared/zoneReading';
import type { ZoneStatus } from '@/widgets/families/heating/shared/zoneStatus';

/** One hour in ms: the shortest Urlaub. */
export const HOLIDAY_MIN_LENGTH = 3_600_000;

/** How far a Beginn may lie behind the current time (ms): the time it takes to fill the draft. */
export const HOLIDAY_BEGIN_SLACK = 5 * 60_000;

/** The pills that set the Ende: their key and the days they add to the Beginn, in display order. */
export const HOLIDAY_PILLS = [
    { key: 'wochenende', days: 2 },
    { key: 'woche', days: 7 },
    { key: 'zweiWochen', days: 14 },
] as const;

/** One pill's key. */
export type HolidayPillKey = (typeof HOLIDAY_PILLS)[number]['key'];

/** What the Urlaub surface shows and may write. */
export interface HolidaySurfaceModel {
    /** Urlaub is active — running or geplant: the switch is on. */
    readonly active: boolean;
    /** The geplant Urlaub: its reported Beginn ahead, its Ende where it lies ahead. */
    readonly planned?: { readonly begin: number; readonly end: number | undefined };
    /** The running Urlaub: its Ende where it lies ahead. */
    readonly running?: { readonly end: number | undefined };
    /** Switching on and changing may be written: a writable Ende in a time format and a trigger. */
    readonly canPlan: boolean;
    /** VON exists: a writable Beginn in a time format. */
    readonly hasBegin: boolean;
    /** The step switching off writes; none where it may not be written or no Urlaub is active. */
    readonly off?: WriteStep;
    /** What an active Urlaub prefills the draft with: its reported Beginn, Ende and temperature. */
    readonly reported: { readonly begin?: number; readonly end?: number; readonly temperature?: number };
    /** The temperature stepper's scale: the set-point's limits, 0.5 K or its step. */
    readonly scale: SetpointScale;
}

/** The draft of the card: Beginn (only with VON), Ende and temperature. */
export interface HolidayDraft {
    readonly begin?: number;
    readonly end?: number;
    readonly temperature: number;
}

/** Why the switch stays locked. */
export type HolidayProblem =
    /** No Ende chosen yet. */
    | 'end'
    /** The Ende lies less than an hour after the Beginn. */
    | 'tooShort'
    /** The Beginn lies more than five minutes in the past. */
    | 'beginPast';

/** A reported number of a Bedeutung; none while it has not reported one. */
const reportedNumber = (zone: ZoneReading, field: 'urlaubTemperatur' | 'soll'): number | undefined => {
    const reading = zone.meaning(field);
    return reading.kind === 'reported' ? reading.number : undefined;
};

/**
 * The Urlaub surface of a Heizzone.
 *
 * @param zone - The Heizzonen-Lesung of the zone.
 * @param status - The zone's status: its running and its geplant Urlaub.
 * @returns What the surface shows and may write.
 */
export function holidaySurface(
    zone: ZoneReading,
    status: Pick<ZoneStatus, 'holiday' | 'plannedHoliday'>,
): HolidaySurfaceModel {
    const { holiday: running, plannedHoliday: planned } = status;
    const active = running !== undefined || planned !== undefined;
    const off = active ? holidayOff(zone) : undefined;
    // A running Urlaub without its own temperature heats to the set-point (HmIP's party temperature).
    const temperature =
        reportedNumber(zone, 'urlaubTemperatur') ?? (running ? reportedNumber(zone, 'soll') : undefined);
    // A running Urlaub keeps its reported Beginn behind it; a geplant one has it ahead.
    const begin = planned?.begin ?? (running ? zone.meaning('urlaubBeginn').time : undefined);
    const end = planned?.end ?? running?.end;

    return {
        active,
        ...(planned ? { planned } : {}),
        ...(running ? { running } : {}),
        canPlan: holidayPlannable(zone),
        hasBegin: holidayTimeFormat(zone, 'urlaubBeginn') !== undefined,
        ...(off ? { off } : {}),
        reported: active
            ? {
                  ...(begin === undefined ? {} : { begin }),
                  ...(end === undefined ? {} : { end }),
                  ...(temperature === undefined ? {} : { temperature }),
              }
            : {},
        scale: setpointScale(zone.meaning('soll').object),
    };
}

/**
 * The temperature a draft starts with: the active Urlaub's, else the widget's `absenk`, on the
 * stepper's grid and within the set-point's limits.
 *
 * @param model - The Urlaub surface.
 * @param absenk - The widget value `absenk`.
 * @returns The temperature.
 */
export function holidayTemperature(model: HolidaySurfaceModel, absenk: number): number {
    return snap(model.reported.temperature ?? absenk, model.scale);
}

/**
 * Why the switch stays locked for a draft.
 *
 * @param model - The Urlaub surface.
 * @param draft - The draft (its Beginn only with VON).
 * @param now - The current time (ms).
 * @returns The reason; none for a draft that may be written.
 */
export function holidayProblem(
    model: HolidaySurfaceModel,
    draft: Pick<HolidayDraft, 'begin' | 'end'>,
    now: number,
): HolidayProblem | undefined {
    if (draft.end === undefined) {
        return 'end';
    }
    const begin = model.hasBegin && draft.begin !== undefined ? draft.begin : now;
    // A running Urlaub began in the past by its nature.
    if (!model.running && begin < now - HOLIDAY_BEGIN_SLACK) {
        return 'beginPast';
    }
    return draft.end < begin + HOLIDAY_MIN_LENGTH ? 'tooShort' : undefined;
}

/**
 * The Ende a pill sets: its days after the Beginn (without VON after now).
 *
 * @param days - The pill's days.
 * @param begin - The draft's Beginn; none without VON.
 * @param now - The current time (ms).
 * @returns The Ende (ms).
 */
export function holidayPillEnd(days: number, begin: number | undefined, now: number): number {
    const start = new Date(begin ?? now);
    start.setDate(start.getDate() + days);
    return start.getTime();
}

/**
 * The ordered sequence that switches the Urlaub on or writes a change: Beginn (not on a running
 * Urlaub), Ende, Urlaubstemperatur, trigger, and the set-point last without a writable Urlaubstemperatur.
 *
 * @param model - The Urlaub surface (with {@link HolidaySurfaceModel.canPlan}).
 * @param zone - The Heizzonen-Lesung of the zone.
 * @param draft - The draft with its Ende.
 * @returns The steps, the trigger after the parameters; empty where nothing may be planned.
 */
export function holidaySteps(model: HolidaySurfaceModel, zone: ZoneReading, draft: HolidayDraft): WriteStep[] {
    const trigger = holidayTrigger(zone);
    const endFormat = holidayTimeFormat(zone, 'urlaubEnde');
    if (!model.canPlan || !trigger || !endFormat || draft.end === undefined) {
        return [];
    }
    const steps: WriteStep[] = [];
    const beginFormat = holidayTimeFormat(zone, 'urlaubBeginn');
    // A running Urlaub keeps the Beginn behind it: a change never writes it again.
    if (!model.running && beginFormat && draft.begin !== undefined) {
        const begin = deviceTimePoint(draft.begin, beginFormat);
        if (begin !== undefined) {
            steps.push({ field: 'urlaubBeginn', value: begin });
        }
    }
    const end = deviceTimePoint(draft.end, endFormat);
    if (end !== undefined) {
        steps.push({ field: 'urlaubEnde', value: end });
    }
    const ownTemperature: WriteStep = { field: 'urlaubTemperatur', value: draft.temperature };
    const own = stepExists(zone, ownTemperature);
    if (own) {
        steps.push(ownTemperature);
    }
    steps.push(trigger);
    if (!own) {
        steps.push({ field: 'soll', value: draft.temperature });
    }
    // Only steps that exist (the write module's step question): the ordered write skips none.
    return steps.filter(step => stepExists(zone, step));
}
