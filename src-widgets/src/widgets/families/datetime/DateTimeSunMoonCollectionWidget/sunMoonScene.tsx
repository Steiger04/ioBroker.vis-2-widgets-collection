/**
 * The Sonne & Mond at the widget seam: the family's scene ({@link module:testing/dateTimeScene}) with its class —
 * for every test of what it shows.
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/sunMoonScene
 */
// Before the class: it extends the host's base class.
import '@/testing/hostWidgetClass';

import DateTimeSunMoonCollectionWidget from './DateTimeSunMoonCollectionWidget';
import { mountDateTimeWidget, type DateTimeScene, type MountedDateTimeWidget } from '@/testing/dateTimeScene';

/**
 * Renders a Sonne & Mond.
 *
 * @param scene - What it is rendered from; the box holds everything by default.
 * @returns The widget.
 */
export function mountSunMoon(scene: DateTimeScene = {}): Promise<MountedDateTimeWidget> {
    return mountDateTimeWidget(DateTimeSunMoonCollectionWidget, scene);
}
