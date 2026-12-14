/**
 * The Tagesblick at the widget seam: the family's scene ({@link module:testing/dateTimeScene}) with its class —
 * for every test of what it shows.
 *
 * @module testing/dayViewScene
 */
// Before the class: it extends the host's base class.
import './hostWidgetClass';

import DateTimeDayViewCollectionWidget from '@/widgets/families/datetime/DateTimeDayViewCollectionWidget/DateTimeDayViewCollectionWidget';
import { mountDateTimeWidget, type DateTimeScene, type MountedDateTimeWidget } from './dateTimeScene';

/** What a Tagesblick is rendered from. */
export type DayViewScene = DateTimeScene;

/** A Tagesblick on the page. */
export type MountedDayView = MountedDateTimeWidget;

/**
 * Renders a Tagesblick.
 *
 * @param scene - What it is rendered from; the box holds everything by default.
 * @returns The widget.
 */
export function mountDayView(scene: DayViewScene = {}): Promise<MountedDayView> {
    return mountDateTimeWidget(DateTimeDayViewCollectionWidget, scene);
}
