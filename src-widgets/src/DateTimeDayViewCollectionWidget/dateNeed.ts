/**
 * The room the date needs in the Tagesblick: one line, the date and the calendar week.
 *
 * @module DateTimeDayViewCollectionWidget/dateNeed
 * @remarks
 * Counted with the longest date of the format, not with the day it is: form and size never follow the day.
 */
import { longestDate, type DateFormat } from '../lib/datetime/dateFormat';
import type { MeasuredTexts } from '../lib/datetime/textWidths';
import { translate } from '../lib/translate';

import { LINE_TEXT, type DayViewInput, type DayViewSettings, type PartNeed, type PartProps } from './dayViewPart';

/** The line at Maßstab 1, in px: the sizes of the date and the week, the gap between them. */
export const DATE_LINE = { date: 15, week: 12, gap: 12 } as const;

/** The sign at the end of the line, the moon or the open symbol: its size and the gap before it, in em of the week. */
const SIGN = { size: 1.2, gap: 0.5 } as const;

/** How the sign stands in the line. */
export const SIGN_STYLE = {
    width: `${SIGN.size}em`,
    height: `${SIGN.size}em`,
    ml: `${SIGN.gap}em`,
    verticalAlign: '-0.2em',
} as const;

/** The height of the line in em of the date. */
export const DATE_HEIGHT = 1.3;

/** The widths the line consists of. */
export type DateText = 'date' | 'dateShort' | 'week';

/** The width of a short date while nothing is measured, in em. */
const SHORT_DATE = 9.6;

/** The settings with a pattern no longer than a short date; another format stays as it is. */
export const withShortPattern = (input: DayViewInput): DayViewInput =>
    input.data.datumsformat === 'muster'
        ? { ...input, textWidths: { ...input.textWidths, date: Math.min(input.textWidths.date, SHORT_DATE) } }
        : input;

/** How the line writes its date. */
export const dateFormatOf = ({ data, lang, systemDate }: DayViewSettings, short = false): DateFormat => ({
    lang,
    name: data.datumsformat,
    pattern: data.datumsmuster,
    system: systemDate,
    short,
});

/** How the line writes its week. */
export const weekText = (week: number | string): string => translate('datetime_kw', String(week));

/**
 * The texts the width of the line consists of.
 *
 * @param settings - The settings.
 * @returns The texts.
 */
export const dateTexts = (settings: DayViewSettings): MeasuredTexts<DateText> => ({
    date: { texts: () => longestDate(dateFormatOf(settings)), font: DATE_LINE.date, sx: LINE_TEXT, fixed: 18 },
    dateShort: {
        texts: () => longestDate(dateFormatOf(settings, true)),
        font: DATE_LINE.date,
        sx: LINE_TEXT,
        fixed: SHORT_DATE,
    },
    week: {
        texts: () => [...'0123456789'].map(digit => weekText(digit + digit)),
        font: DATE_LINE.week,
        sx: LINE_TEXT,
        fixed: 5,
    },
});

/** Whether the week stands below the date. */
export const isWeekBelow = ({ shown: { week, dateLines }, stacked }: PartProps): boolean =>
    week && (stacked || !!dateLines);

/** The room the date needs, with the week and the moon or the open symbol it shows. */
export const dateNeed: PartNeed = part => {
    const { scale, shown, input } = part;
    const { date, dateLines = 1, week, moon, open } = shown;
    const { textWidths } = input;
    if (!date) {
        return undefined;
    }
    // A line ends with a word: while none is longer than half of it, they all hold at least this much.
    const width = (textWidths[date === 'long' ? 'date' : 'dateShort'] * DATE_LINE.date * 2) / (dateLines + 1);
    const aside = ((week ? textWidths.week : 0) + (moon || open ? SIGN.gap + SIGN.size : 0)) * DATE_LINE.week;
    const isStacked = isWeekBelow(part);
    return {
        width: scale * (isStacked ? Math.max(width, aside) : width + (aside && DATE_LINE.gap + aside)),
        height: scale * DATE_HEIGHT * (dateLines * DATE_LINE.date + (isStacked ? DATE_LINE.week : 0)),
    };
};
