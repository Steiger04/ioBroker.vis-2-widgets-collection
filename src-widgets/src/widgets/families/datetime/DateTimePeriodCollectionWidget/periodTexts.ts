/**
 * The words of the Zeitraum (ADR-0138 Nr. 9 with its Nachtrag): the Lagezeile in its two parts and the values of
 * Von and Bis.
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/periodTexts
 * @remarks
 * - **Values:** a Kalendertag as its date without a zone („Thu, Sep 3“), a Tageszeit as its clock digits by the
 *   Stundenformat, a Zeitpunkt as date and time on the clock of the widget's zone.
 * - **Lagezeile:** läuft „Läuft bis ‹Bis›“ · „noch ‹Dauer›“; geplant „Geplant ab ‹Von›“ · „in ‹Abstand› · ‹Länge›“;
 *   vorbei „Vorbei“ · „endete ‹Bis›“; an keinem Tag, aus, nicht gesetzt alone; ungültig „Ungültig“ · its cause.
 *   Tageszeiten add „täglich“ or the short text of their Wochentage to läuft and geplant. Without a known now only
 *   the Lagen that need no clock stand, the others „–“ (empty while it is awaited).
 * - **Durations:** under a day in hours and minutes, as the family writes a duration (`widgets/families/datetime/shared/durationText`);
 *   from a day on in whole days. The Abstand of geplant from a day on is the calendar day's word of `Intl`
 *   („tomorrow“, „in 3 days“).
 *
 * Pure, but for the catalog.
 */
import { calendarDayOf, dateOf, wholeDateText } from '@/widgets/families/datetime/shared/calendarDay';
import { durationText } from '@/widgets/families/datetime/shared/durationText';
import { framedWholeDateText } from '@/widgets/families/datetime/shared/framedUnits';
import { DAY, MINUTE } from '@/widgets/families/datetime/shared/durations';
import { formatterOf } from '@/widgets/families/datetime/shared/formatters';
import type { Reported } from '@/widgets/families/datetime/shared/missing';
import type { MeasuredTexts } from '@/widgets/families/datetime/shared/textWidths';
import type { Now } from '@/widgets/families/datetime/shared/now';
import { timeText } from '@/widgets/families/datetime/shared/timeAndDate';
import { spokenWeekdaysText, weekdayName, weekdaysText } from '@/widgets/families/datetime/shared/weekdays';
import { translate } from '@/core/util/translate';
import { PILL_DESIGN } from '@/widgets/families/shared/pillSizes';
import type { Art, InvalidCause, PeriodEnd, PeriodLage } from './periodLage';
import { PERIOD_DESIGN, PERIOD_FIXED_WIDTHS, type PeriodTextWidths } from './periodPlan';

import type { DateTimeClockFieldsRxData } from '@/types/field-definitions/date-time-fields';

/** What the words of a Zeitraum are written by. */
export interface PeriodTextSettings {
    readonly lang: string;
    /** The stored Stundenformat. */
    readonly hours: DateTimeClockFieldsRxData['stundenformat'];
    /** The Wochenbeginn, 0 = Sunday. */
    readonly weekStart: number;
}

/** The date of a day or a moment: short weekday, day and short month. */
const dateFormatOf = (lang: string, timeZone: string): Intl.DateTimeFormat =>
    formatterOf(lang, { weekday: 'short', day: 'numeric', month: 'short', timeZone });

/** A time of day as the widget writes it. */
const clockText = (at: number, zone: string, settings: PeriodTextSettings): string =>
    timeText(at, zone, { data: { stundenformat: settings.hours }, lang: settings.lang });

/**
 * The value of an end that reads.
 *
 * @param end - The end.
 * @param zone - The widget's zone; none while it is not known.
 * @param settings - What the words are written by.
 * @param spoken - As a screen reader reads it (ADR-0143 Nr. 8): a date whole, with weekday and year.
 * @param framed - Read after a framing word: the weekday in the case the word asks for (ru „до субботы“).
 * @returns The text; none for an end without a value, or a Zeitpunkt without the zone.
 */
