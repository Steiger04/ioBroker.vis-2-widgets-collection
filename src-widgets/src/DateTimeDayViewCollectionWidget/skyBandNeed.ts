/**
 * The room the Himmelsband needs in the Tagesblick.
 *
 * @module DateTimeDayViewCollectionWidget/skyBandNeed
 */
import type { PartNeed } from './dayViewPart';

/** The height of the band and of the Jetzt-Marke over it, and the mark's core and edge, at Maßstab 1 in px. */
export const SKY_BAND = { band: 20, mark: 32, core: 3, edge: 2 } as const;

/** The room of the band with its mark; it is as wide as the column. */
export const skyBandNeed: PartNeed = (scale, { data, hasPlace, sunDrawn = true }) =>
    hasPlace && sunDrawn && data.sonnendarstellung === 'himmelsband'
        ? { width: 0, height: SKY_BAND.mark * scale }
        : undefined;
