/**
 * The Sonnendarstellungen of the Tagesblick: the measures of their drawings and the forms each takes.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/sunViews
 */
import type { DayViewSettings, SunForm } from './dayViewPart';

/**
 * The Tageskurve at Maßstab 1, in px: its height, large and small, the room the sun takes of it above and below the
 * line, the sun by day and at night with its rim and its light, the line where the sun has shone and all along, a
 * Jahresspur, and the light along the horizon.
 */
export const CURVE = {
    height: 76,
    small: 48,
    above: 8,
    below: 7,
    sun: 13,
    nightSun: 8,
    rim: 1.25,
    halo: 60,
    line: 2.6,
    thin: 1.6,
    track: 0.5,
    flare: { width: 110, height: 6 },
} as const;

/**
 * The Himmelsband at Maßstab 1, in px: its height with the Jetzt-Marke over it, large and small, how far the mark
 * reaches out, and the mark's edge.
 */
export const SKY_BAND = { height: 32, small: 30, reach: 3, edge: 2 } as const;

/**
 * The Horizont at Maßstab 1: its height, large and small, as the Tageskurve's, whose place it takes (ADR-0145 Nr. 3);
 * in px the sun disc, its glow, the moon and the rounding of its corners.
 */
export const HORIZON = {
    height: CURVE.height,
    small: CURVE.small,
    sun: 10,
    glow: 40,
    moon: 9,
    corner: 6,
} as const;

/** The name of a Sonnendarstellung. */
export type SunViewName = NonNullable<DayViewSettings['data']['sonnendarstellung']>;

/** What the plan knows of a Sonnendarstellung. */
interface SunView {
    /** The forms it takes in Voll and in Einfach, the fullest first. */
    readonly voll: readonly SunForm[];
    readonly einfach: readonly SunForm[];
    /** The height of its drawing at Maßstab 1, in px, large and small; 0 without one. */
    readonly drawing: number;
    readonly small: number;
    /** Whether it is the card that shows the sun: then the drawing is free sky, with nothing to see in it but the sun. */
    readonly onCard?: true;
}

/** In Voll everything stands but the free sky, in Einfach the drawing goes before the times. */
const DRAWN = { voll: ['drawing'], einfach: ['small', 'times'] } as const;

const SUN_VIEWS: Readonly<Record<SunViewName, SunView>> = {
    tageskurve: { ...DRAWN, drawing: CURVE.height, small: CURVE.small },
    himmelsband: { ...DRAWN, drawing: SKY_BAND.height, small: SKY_BAND.small },
    himmel: { voll: ['drawing', 'line'], einfach: ['times'], drawing: 64, small: 0, onCard: true },
    horizont: { ...DRAWN, drawing: HORIZON.height, small: HORIZON.small },
    keine: { voll: [], einfach: [], drawing: 0, small: 0 },
};

/**
 * The name of the Sonnendarstellung; without a place there is none.
 *
 * @param settings - The settings.
 * @param settings.data - The widget's data.
 * @param settings.hasPlace - Whether a Standort is set.
 * @returns The name.
 */
export const sunViewName = ({ data, hasPlace }: DayViewSettings): SunViewName =>
    hasPlace ? data.sonnendarstellung : 'keine';

/** The Sonnendarstellung. */
export const sunViewOf = (settings: DayViewSettings): SunView => SUN_VIEWS[sunViewName(settings)];
