/**
 * The Sonne & Mond at the widget seam: the family's scene ({@link module:lib/testing/dateTimeScene}) with its class —
 * for every test of what it shows.
 *
 * @module lib/testing/sunMoonScene
 */
// Before the class: it extends the host's base class.
import './hostWidgetClass';

import DateTimeSunMoonCollectionWidget from '../../DateTimeSunMoonCollectionWidget/DateTimeSunMoonCollectionWidget';
import { mountDateTimeWidget, type DateTimeScene, type MountedDateTimeWidget } from './dateTimeScene';

/**
 * Renders a Sonne & Mond.
 *
 * @param scene - What it is rendered from; the box holds everything by default.
 * @returns The widget.
 */
export function mountSunMoon(scene: DateTimeScene = {}): Promise<MountedDateTimeWidget> {
    return mountDateTimeWidget(DateTimeSunMoonCollectionWidget, scene);
}
