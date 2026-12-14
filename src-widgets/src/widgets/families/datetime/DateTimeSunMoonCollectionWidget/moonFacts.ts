/**
 * What the Darstellung Mond says of the moon at a moment, written as the widget writes it: one calculation for the
 * picture and the lines (ADR-0145 no. 8).
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/moonFacts
 * @remarks
 * The phase name is that of the calendar day, as the Mondzeichen and the Kalender name it (`moonNameOf`); the light,
 * the age and the picture are of the moment. Moonrise and moonset are those of the calendar day in the Zone des
 * Widgets: of several the next still to come, after the last of them the last — as sunrise and sunset are written
 * (`widgets/families/datetime/shared/sunTimes`). Pure.
 */
import { calendarDayOf, daySpanOf } from '@/widgets/families/datetime/shared/calendarDay';
import { moonNameOf } from '@/widgets/families/datetime/shared/moon';
import { mainPhasesFrom, type MainPhaseName } from '@/widgets/families/datetime/shared/moonPhases';
import { moonLightOf, SYNODIC_MONTH } from '@/widgets/families/datetime/shared/moonPosition';
import { moonTimesOn, type MoonTimes } from './moonTimes';
import { moonWord } from '@/widgets/families/datetime/shared/moonWords';
import type { Now } from '@/widgets/families/datetime/shared/now';
import type { GeoPoint } from '@/widgets/families/datetime/shared/sun';
import { dateText, timeText, type TimeAndDateSettings } from '@/widgets/families/datetime/shared/timeAndDate';
import { translate } from '@/core/util/translate';

/** A main phase still to come, written. */
export interface WrittenPhase {
    readonly name: MainPhaseName;
    /** Its name, e.g. „Vollmond“. */
    readonly word: string;
    /** Its day in the Datumsformat of the widget. */
    readonly date: string;
}

/** Moonrise and moonset of the day, written. */
export interface WrittenMoonTimes {
    /** When it rises; nothing on a day it does not. */
    readonly rise: string | undefined;
    /** When it sets. */
    readonly set: string | undefined;
    /** On a day it neither rises nor sets: the words for staying up or down all day; else nothing. */
    readonly allDay: string | undefined;
}

/** The moon at a moment. */
export interface MoonFacts {
    /** Its phase, 0 the new moon, 0.5 the full moon. */
    readonly phase: number;
    /** The name of the phase of the day. */
    readonly name: string;
    /** How much of it is lit, e.g. „73 %“. */
    readonly lit: string;
    /** Its age, e.g. „Tag 12 von 29,5“. */
    readonly age: string;
    /** The next full and new moon, the earlier first. */
    readonly next: readonly WrittenPhase[];
    /** Moonrise and moonset of the day; nothing without a place. */
    readonly times: WrittenMoonTimes | undefined;
}

/**
 * How much of the moon is lit, in the language of the widget.
 *
 * @param lit - The share, 0 to 1.
 * @param lang - The language.
 * @returns E.g. „73 %“.
 */
export const litText = (lit: number, lang: string): string =>
    new Intl.NumberFormat(lang, { style: 'percent', maximumFractionDigits: 0 }).format(lit);

/**
 * The age of the moon as the day of its cycle.
 *
 * @param age - The age in days.
 * @param lang - The language.
 * @returns E.g. „Tag 12 von 29,5“.
 */
export const ageText = (age: number, lang: string): string =>
    translate(
        'datetime_mond_alter',
        String(Math.floor(age) + 1),
        new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(SYNODIC_MONTH),
    );

/**
 * Writes moonrise and moonset of a day.
 *
 * @param times - The moon of the day.
 * @param now - The moment and the zone.
 * @param settings - What the widget writes by.
 * @returns The times.
 */
export function writtenMoonTimes(times: MoonTimes, now: Now, settings: TimeAndDateSettings): WrittenMoonTimes {
    const written = (list: readonly number[]): string | undefined => {
        const at = list.find(time => time > now.at) ?? list[list.length - 1];
        return at === undefined ? undefined : timeText(at, now.zone, settings);
    };
    return {
        rise: written(times.rises),
        set: written(times.sets),
        allDay:
            times.allDay &&
            translate(times.allDay === 'up' ? 'datetime_mond_ganztags_auf' : 'datetime_mond_ganztags_unter'),
    };
}

/**
 * The moon at a moment.
 *
 * @param now - The moment and the Zone des Widgets.
 * @param place - The Standort; none: no moonrise and moonset.
 * @param settings - What the widget writes by.
 * @returns What the Darstellung Mond says.
 */
export function moonFactsOf(now: Now, place: GeoPoint | undefined, settings: TimeAndDateSettings): MoonFacts {
    const { lang } = settings;
    const { phase, lit, age } = moonLightOf(now.at);
    const { from, to } = daySpanOf(now);
    const next = mainPhasesFrom(now.at, 4)
        .filter(({ name }) => name === 'full' || name === 'new')
        .map(({ name, at }) => ({
            name,
            word: moonWord(name),
            date: dateText(calendarDayOf(at, now.zone), settings),
        }));
    return {
        phase,
        name: moonWord(moonNameOf(from, to)),
        lit: litText(lit, lang),
        age: ageText(age, lang),
        next,
        times: place && writtenMoonTimes(moonTimesOn(now, place), now, settings),
    };
}