export function valueText(
    end: PeriodEnd,
    zone: string | undefined,
    settings: PeriodTextSettings,
    spoken = false,
    framed = false,
): string | undefined {
    const whole = (day: number): string =>
        framed ? framedWholeDateText(day, settings.lang) : wholeDateText(day, settings.lang);
    switch (end.kind) {
        case 'day':
            return spoken ? whole(end.day) : dateFormatOf(settings.lang, 'UTC').format(dateOf(end.day));
        case 'time':
            // A Tageszeit is its clock digits: ms after midnight on no zone's clock.
            return clockText(end.time, 'UTC', settings);
        case 'moment': {
            if (zone === undefined) {
                return undefined;
            }
            const date = spoken ? whole(calendarDayOf(end.at, zone)) : dateFormatOf(settings.lang, zone).format(end.at);
            return `${date}, ${clockText(end.at, zone, settings)}`;
        }
        default:
            return undefined;
    }
}

/** Whole days in their long unit, „1 day“, „3 days“. */
const daysText = (days: number, lang: string): string => formatterOfUnit(lang, 'day').format(days);

/** The unit formatters by language and unit, each made once. */
const unitFormatters = new Map<string, Intl.NumberFormat>();

/** A formatter of a unit in its long form. */
function formatterOfUnit(lang: string, unit: 'day' | 'week'): Intl.NumberFormat {
    const key = `${lang} ${unit}`;
    let known = unitFormatters.get(key);
    if (!known) {
        known = new Intl.NumberFormat(lang, { style: 'unit', unit, unitDisplay: 'long' });
        unitFormatters.set(key, known);
    }
    return known;
}

/**
 * How a duration is written: abbreviated for the eye; for a screen reader written out (`long`), after a framing word
 * in the case it asks for (`framed`).
 */
type Voice = 'shown' | 'long' | 'framed';

/** A duration under a day, in hours and minutes. */
const shortDuration = (ms: number, lang: string, rounding: 'up' | 'down', voice: Voice = 'shown'): string =>
    durationText(ms, { lang, smallest: 'minute', rounding, long: voice === 'long', framed: voice === 'framed' });

/**
 * How long a running Zeitraum still runs: under a day in hours and minutes rounded up, else in whole days.
 *
 * @param ms - The time left in ms.
 * @param lang - The language.
 * @returns The text.
 */
const leftText = (ms: number, lang: string, spoken: boolean): string =>
    ms < DAY ? shortDuration(ms, lang, 'up', spoken ? 'long' : 'shown') : daysText(Math.floor(ms / DAY), lang);

/**
 * How long a Zeitraum is: under a day in hours and minutes, else in days and what is left of the last one.
 *
 * @param ms - Its length in ms.
 * @param lang - The language.
 * @returns The text.
 */
const lengthText = (ms: number, lang: string, spoken: boolean): string => {
    const voice = spoken ? 'long' : 'shown';
    if (ms < DAY) {
        return shortDuration(ms, lang, 'up', voice);
    }
    const days = Math.floor(ms / DAY);
    const rest = ms - days * DAY;
    return rest >= MINUTE ? `${daysText(days, lang)} ${shortDuration(rest, lang, 'up', voice)}` : daysText(days, lang);
};

/** The relative words of a day by language, each made once. */
const relativeFormatters = new Map<string, Intl.RelativeTimeFormat>();

/**
 * How far a beginning lies ahead: under a day „in“ hours and minutes, else the calendar day's word.
 *
 * @param start - The beginning in ms.
 * @param now - The widget's „now“ in its zone.
 * @param lang - The language.
 * @returns The text.
 */
function aheadText(start: number, now: Now, lang: string, spoken: boolean): string {
    const ms = start - now.at;
    if (ms < DAY) {
        return translate('datetime_lage_in', shortDuration(ms, lang, 'up', spoken ? 'framed' : 'shown'));
    }
    let relative = relativeFormatters.get(lang);
    if (!relative) {
        relative = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
        relativeFormatters.set(lang, relative);
    }
    return relative.format(calendarDayOf(start, now.zone) - calendarDayOf(now.at, now.zone), 'day');
}

/** The cause of ungültig in words. */
const CAUSES: Readonly<Record<InvalidCause, string>> = {
    bisVorVon: 'datetime_ursache_bis_vor_von',
    gleich: 'datetime_ursache_gleich',
    vonUnlesbar: 'datetime_ursache_von_unlesbar',
    bisUnlesbar: 'datetime_ursache_bis_unlesbar',
};

