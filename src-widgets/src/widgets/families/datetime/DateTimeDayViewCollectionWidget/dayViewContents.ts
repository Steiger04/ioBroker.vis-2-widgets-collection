/**
 * What the Tagesblick shows: everything that is set up, and what is left of it where there is little room.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/dayViewContents
 * @remarks
 * The order in which things go (ADR-0122) stands here alone: the moon, the holiday, the appointments down to one,
 * then the line of the sun's times and the week — there Voll ends —, the small drawing of the sun, its times, the
 * last line of the list, the date. In the tile the date goes before the seconds. Pure.
 */
import { hasShortForm } from '@/widgets/families/datetime/shared/dateFormat';
import type { SizeStage } from '@/widgets/families/shared/stageRule';
import { appointmentCount } from './appointmentsNeed';
import type { Content, DayViewSettings } from './dayViewPart';
import { sunViewOf } from './sunViews';

/** Hours and minutes alone, as the tile shows them. */
export const TIME_ALONE: Content = { seconds: false, week: false, moon: false, lines: 0, tile: true };

/**
 * Everything that is set up.
 *
 * @param settings - The settings.
 * @returns The content.
 */
export function everythingOf(settings: DayViewSettings): Content {
    const { data, hasHoliday } = settings;
    const hasDate = data.datumZeigen;
    return {
        seconds: data.sekundenZeigen,
        date: hasDate ? 'long' : undefined,
        week: hasDate && data.kalenderwocheZeigen,
        moon: hasDate && data.mondZeigen,
        sun: sunViewOf(settings).voll[0],
        lines: appointmentCount(settings) + (hasHoliday ? 1 : 0),
    };
}

/**
 * The contents that leave nothing out, the one with free sky for the sun first.
 *
 * @param everything - What is set up.
 * @param settings - The settings.
 * @returns The contents.
 */
export const wholeOf = (everything: Content, settings: DayViewSettings): Content[] =>
    everything.sun ? sunViewOf(settings).voll.map((sun): Content => ({ ...everything, sun })) : [everything];

/**
 * What each stage may show, the fullest first. Where the holiday and the appointments share too few lines the
 * list leaves out the last.
 *
 * @param everything - What is set up and has room in the width.
 * @param settings - The settings.
 * @returns The contents of each stage.
 */
export function contentsOf(everything: Content, settings: DayViewSettings): Record<SizeStage, Content[]> {
    const forms = everything.sun ? sunViewOf(settings).einfach : [];
    const whole = wholeOf(everything, settings);
    const lists = Array.from(
        { length: Math.max(0, everything.lines - 1) },
        (_line, gone) => everything.lines - 1 - gone,
    );
    const einfach: Content = {
        ...everything,
        week: false,
        moon: false,
        sun: undefined,
        lines: Math.min(1, everything.lines),
    };
    return {
        voll: [...whole, ...lists.map((lines): Content => ({ ...everything, sun: whole.at(-1)?.sun, lines }))],
        einfach: [...forms.map((sun): Content => ({ ...einfach, sun })), einfach, { ...einfach, lines: 0 }],
        mini: [everything, { ...everything, date: undefined }, { ...everything, seconds: false }, TIME_ALONE].map(
            ({ seconds, date }): Content => ({ ...TIME_ALONE, seconds, date }),
        ),
    };
}

/**
 * The forms a content may take: the date is shortened before anything goes.
 *
 * @param content - The content.
 * @param settings - The settings.
 * @param settings.data - The widget's data.
 * @returns The content in each form, the one that says most first.
 */
export const formsOf = (content: Content, { data }: DayViewSettings): Content[] =>
    content.date && hasShortForm(data.datumsformat) ? [content, { ...content, date: 'short' }] : [content];

/**
 * The forms a content may take in the dialog, where nothing goes: a date too wide for it is broken into lines.
 *
 * @param content - The content.
 * @param settings - The settings.
 * @returns The content in each form, the best first.
 */
export const dialogFormsOf = (content: Content, settings: DayViewSettings): Content[] => [
    ...formsOf(content, settings),
    ...(content.date ? [1, 2, 3, 4, 5, 6].map(dateLines => ({ ...content, dateLines })) : []),
];
