/**
 * Where an entry of the Zeitpunkte stands at a „now“, and what its row shows then: its Abstand in its resolution, the
 * word once it is over, the quiet word, „fertig“ or „–“, each in the colour of its state (ADR-0131).
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/pointCourse
 * @remarks
 * A row counts from the widget's „now“ at the start of its minute; while it shows seconds (`sekunden`, ahead under
 * 24 hours, behind under an hour), at the start of its second. A Zeitpunkt and a Restdauer are over once their
 * Bezugspunkt lies behind now, a calendar day once it has ended; a time of day and „seit …“ never are. Over, a row
 * goes on counting (`weiter`), shows only its word (`fertig`: „fertig“ for a Restdauer, else „vorbei“) or hides
 * (`ausblenden`, also while it is empty). A Termin of a list counts to its beginning, then shows „läuft“ until it is
 * over, then counts to the next one. Ahead, running and „seit …“ stand in the Werttext; over, run out and empty in
 * the Neutralstufe. Pure.
 */
import { calendarDayOf } from '@/widgets/families/datetime/shared/calendarDay';
import {
    countsDays,
    dayDistanceText,
    distanceText,
    showsSeconds,
    spokenDayDistanceText,
    spokenDistanceText,
} from './distance';
import { DAY, MINUTE } from '@/widgets/families/datetime/shared/durations';
import type { Reported } from '@/widgets/families/datetime/shared/missing';
import type { Moment, Now } from '@/widgets/families/datetime/shared/now';
import type { PointEntry } from './pointsFields';
import { momentOnClock } from '@/widgets/families/datetime/shared/zoneClock';
import { translate } from '@/core/util/translate';
import { currentPoint } from './pointAppointment';
import type { PointReading } from './pointReading';
import { hasReference, referenceOf, type Bezugspunkt, type Reference } from './pointReference';

/** The settings of an entry that decide how its row shows. */
export type PointSettings = Pick<PointEntry, 'deutung' | 'aufloesung' | 'nachAblauf'> & {
    /** Its Warnschwelle in ms; none while it is off. */
    readonly warning?: number;
};

/** Where an entry with a Bezugspunkt stands at a „now“. */
export interface Course {
    /** The „now“ its row counts from: at the start of its second while it shows seconds, else of its minute. */
    readonly now: Now;
    /** Its Bezugspunkt. */
    readonly counted: Bezugspunkt;
    /** Its place in time in ms: the moment, or the start of the calendar day in the widget's zone. */
    readonly at: number;
    /** Whether it lies ahead of now; a calendar day until it has ended. */
    readonly ahead: boolean;
    /** Whether it is over: a Zeitpunkt or a Restdauer behind now; a time of day and „seit …“ never. */
    readonly over: boolean;
}

/** The Deutungen whose Bezugspunkt can be over. */
const ENDING: readonly string[] = ['zeitpunkt', 'restdauer'];

/** A „now“ at the start of its step. */
const startOf = (now: Now, step: number): Now => ({ at: Math.floor(now.at / step) * step, zone: now.zone });

/**
 * Where an entry stands at a „now“.
 *
 * @param reference - What it reads.
 * @param settings - Its settings.
 * @param now - The widget's „now“ at the start of its second.
 * @returns Where it stands.
 */
export function courseOf(reference: Reference, settings: PointSettings, now: Now): Course {
    let counting = startOf(now, MINUTE);
    if (settings.aufloesung === 'sekunden' && reference.kind !== 'day') {
        const exact = referenceOf(reference, now);
        if ('at' in exact && showsSeconds(exact.at - now.at, 'sekunden')) {
            counting = now;
        }
    }
    const counted = referenceOf(reference, counting);
    const ends = ENDING.includes(settings.deutung) && reference.kind !== 'timeOfDay';
    if ('day' in counted) {
        const ahead = counted.day >= calendarDayOf(counting.at, counting.zone);
        const at = momentOnClock(counted.day * DAY, counting.zone);
        return { now: counting, counted, at, ahead, over: ends && !ahead };
    }
    const ahead = counted.at > counting.at;
    return { now: counting, counted, at: counted.at, ahead, over: ends && !ahead };
}

/** The zone a moment is counted in where the widget's zone is missing: nothing on that way reads it. */
const UNREAD_ZONE = 'UTC';

/**
 * Where an entry stands at a moment whose zone may be missing (ADR-0129, Nachtrag „the Zeitpunkte, too“): without the
 * zone only a moment has a place in time — a calendar day, a time on the clock and a time of day are the zone's.
 *
 * @param reference - What it reads.
 * @param settings - Its settings.
 * @param moment - The widget's time at the start of its second, and its zone.
 * @returns Where it stands; `undefined` while the zone it needs is awaited, `null` once that is unknown.
 */
export function courseAt(reference: Reference, settings: PointSettings, moment: Moment): Reported<Course> {
    const { at, zone } = moment;
    if (typeof zone === 'string') {
        return courseOf(reference, settings, { at, zone });
    }
    return reference.kind === 'moment' ? courseOf(reference, settings, { at, zone: UNREAD_ZONE }) : zone;
}