/**
 * The first part of the Lagezeile, the Hauptanzeige, and the cause of ungültig: they change only with the Lage, never
 * with the minute (ADR-0129, Nachtrag 2026-12-08 no. 1).
 */
export interface Lagezeile {
    /** The first part, the Hauptanzeige. */
    readonly first: string;
    /** `neutral`: aus, vorbei, nicht gesetzt in the Neutralstufe; `value`: in the Werttext. */
    readonly firstTone: 'value' | 'neutral';
    /** The cause of ungültig: a Stellmeldung of the second part. */
    readonly cause?: string;
}

/** What the Lagezeile is written from besides the Lage. */
export interface LagezeileInput {
    readonly art: Art | undefined;
    readonly von: PeriodEnd;
    readonly bis: PeriodEnd;
    /** The Wochentage of Tageszeiten; none: every day. */
    readonly weekdays?: readonly number[];
    /**
     * The widget's zone, all the first part needs of „now“: none while the time is awaited, `null` once it is
     * missing.
     */
    readonly now: Reported<Pick<Now, 'zone'>>;
}

/**
 * The first part of the Lagezeile of a Zeitraum.
 *
 * @param lage - Its Lage.
 * @param input - Von, Bis, Wochentage and the zone.
 * @param settings - What the words are written by.
 * @returns Its first part and the cause of ungültig.
 */
export const lagezeile = (lage: PeriodLage, input: LagezeileInput, settings: PeriodTextSettings): Lagezeile =>
    worded(lage, input, settings, false);

/**
 * The first part of the Lagezeile as a screen reader reads it (ADR-0143 Nr. 8): dates whole, units long, the
 * Wochentage by their whole names, the parts of a line joined by a comma.
 *
 * @param lage - Its Lage.
 * @param input - Von, Bis, Wochentage and the zone.
 * @param settings - What the words are written by.
 * @returns Its first part, e.g. „Läuft bis Mittwoch, 24. Dezember 2026“.
 */
export const lagezeileSaid = (lage: PeriodLage, input: LagezeileInput, settings: PeriodTextSettings): Lagezeile =>
    worded(lage, input, settings, true);

/**
 * The usual second part of the Lagezeile, the place of the Stellmeldung: what is left, how far ahead and how long —
 * the part that reads the minute.
 *
 * @param lage - Its Lage.
 * @param input - Von, Bis and the widget's „now“, on its minute.
 * @param settings - What the words are written by.
 * @param spoken - As a screen reader reads it, e.g. „noch 3 Tage“.
 * @returns The text; empty for a Lage without one.
 */
export function lagezeileSecond(
    lage: PeriodLage,
    input: Omit<LagezeileInput, 'now'> & { readonly now: Reported<Now> },
    settings: PeriodTextSettings,
    spoken = false,
): string {
    const { lang } = settings;
    const { now } = input;
    switch (lage.kind) {
        case 'laeuft':
            return now ? translate('datetime_lage_noch', leftText(lage.end - now.at, lang, spoken)) : '';
        case 'geplant': {
            const length =
                input.von.kind === 'day' && input.bis.kind === 'day'
                    ? daysText(input.bis.day - input.von.day + 1, lang)
                    : lengthText(lage.end - lage.start, lang, spoken);
            return now ? `${aheadText(lage.start, now, lang, spoken)}${spoken ? ', ' : ' · '}${length}` : '';
        }
        case 'vorbei':
            return translate(
                'datetime_lage_endete',
                valueText(input.bis, now ? now.zone : undefined, settings, spoken) ?? '–',
            );
        default:
            return '';
    }
}

