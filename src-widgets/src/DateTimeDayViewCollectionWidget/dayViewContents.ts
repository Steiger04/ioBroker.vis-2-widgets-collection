/**
 * What the Tagesblick shows: everything that is set up, and what is left of it where there is little room.
 *
 * @module DateTimeDayViewCollectionWidget/dayViewContents
 * @remarks
 * The order in which things go (ADR-0122) stands here alone: the moon, the holiday, the appointments down to one,
 * then the line of the sun's times and the week — there Voll ends —, the small drawing of the sun, its times, the
 * last line of the list, the date. Pure.
 */
import { hasShortForm } from '../lib/datetime/dateFormat';
import type { SizeStage } from '../lib/widgetFamily/stageRule';
import { appointmentCount } from './appointmentsNeed';
import type { Content, DayViewSettings } from './dayViewPart';
import { sunForms } from './sunNeed';

/** The time of day alone. */
export const TIME_ALONE: Content = { week: false, moon: false, lines: 0 };

/**
 * Everything that is set up.
 *
 * @param settings - The settings.
 * @returns The content.
 */
export function everythingOf(settings: DayViewSettings): Content {
    const { data, hasHoliday } = settings;
    const hasDate = data.datumZeigen !== false;
    return {
        date: hasDate ? 'long' : undefined,
        week: hasDate && data.kalenderwocheZeigen !== false,
        moon: hasDate && data.mondZeigen !== false,
        sun: sunForms(settings).voll[0],
        lines: appointmentCount(settings) + (hasHoliday ? 1 : 0),
    };
}

/**
 * What each stage may show, the fullest first. Where the holiday and the appointments share too few lines the
 * list leaves out the last.
 *
 * @param everything - What is set up and has room in the width.
 * @param settings - The settings.
 * @returns The contents of each stage.
 */
export function contentsOf(everything: Content, settings: DayViewSettings): Record<SizeStage, Content[]> {
    const forms = everything.sun ? sunForms(settings) : { voll: [], einfach: [] };
    const lists = Array.from({ length: Math.max(1, everything.lines) }, (_line, gone) => everything.lines - gone);
    const einfach: Content = {
        ...everything,
        week: false,
        moon: false,
        sun: undefined,
        lines: Math.min(1, everything.lines),
    };
    return {
        voll: [
            ...forms.voll.slice(0, -1).map((sun): Content => ({ ...everything, sun })),
            ...lists.map((lines): Content => ({ ...everything, sun: forms.voll.at(-1), lines })),
        ],
        einfach: [...forms.einfach.map((sun): Content => ({ ...einfach, sun })), einfach, { ...einfach, lines: 0 }],
        mini: [TIME_ALONE],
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
