/**
 * The Urlaub surface's draft and writes: what the content hands `HolidaySurface` (stage-3 spec „Boost
 * und Urlaub (Typ)“, ADR-0120 Nachtrag 2026-11-29).
 *
 * @module widgets/families/heating/HeatingBoostHolidayCollectionWidget/useHolidaySurface
 * @remarks
 * The draft — Beginn (with VON), Ende, temperature — is the card's own state, never stored. What a
 * field does not override comes from the surface model (`holidaySurfaceModel`): an active Urlaub's
 * reported values, else Beginn „jetzt“, no Ende, the widget's `absenk`. When the Urlaub turns active
 * or inactive by its reading, the draft starts over from what is reported.
 *
 * - **Inactive:** editing writes nothing; the switch writes the ordered sequence.
 * - **Active (running or geplant):** a change of Ende, temperature or a geplant Beginn writes the
 *   sequence again at once — a running Urlaub's without its Beginn, which stays as it is; the switch
 *   writes the way off.
 * - While a sequence is written (`writing`, shared with the Boost surface) every control is locked.
 */
import { useState } from 'react';

import { formatReading } from '@/widgets/families/heating/shared/readingFormat';
import { formatUntil } from '@/widgets/families/shared/momentText';
import { stepDown, stepUp } from '@/widgets/families/heating/shared/setpointScale';
import { translate } from '@/core/util/translate';
import {
    HOLIDAY_BEGIN_SLACK,
    HOLIDAY_MIN_LENGTH,
    HOLIDAY_PILLS,
    holidayPillEnd,
    holidayProblem,
    holidaySteps,
    holidaySurface,
    holidayTemperature,
    type HolidayDraft,
    type HolidayProblem,
} from './holidaySurfaceModel';
import type { OrderedWrite } from '@/widgets/families/heating/shared/useOrderedWrite';
import type { ZoneReading } from '@/widgets/families/heating/shared/zoneReading';
import type { ZoneStatus } from '@/widgets/families/heating/shared/zoneStatus';
import type { HolidaySurfaceProps } from './HolidaySurface';

/** The translation keys of the pills (literal, for the code scan against en.json). */
const PILL_LABELS = {
    wochenende: 'heating_urlaub_wochenende',
    woche: 'heating_urlaub_woche',
    zweiWochen: 'heating_urlaub_zwei_wochen',
} as const;

/** The translation keys of the reasons the switch stays locked (literal). */
const PROBLEMS: Record<HolidayProblem, string> = {
    end: 'heating_urlaub_problem_ende',
    tooShort: 'heating_urlaub_problem_kurz',
    beginPast: 'heating_urlaub_problem_beginn',
};

/** What the user changed in the draft; the rest comes from the model. */
type DraftChanges = Partial<HolidayDraft>;

/** What the content hands the Urlaub surface, without texts and sizes. */
export type HolidaySurfaceState = Pick<HolidaySurfaceProps, 'active' | 'onToggle' | 'status' | 'problem' | 'draft'>;

/**
 * The Urlaub surface of a Heizzone: its draft and its writes.
 *
 * @param zone - The Heizzonen-Lesung of the zone.
 * @param status - The zone's status (running and geplant Urlaub).
 * @param now - The current time (ms), from the content's clock.
 * @param lang - The host language.
 * @param absenk - The widget value `absenk`: the temperature a draft starts with.
 * @param ordered - The zone's ordered write, shared with the Boost surface.
 * @returns What the surface shows and its actions.
 */
