/**
 * What the Darstellung Mondzyklus says of the moon at a moment, written as the widget writes it: one calculation for
 * the arc, its mark and the main phases (ADR-0145 no. 8).
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/cycleFacts
 * @remarks
 * The mark stands at the phase of the moment — today's place, not the next step; the phase name is that of the
 * calendar day, as everywhere in the family (`moonNameOf`). The main phases are the next four moments after Meeus
 * (`widgets/families/datetime/shared/moonPhases`), each with its day and its time in the Zone des Widgets. Pure.
 */
import { calendarDayOf, daySpanOf } from '@/widgets/families/datetime/shared/calendarDay';
import { moonNameOf } from '@/widgets/families/datetime/shared/moon';
import { mainPhasesFrom, type MainPhaseName } from '@/widgets/families/datetime/shared/moonPhases';
import { moonLightOf } from '@/widgets/families/datetime/shared/moonPosition';
import { moonWord } from '@/widgets/families/datetime/shared/moonWords';
import type { Now } from '@/widgets/families/datetime/shared/now';
import { dateText, timeText, type TimeAndDateSettings } from '@/widgets/families/datetime/shared/timeAndDate';
import { translate } from '@/core/util/translate';
import { ageText } from './moonFacts';

/** How many main phases follow the arc. */
export const MAIN_PHASES = 4;

/** Where each main phase stands in the cycle. */
export const MAIN_PHASE_AT: Readonly<Record<MainPhaseName, number>> = {
    new: 0,
    firstQuarter: 0.25,
    full: 0.5,
    lastQuarter: 0.75,
};

/** A main phase still to come, written. */
export interface WrittenMain {
    readonly name: MainPhaseName;
    /** Its name, e.g. „Vollmond“. */
    readonly word: string;
    /** Its day in the short Datumsformat of the widget, where the format has one. */
    readonly date: string;
    /** Its time in the Zone des Widgets and its Stundenformat. */
    readonly time: string;
    /** All of it for a screen reader, with the day in full. */
    readonly spoken: string;
}

/** The moon in its cycle at a moment. */
export interface CycleFacts {
    /** Its phase, 0 the new moon, 0.5 the full moon: where the mark stands. */
    readonly phase: number;
    /** The name of the phase of the day. */
    readonly name: string;
    /** Its age, e.g. „Tag 12 von 29,5“. */
    readonly age: string;
    /** The next four main phases, the earliest first. */
    readonly mains: readonly WrittenMain[];
}

/**
 * The moon in its cycle at a moment.
 *
 * @param now - The moment and the Zone des Widgets.
 * @param settings - What the widget writes by.
 * @returns What the Darstellung Mondzyklus says.
 */
export function cycleFactsOf(now: Now, settings: TimeAndDateSettings): CycleFacts {
    const { phase, age } = moonLightOf(now.at);
    const { from, to } = daySpanOf(now);
    const mains = mainPhasesFrom(now.at, MAIN_PHASES).map(({ name, at }) => {
        const day = calendarDayOf(at, now.zone);
        const word = moonWord(name);
        const time = timeText(at, now.zone, settings);
        return {
            name,
            word,
            date: dateText(day, settings, true),
            time,
            spoken: `${word} ${dateText(day, settings)}, ${time}`,
        };
    });
    return { phase, name: moonWord(moonNameOf(from, to)), age: ageText(age, settings.lang), mains };
}

/**
 * The arc for a screen reader: the age, and the next main phases with their day and time.
 *
 * @param facts - The moon in its cycle.
 * @returns The text.
 */
export const spokenCycle = (facts: CycleFacts): string =>
    translate('datetime_vorlesen_mondzyklus', facts.age, facts.mains.map(main => main.spoken).join('; '));
