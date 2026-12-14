/**
 * The Wecker at the widget seam: the family's scene ({@link module:testing/dateTimeScene}) with its class — for
 * every test of what it shows and writes.
 *
 * @module widgets/families/datetime/DateTimeAlarmCollectionWidget/alarmScene
 */
// Before the class: it extends the host's base class.
import '@/testing/hostWidgetClass';

import DateTimeAlarmCollectionWidget from './DateTimeAlarmCollectionWidget';
import { mountDateTimeWidget, type DateTimeScene, type MountedDateTimeWidget } from '@/testing/dateTimeScene';

/**
 * Renders a Wecker.
 *
 * @param scene - What it is rendered from; the box holds everything by default.
 * @returns The widget.
 */
export function mountAlarm(scene: DateTimeScene = {}): Promise<MountedDateTimeWidget> {
    return mountDateTimeWidget(DateTimeAlarmCollectionWidget, scene);
}
