/**
 * The room the Tageskurve needs in the Tagesblick.
 *
 * @module DateTimeDayViewCollectionWidget/curveNeed
 */
import type { PartNeed } from './dayViewPart';

/** The curve at Maßstab 1, in px: its height, the room the sun takes of it above and below the line, the sun and the line. */
export const CURVE = { height: 76, above: 8, below: 7, sun: 12, nightSun: 9, rim: 1.5, halo: 36, line: 2.5 } as const;

/** The room the curve needs; it is as wide as the column. */
export const curveNeed: PartNeed = (scale, { data, hasPlace, sunDrawn = true }) =>
    hasPlace && sunDrawn && (data.sonnendarstellung ?? 'tageskurve') === 'tageskurve'
        ? { width: 0, height: CURVE.height * scale }
        : undefined;
