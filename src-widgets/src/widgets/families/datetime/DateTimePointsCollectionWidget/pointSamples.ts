/**
 * The widest values the Zeitpunkte write by the settings of their entries, for the width a value needs: the plan counts
 * with the widest of them as the browser measures it (ADR-0122).
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/pointSamples
 * @remarks
 * Each entry adds what it can show: ahead the longest duration, the day words and „999+“ in its resolution; behind now
 * the same after the word of its Deutung while it goes on counting (`weiter`, and „seit …“, which is never over), only
 * its word with `fertig`, nothing with `ausblenden`; a Restdauer „fertig“ (run out without a moment); the quiet word
 * where it can be empty and does not hide; a Termin of a list what lies ahead, „läuft“ and the quiet word, never what is
 * over. So `weiter` makes the column of the values wide, `fertig` narrow. Pure.
 */
import { DAY, HOUR, MINUTE, SECOND } from '@/widgets/families/datetime/shared/durations';
import { distanceText, type Resolution } from './distance';
import type { Now } from '@/widgets/families/datetime/shared/now';
import type { PointEntry } from './pointsFields';
import { translate } from '@/core/util/translate';
import { behindOf } from './pointReading';

/** The settings of an entry its widest values follow. */
export type SampledEntry = Pick<PointEntry, 'deutung' | 'aufloesung' | 'nachAblauf' | 'form'>;

/** A „now“ the samples count from: any will do, they ask only for the longest words. */
const SAMPLE_NOW: Now = { at: Date.UTC(2026, 0, 15, 12), zone: 'UTC' };

/** The distances ahead in ms: the longest duration, a day, two-digit days and „999+“. */
const SAMPLES_AHEAD = [DAY - MINUTE, DAY, 88 * DAY, 1000 * DAY];

/** The distances behind in ms: under a minute, the longest duration, a day, two-digit days and „999+“. */
const SAMPLES_BEHIND = [-SECOND, MINUTE - DAY, -DAY, -88 * DAY, -1000 * DAY];

/** The longest clock form ahead and the longest Abstand with seconds behind, in ms from now. */
const SAMPLES_SECONDS = [DAY - SECOND, SECOND - HOUR];

/** The Deutungen whose Bezugspunkt can be over, and be empty. */
const ENDING: readonly string[] = ['zeitpunkt', 'restdauer'];

/** The Deutung that reads the next Termin of a list: it goes on with the next one, so it is never over. */
const LISTED = 'termin';

/** What an entry stands for where none is set up: a Zeitpunkt that goes on counting. */
const STANDARD_ENTRY: SampledEntry = { deutung: 'zeitpunkt', aufloesung: 'auto', nachAblauf: 'weiter' };

/**
 * The widest values of one entry.
 *
 * @param lang - The language.
 * @param entry - Its settings.
 * @param entry.deutung - Its Deutung.
 * @param entry.aufloesung - Its resolution.
 * @param entry.nachAblauf - What it shows once it is over.
 * @param entry.form - Its form: `tag` counts days.
 * @returns The texts.
 */
function samplesOf(lang: string, { deutung, aufloesung, nachAblauf, form }: SampledEntry): string[] {
    const listed = deutung === LISTED;
    const behind = listed ? 'vor' : behindOf(deutung);
    if (!behind) {
        return [];
    }
    // A calendar day always counts days.
    const resolution: Resolution = deutung === 'zeitpunkt' && form === 'tag' ? 'tage' : aufloesung;
    const ends = ENDING.includes(deutung);
    const hides = (ends || listed) && nachAblauf === 'ausblenden';
    const words = ends && nachAblauf === 'fertig';
    const at = (distance: number, worded = behind): string =>
        distanceText(SAMPLE_NOW.at + distance, SAMPLE_NOW, lang, worded, resolution);
    const seconds = resolution === 'sekunden' ? SAMPLES_SECONDS : [];
    const ahead = [...SAMPLES_AHEAD, ...seconds.filter(distance => distance > 0)].map(distance => at(distance));
    // „heute“: a calendar day says it in any resolution.
    const today = distanceText(SAMPLE_NOW.at + HOUR, SAMPLE_NOW, lang, behind, 'tage');
    const counting = hides || words || listed ? [] : [...SAMPLES_BEHIND, ...seconds.filter(distance => distance < 0)];
    return [
        today,
        ...ahead,
        ...counting.map(distance => at(distance)),
        ...(words ? [translate(deutung === 'restdauer' ? 'datetime_fertig' : 'datetime_vorbei')] : []),
        ...(deutung === 'restdauer' && !hides ? [translate('datetime_fertig')] : []),
        ...(listed ? [translate('datetime_laeuft')] : []),
        ...((ends || listed) && !hides ? [translate('datetime_leer')] : []),
    ];
}

/**
 * Values broken onto two lines, for the width they need on a small tile: each at the blank that leaves its two lines
 * most alike; a value without a blank stays whole.
 *
 * @param samples - The values ({@link valueSamples}).
 * @returns Their lines, each once.
 */
export const brokenSamples = (samples: readonly string[]): string[] => [
    ...new Set(
        samples.flatMap(sample => {
            const words = sample.split(' ');
            const breaks = words.slice(1).map((_word, index) => {
                const lines = [words.slice(0, index + 1).join(' '), words.slice(index + 1).join(' ')];
                return { lines, longest: Math.max(...lines.map(({ length }) => length)) };
            });
            return breaks.length
                ? breaks.reduce((best, next) => (next.longest < best.longest ? next : best)).lines
                : [sample];
        }),
    ),
];

/**
 * The widest values a list writes by the settings of its entries; where none is set up, those of a Zeitpunkt that goes
 * on counting, for the place of the Ruhetext.
 *
 * @param lang - The language.
 * @param entries - The settings of the entries set up.
 * @returns The texts, each once: they are measured by their text.
 */
export const valueSamples = (lang: string, entries: readonly SampledEntry[]): string[] => [
    ...new Set((entries.length ? entries : [STANDARD_ENTRY]).flatMap(entry => samplesOf(lang, entry))),
];
