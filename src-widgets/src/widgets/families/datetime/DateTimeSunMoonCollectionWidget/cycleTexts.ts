/**
 * The texts of the Darstellung Mondzyklus whose widths its plan counts with.
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/cycleTexts
 * @remarks
 * Counted with the widest of each, never with the moon of the day: the size never follows the sky. The phase name and
 * the time are those of the Darstellung Mond (`moonTexts`), measured once for both.
 */
import { longestDate } from '@/widgets/families/datetime/shared/dateFormat';
import { moonWord } from '@/widgets/families/datetime/shared/moonWords';
import type { MeasuredTexts } from '@/widgets/families/datetime/shared/textWidths';
import { dateFormatOf, type TimeAndDateSettings } from '@/widgets/families/datetime/shared/timeAndDate';
import { ageText } from './moonFacts';
import type { MoonText } from './moonTexts';
import { LINE_TEXT, NAME_TEXT } from './textStyles';

/**
 * The sizes of the texts at Maßstab 1, in px: the age above the arc, the phase name beside it, the name of a main phase
 * and its date and time.
 */
export const CYCLE_FONTS = { age: 15, name: 13, mainWord: 13, mainWhen: 12 } as const;

/** The line of every text of the Mondzyklus, in em. */
export const CYCLE_LINE = 1.3;

/** The gap between the date and the time of a main phase, in em. */
export const WHEN_GAP = 0.5;

/** The widths the Darstellung Mondzyklus consists of beyond those of the Darstellung Mond. */
export type CycleText = 'cycleAge' | 'mainWord' | 'mainDate';

/** Every width the Mondzyklus counts with. */
export type CycleWidthName = CycleText | Extract<MoonText, 'name' | 'time'>;

/**
 * The texts of the Darstellung Mondzyklus.
 *
 * @param settings - What the widget writes by.
 * @returns The texts by name.
 */
export const cycleTexts = (settings: TimeAndDateSettings): MeasuredTexts<CycleText> => ({
    // The widest: the last day of the cycle.
    cycleAge: { texts: () => [ageText(29.4, settings.lang)], font: CYCLE_FONTS.age, sx: NAME_TEXT, fixed: 8 },
    mainWord: {
        texts: () => (['new', 'firstQuarter', 'full', 'lastQuarter'] as const).map(moonWord),
        font: CYCLE_FONTS.mainWord,
        sx: NAME_TEXT,
        fixed: 8.5,
    },
    // Short where the format has a short form: four of them stand in two columns.
    mainDate: {
        texts: () => longestDate(dateFormatOf(settings, true)),
        font: CYCLE_FONTS.mainWhen,
        sx: LINE_TEXT,
        fixed: 9,
    },
});
