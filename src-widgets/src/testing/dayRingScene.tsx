/**
 * The Tagesring at the widget seam: the family's scene ({@link module:testing/dateTimeScene}) with its class —
 * for every test of what it shows.
 *
 * @module testing/dayRingScene
 */
// Before the class: it extends the host's base class.
import './hostWidgetClass';

import DateTimeDayRingCollectionWidget from '@/widgets/families/datetime/DateTimeDayRingCollectionWidget/DateTimeDayRingCollectionWidget';
import { mountDateTimeWidget, type DateTimeScene, type MountedDateTimeWidget } from './dateTimeScene';

/**
 * Renders a Tagesring.
 *
 * @param scene - What it is rendered from; the box holds everything by default.
 * @returns The widget.
 */
export function mountDayRing(scene: DateTimeScene = {}): Promise<MountedDateTimeWidget> {
    return mountDateTimeWidget(DateTimeDayRingCollectionWidget, scene);
}
