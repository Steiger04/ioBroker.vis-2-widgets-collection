/**
 * The Kalender at the widget seam: the family's scene ({@link module:testing/dateTimeScene}) with its class — for
 * every test of what it shows.
 *
 * @module widgets/families/datetime/DateTimeCalendarCollectionWidget/calendarScene
 */
// Before the class: it extends the host's base class.
import '@/testing/hostWidgetClass';

import DateTimeCalendarCollectionWidget from './DateTimeCalendarCollectionWidget';
import { CALENDAR_TEXT_WIDTHS } from '@/testing/calendarTextWidths';
import { mountDateTimeWidget, type DateTimeScene, type MountedDateTimeWidget } from '@/testing/dateTimeScene';

/** What a Kalender is rendered from. */
export type CalendarScene = DateTimeScene;

/** A Kalender on the page. */
export type MountedCalendar = MountedDateTimeWidget;

/**
 * Renders a Kalender.
 *
 * @param scene - What it is rendered from; the box holds everything by default, and its texts are as wide as the
 *   browser measures them in German ({@link CALENDAR_TEXT_WIDTHS}), not the fixed widths that hold every language.
 * @returns The widget.
 */
export function mountCalendar(scene: CalendarScene = {}): Promise<MountedCalendar> {
    return mountDateTimeWidget(DateTimeCalendarCollectionWidget, { textWidths: CALENDAR_TEXT_WIDTHS, ...scene });
}