/** What a row shows: its text, what a screen reader reads of it, whether it stands in the Neutralstufe, and whether it warns. */
export interface Shown {
    /** The text; `undefined` keeps its room empty. */
    readonly text: Reported<string>;
    /** The text written out (`widgets/families/datetime/DateTimePointsCollectionWidget/distance`); „unbekannt“ for „–“, a word as it stands. */
    readonly said?: string;
    /** Over, run out or empty: in the Neutralstufe; else in the Werttext. */
    readonly quiet: boolean;
    /** Its Warnschwelle is reached: the value stands in the Warnkapsel. */
    readonly warn?: boolean;
}

/** The Deutungen of „seit …“: they warn once it is that long ago. */
const SINCE: readonly string[] = ['aenderung', 'aktualisierung'];

/**
 * Whether an entry's Warnschwelle is reached: for „seit …“ once it is at least that long ago, else while at most that
 * much is left — a calendar day in whole days (0 d today, 1 d from tomorrow), a time of day as a Zeitpunkt. Never
 * once it is over.
 *
 * @param course - Where the entry stands.
 * @param settings - Its settings.
 * @returns Whether it is reached.
 */
function warns(course: Course, settings: PointSettings): boolean {
    const { warning } = settings;
    if (warning === undefined || course.over) {
        return false;
    }
    if (SINCE.includes(settings.deutung)) {
        return course.now.at - course.at >= warning;
    }
    if (!course.ahead) {
        return false;
    }
    return 'day' in course.counted
        ? course.counted.day - calendarDayOf(course.now.at, course.now.zone) <= Math.floor(warning / DAY)
        : course.at - course.now.at <= warning;
}

/** What a row shows where it has no value. */
export const DASH = '–';

/** What a row shows where it has no value, and what is read of it. */
const unknown = (): Shown => ({ text: DASH, said: translate('datetime_vorlesen_unbekannt'), quiet: false });

/** A word that stands for itself, read as it stands; in the Neutralstufe unless it says otherwise. */
const word = (key: string, quiet = true): Shown => {
    const text = translate(key);
    return { text, said: text, quiet };
};

/**
 * What a row shows at a „now“.
 *
 * @param read - What its entry reads; `undefined` while its state loads, `null` once it is missing.
 * @param settings - Its settings.
 * @param now - The widget's time at the start of its second and its zone; `undefined` while it has no time, `null`
 *   once it has none. Without the zone only an Abstand between two moments under 24 hours shows; the rest waits with
 *   the zone, or shows „–“ once it is unknown.
 * @param lang - The language.
 * @returns Its text and colour.
 */
export function shownAt(
    read: Reported<PointReading>,
    settings: PointSettings,
    now: Reported<Moment>,
    lang: string,
): Shown {
    const { reading } = currentPoint(read, now);
    if (reading === undefined) {
        return { text: undefined, quiet: false };
    }
    if (reading?.kind === 'leer') {
        return word('datetime_leer');
    }
    if (reading?.kind === 'fertig') {
        return word('datetime_fertig');
    }
    if (reading?.kind === 'laeuft') {
        return word('datetime_laeuft', false);
    }
    if (!reading || !hasReference(reading)) {
        return unknown();
    }
    if (!now) {
        return now === undefined ? { text: undefined, quiet: false } : unknown();
    }
    const course = courseAt(reading, settings, now);
    if (!course) {
        return course === undefined ? { text: undefined, quiet: false } : unknown();
    }
    if (course.over && settings.nachAblauf === 'fertig') {
        return word(settings.deutung === 'restdauer' ? 'datetime_fertig' : 'datetime_vorbei');
    }
    if (typeof now.zone !== 'string' && 'at' in course.counted) {
        // Days are the zone's: an Abstand that counts them has none without it.
        if (countsDays(course.counted.at - course.now.at, settings.aufloesung)) {
            return now.zone === undefined ? { text: undefined, quiet: false } : unknown();
        }
    }
    const behind = reading.kind === 'moment' ? reading.behind : undefined;
    const [text, said] =
        'day' in course.counted
            ? [
                  dayDistanceText(course.counted.day, course.now, lang),
                  spokenDayDistanceText(course.counted.day, course.now, lang),
              ]
            : [
                  distanceText(course.counted.at, course.now, lang, behind, settings.aufloesung),
                  spokenDistanceText(course.counted.at, course.now, lang, behind, settings.aufloesung),
              ];
    return { text, said, quiet: course.over, warn: warns(course, settings) };
}

/**
 * Whether a row hides at a „now“: with `ausblenden` once it is over, has run out or while it is empty.
 *
 * @param read - What its entry reads.
 * @param settings - Its settings.
 * @param now - The widget's time at the start of its second and its zone.
 * @returns Whether it hides.
 */
export function hidesAt(read: Reported<PointReading>, settings: PointSettings, now: Reported<Moment>): boolean {
    const { reading } = currentPoint(read, now);
    if (settings.nachAblauf !== 'ausblenden' || !reading) {
        return false;
    }
    if (reading.kind === 'leer' || reading.kind === 'fertig') {
        return true;
    }
    return !!now && hasReference(reading) && !!courseAt(reading, settings, now)?.over;
}