/** The first part of the Lagezeile, shown or read aloud. */
function worded(lage: PeriodLage, input: LagezeileInput, settings: PeriodTextSettings, spoken: boolean): Lagezeile {
    const { lang } = settings;
    const between = spoken ? ', ' : ' · ';
    const { now } = input;
    const zone = now ? now.zone : undefined;
    /** The value of an end; `framed` after „bis“ or „ab“, its weekday in the case the word asks for. */
    const value = (end: PeriodEnd, framed = false): string => valueText(end, zone, settings, spoken, framed) ?? '–';
    const plain = (first: string, firstTone: Lagezeile['firstTone'] = 'value'): Lagezeile => ({ first, firstTone });
    /** Tageszeiten add „täglich“ or the short text of their Wochentage. */
    const withDays = (first: string): string =>
        input.art === 'tageszeiten'
            ? `${first}${between}${
                  input.weekdays
                      ? (spoken ? spokenWeekdaysText : weekdaysText)(input.weekdays, lang, settings.weekStart)
                      : translate('datetime_wochentage_taeglich')
              }`
            : first;
    switch (lage.kind) {
        case 'ungueltig':
            return { ...plain(translate('datetime_lage_ungueltig')), cause: translate(CAUSES[lage.cause]) };
        case 'nichtGesetzt':
            return plain(translate('datetime_stellmeldung_nicht_gesetzt'), 'neutral');
        case 'aus':
            return plain(translate('datetime_lage_aus'), 'neutral');
        case 'laedt':
            return plain('');
        case 'ohneJetzt':
            return plain(now === undefined ? '' : '–');
        case 'keinTag':
            return plain(translate('datetime_lage_kein_tag'));
        case 'laeuft':
            return plain(withDays(translate('datetime_lage_laeuft', value(input.bis, true))));
        case 'geplant':
            return plain(withDays(translate('datetime_lage_geplant', value(input.von, true))));
        case 'vorbei':
            return plain(translate('datetime_lage_vorbei'), 'neutral');
    }
}

/** The texts of the Zeitraum the plan counts, by the names their widths are measured under. */
export type PeriodTextName =
    | 'lageFirstLaeuft'
    | 'lageFirstGeplant'
    | 'lageFirstWords'
    | 'secondEndete'
    | 'secondWords'
    | 'value'
    | 'meldung'
    | 'key';

/** A template's text before and after its value. */
const aroundValue = (key: string): [string, string] => {
    const [before = '', after = ''] = translate(key, '\u0000').split('\u0000');
    return [before, after];
};

/** The days the longest date is looked for on: a week in every month, so every weekday with every month. */
const SAMPLE_DATES = Array.from({ length: 12 * 7 }, (_value, index) =>
    Date.UTC(2026, Math.floor(index / 7), 10 + (index % 7)),
);

/** The times the longest time is looked for at: every hour at its last minute. */
const SAMPLE_TIMES = Array.from({ length: 24 }, (_value, hour) => (hour * 60 + 59) * MINUTE);

/** The durations the longest is looked for among: under a day in hours and minutes, else whole days. */
const SAMPLE_SHORT = [59 * MINUTE, (9 * 60 + 59) * MINUTE, (23 * 60 + 59) * MINUTE];
const SAMPLE_DAYS = [1, 2, 9, 99];

/** Every choice of Wochentage, by its bits. */
const ALL_CHOICES = Array.from({ length: 127 }, (_value, index) =>
    [0, 1, 2, 3, 4, 5, 6].filter(day => ((index + 1) >> day) & 1),
);

/** The words of the Stellmeldungen of the second part (ADR-0143 Nr. 4). */
const MELDUNGEN = [
    ...Object.values(CAUSES),
    'datetime_stellmeldung_wochentage_unlesbar',
    'datetime_stellmeldung_zeitzone_unbekannt',
    'datetime_stellmeldung_nicht_gespeichert',
    'datetime_stellmeldung_nicht_gesetzt',
];

/**
 * The texts of the Zeitraum the plan counts, as the widget measures them (`widgets/families/datetime/shared/textWidths`): the first part
 * of the Lagezeile of its Art, in parts where a value stands in it (the widest of each part counts), its second
 * part, the value of a field, the Stellmeldungen and the short name of a day on a Wochentag key. Durations count up to 99 days, the longest Abstand the
 * widget names in words.
 *
 * @param art - The Art; none for one this version does not know (its ends read as unlesbar).
 * @param settings - What the words are written by.
 * @returns The texts.
 */
