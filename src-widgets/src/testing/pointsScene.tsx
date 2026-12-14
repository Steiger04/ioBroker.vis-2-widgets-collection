/**
 * The Zeitpunkte at the widget seam: the family's scene ({@link module:testing/dateTimeScene}) with their class —
 * for every test of what they show.
 *
 * @module testing/pointsScene
 */
// Before the class: it extends the host's base class.
import './hostWidgetClass';

import DateTimePointsCollectionWidget from '@/widgets/families/datetime/DateTimePointsCollectionWidget/DateTimePointsCollectionWidget';
import { mountDateTimeWidget, type DateTimeScene, type MountedDateTimeWidget } from './dateTimeScene';

/**
 * Renders a Zeitpunkte widget.
 *
 * @param scene - What it is rendered from; the box holds everything by default.
 * @returns The widget.
 */
export function mountPoints(scene: DateTimeScene = {}): Promise<MountedDateTimeWidget> {
    return mountDateTimeWidget(DateTimePointsCollectionWidget, scene);
}
