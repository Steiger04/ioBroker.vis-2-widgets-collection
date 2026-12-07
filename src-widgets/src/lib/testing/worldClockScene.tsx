/**
 * The Weltzeit at the widget seam: the family's scene ({@link module:lib/testing/dateTimeScene}) with its class —
 * for every test of what it shows.
 *
 * @module lib/testing/worldClockScene
 */
// Before the class: it extends the host's base class.
import './hostWidgetClass';

import DateTimeWorldClockCollectionWidget from '../../DateTimeWorldClockCollectionWidget/DateTimeWorldClockCollectionWidget';
import { mountDateTimeWidget, type DateTimeScene, type MountedDateTimeWidget } from './dateTimeScene';

/**
 * Renders a Weltzeit.
 *
 * @param scene - What it is rendered from; the box holds everything by default.
 * @returns The widget.
 */
export function mountWorldClock(scene: DateTimeScene = {}): Promise<MountedDateTimeWidget> {
    return mountDateTimeWidget(DateTimeWorldClockCollectionWidget, scene);
}