export function useHolidaySurface(
    zone: ZoneReading,
    status: Pick<ZoneStatus, 'holiday' | 'plannedHoliday'>,
    now: number,
    lang: string,
    absenk: number,
    ordered: OrderedWrite,
): HolidaySurfaceState {
    const model = holidaySurface(zone, status);
    const [changes, setChanges] = useState<DraftChanges>({});
    // The draft starts over when the Urlaub turns active or inactive by its reading.
    const [wasActive, setWasActive] = useState(model.active);
    if (wasActive !== model.active) {
        setWasActive(model.active);
        setChanges({});
    }

    const { write, writing } = ordered;
    const running = model.running !== undefined;
    const draftOf = (next: DraftChanges): HolidayDraft => {
        const begin = model.hasBegin ? (next.begin ?? model.reported.begin ?? now) : undefined;
        const end = next.end ?? model.reported.end;
        return {
            ...(begin === undefined ? {} : { begin }),
            ...(end === undefined ? {} : { end }),
            temperature: next.temperature ?? holidayTemperature(model, absenk),
        };
    };
    const draft = draftOf(changes);
    const problem = holidayProblem(model, draft, now);

    // A change: the draft takes it; an active Urlaub writes the whole sequence again at once.
    const change = (patch: DraftChanges): void => {
        const next = { ...changes, ...patch };
        setChanges(next);
        const nextDraft = draftOf(next);
        if (model.active && holidayProblem(model, nextDraft, now) === undefined) {
            void write(holidaySteps(model, zone, nextDraft));
        }
    };

    const onToggle = (on: boolean): void => {
        if (on) {
            void write(holidaySteps(model, zone, draft));
        } else if (model.off) {
            void write([model.off]);
        }
    };
    const mayToggle = !writing && (model.active ? model.off !== undefined : model.canPlan && problem === undefined);

    let statusText: string | undefined;
    if (model.planned) {
        const { begin, end } = model.planned;
        statusText =
            end === undefined
                ? translate('heating_urlaub_geplant_ab', formatUntil(begin, lang))
                : translate('heating_urlaub_geplant', formatUntil(begin, lang), formatUntil(end, lang));
    } else if (model.running) {
        const { end } = model.running;
        statusText =
            end === undefined
                ? translate('heating_hinweis_urlaub')
                : translate('heating_urlaub_laeuft_bis', formatUntil(end, lang));
    }

    const locked = writing;
    const pills = HOLIDAY_PILLS.map(pill => {
        const end = holidayPillEnd(pill.days, draft.begin, now);
        return {
            key: pill.key,
            label: translate(PILL_LABELS[pill.key]),
            active: draft.end === end,
            ...(locked ? {} : { onClick: () => change({ end }) }),
        };
    });
    const { scale } = model;
    const temperature = draft.temperature;
    const setpointUnit = zone.meaning('soll').unit;

    return {
        active: model.active,
        ...(mayToggle ? { onToggle } : {}),
        ...(statusText ? { status: statusText } : {}),
        // The reason shows for a draft to switch on, and for a change of an active Urlaub that is not written.
        ...(problem && model.canPlan && (!model.active || Object.keys(changes).length > 0)
            ? { problem: translate(PROBLEMS[problem]) }
            : {}),
        ...(model.canPlan
            ? {
                  draft: {
                      ...(model.hasBegin && draft.begin !== undefined
                          ? {
                                begin: {
                                    value: draft.begin,
                                    min: now - HOLIDAY_BEGIN_SLACK,
                                    // A running Urlaub's Beginn lies behind it.
                                    ...(locked || running ? {} : { onChange: (begin: number) => change({ begin }) }),
                                },
                            }
                          : {}),
                      end: {
                          value: draft.end,
                          min: (draft.begin ?? now) + HOLIDAY_MIN_LENGTH,
                          ...(locked ? {} : { onChange: (end: number) => change({ end }) }),
                      },
                      pills,
                      temperature: {
                          text: formatReading(temperature, 'temperature', lang, setpointUnit),
                          ...(locked || temperature <= scale.min
                              ? {}
                              : { down: () => change({ temperature: stepDown(temperature, scale) }) }),
                          ...(locked || temperature >= scale.max
                              ? {}
                              : { up: () => change({ temperature: stepUp(temperature, scale) }) }),
                      },
                  },
              }
            : {}),
    };
}