export function periodMeasuredTexts(art: Art | undefined, settings: PeriodTextSettings): MeasuredTexts<PeriodTextName> {
    const { lang } = settings;
    const dates = (): string[] => SAMPLE_DATES.map(at => dateFormatOf(lang, 'UTC').format(at));
    const times = (): string[] => SAMPLE_TIMES.map(at => clockText(at, 'UTC', settings));
    /** The parts of a value of the Art. */
    const valueParts = (): string[][] => {
        if (art === 'tageszeiten') {
            return [times()];
        }
        return art === 'zeitpunkte' ? [dates(), [', '], times()] : [dates()];
    };
    /** The parts of the Wochentage added to Tageszeiten. */
    const daysParts = (): string[][] =>
        art === 'tageszeiten'
            ? [
                  [' · '],
                  [
                      ...new Set([
                          translate('datetime_wochentage_taeglich'),
                          ...ALL_CHOICES.map(days => weekdaysText(days, lang, settings.weekStart)),
                      ]),
                  ],
              ]
            : [];
    /** A template with the value of the Art in it, in parts. */
    const templated = (key: string, withDays: boolean): string[][] => {
        const [before, after] = aroundValue(key);
        return [[before], ...valueParts(), [after], ...(withDays ? daysParts() : [])];
    };
    const shorts = (): string[] => SAMPLE_SHORT.map(ms => shortDuration(ms, lang, 'up'));
    const days = (): string[] => SAMPLE_DAYS.map(count => daysText(count, lang));
    const fixed = PERIOD_FIXED_WIDTHS;
    return {
        lageFirstLaeuft: {
            texts: () => templated('datetime_lage_laeuft', true),
            font: PERIOD_DESIGN.lage,
            fixed: fixed.lageFirst,
        },
        lageFirstGeplant: {
            texts: () => templated('datetime_lage_geplant', true),
            font: PERIOD_DESIGN.lage,
            fixed: fixed.lageFirst,
        },
        lageFirstWords: {
            texts: () => [
                ...[
                    'datetime_lage_vorbei',
                    'datetime_lage_kein_tag',
                    'datetime_lage_aus',
                    'datetime_lage_ungueltig',
                ].map(key => translate(key)),
                '–',
                ...MELDUNGEN.map(key => translate(key)),
            ],
            font: PERIOD_DESIGN.lage,
            fixed: fixed.meldung,
        },
        secondEndete: {
            texts: () => templated('datetime_lage_endete', false),
            font: PERIOD_DESIGN.second,
            fixed: fixed.lageSecond,
        },
        secondWords: {
            texts: () => {
                const relative = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
                const aheads = [
                    ...shorts().map(short => translate('datetime_lage_in', short)),
                    ...SAMPLE_DAYS.map(count => relative.format(count, 'day')),
                ];
                const lengths = [...shorts(), ...days(), ...days().map(day => `${day} ${shorts().at(-1)}`)];
                return [
                    ...new Set([
                        ...[...shorts(), ...days()].map(left => translate('datetime_lage_noch', left)),
                        ...aheads.flatMap(ahead => lengths.map(length => `${ahead} · ${length}`)),
                        ...MELDUNGEN.map(key => translate(key)),
                    ]),
                ];
            },
            font: PERIOD_DESIGN.second,
            fixed: fixed.lageSecond,
        },
        value: { texts: valueParts, font: PERIOD_DESIGN.value, fixed: fixed.value },
        meldung: { texts: () => MELDUNGEN.map(key => translate(key)), font: PERIOD_DESIGN.value, fixed: fixed.meldung },
        // The short name of a day on a Wochentag key of the Stellfläche, in the pill's font.
        key: {
            texts: () => [0, 1, 2, 3, 4, 5, 6].map(day => weekdayName(day, lang, 'kurz')),
            font: PILL_DESIGN.font,
            sx: { fontWeight: 500 },
            fixed: 2.2,
        },
    };
}

/**
 * The widths the plan counts, from the measured ones.
 *
 * @param widths - The measured widths in em, by text.
 * @returns The widths of the plan.
 */
export const periodTextWidthsOf = (widths: Readonly<Record<PeriodTextName, number>>): PeriodTextWidths => ({
    lageFirst: Math.max(widths.lageFirstLaeuft, widths.lageFirstGeplant, widths.lageFirstWords),
    lageSecond: Math.max(widths.secondEndete, widths.secondWords),
    value: widths.value,
    meldung: widths.meldung,
});
