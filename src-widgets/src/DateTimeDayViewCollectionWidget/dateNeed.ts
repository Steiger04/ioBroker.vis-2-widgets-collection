/**
 * The room the date needs in the Tagesblick: one line, the date and the calendar week.
 *
 * @module DateTimeDayViewCollectionWidget/dateNeed
 * @remarks
 * Counted with the longest date of the format, not with the day it is: form and size never follow the day.
 */
import { hasShortForm, longestDate, type DateFormat } from '../lib/datetime/dateFormat';
import type { MeasuredTexts } from '../lib/datetime/textWidths';
import { translate } from '../lib/translate';

import type { DayViewInput, DayViewSettings, PartNeed } from './dayViewPart';

/** The line at Maßstab 1, in px: the sizes of the date and the week, the gap between them. */
export const DATE_LINE = { date: 15, week: 12, gap: 12 } as const;

/** The height of the line in em of the date. */
export const DATE_HEIGHT = 1.3;

/** What the texts of the line are drawn in. */
export const DATE_TEXT = { fontWeight: 'fontWeightRegular', fontVariantNumeric: 'tabular-nums' } as const;

/** The widths the line consists of. */
export type DateText = 'date' | 'dateShort' | 'week';

/** Whether the line shows the date at all, and the week beside it. */
export const showsDate = ({ data }: DayViewSettings): boolean => data.datumZeigen !== false;
export const showsWeek = ({ data }: DayViewSettings): boolean => data.kalenderwocheZeigen !== false;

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
    date: { texts: longestDate(dateFormatOf(settings)), font: DATE_LINE.date, sx: DATE_TEXT, fixed: 18 },
    dateShort: { texts: longestDate(dateFormatOf(settings, true)), font: DATE_LINE.date, sx: DATE_TEXT, fixed: 9.6 },
    week: {
        // Read when it is drawn: there are no translations yet while the widget types load.
        get texts() {
            return [...'0123456789'].map(digit => weekText(digit + digit));
        },
        font: DATE_LINE.week,
        sx: DATE_TEXT,
        fixed: 5,
    },
});

/**
 * The forms the date may take, the one that says most first.
 *
 * @param input - The settings and the widths of the texts.
 * @returns The input of each form.
 */
export const dateForms = (input: DayViewInput): DayViewInput[] =>
    hasShortForm(input.data.datumsformat) ? [input, { ...input, shortDate: true }] : [input];

/** The room the line needs. */
export const dateNeed: PartNeed = (scale, input) => {
    if (!showsDate(input)) {
        return undefined;
    }
    const { date, dateShort, week } = input.textWidths;
    const width = (input.shortDate ? dateShort : date) * DATE_LINE.date;
    return {
        width: scale * (width + (showsWeek(input) ? DATE_LINE.gap + week * DATE_LINE.week : 0)),
        height: scale * DATE_HEIGHT * DATE_LINE.date,
    };
};
