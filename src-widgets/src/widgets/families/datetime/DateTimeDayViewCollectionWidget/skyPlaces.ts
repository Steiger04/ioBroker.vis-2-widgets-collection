/**
 * Where the sun and the stars stand on the „Himmel im Hintergrund“: only where no text does.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/skyPlaces
 * @remarks
 * The plan tells where the lines may write and which room it keeps for the sun (`DayViewPlan`), counted like its
 * sizes with the longest texts, so nothing here moves with what the day holds. What finds no room is left out. Pure.
 */
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';
import type { Area } from './dayViewPart';
import type { DayViewPlan } from './dayViewPlan';

/** The sun with its glow, the largest star and the least gap between a star and a text, at Maßstab 1 in px. */
const SIZE = { sun: 52, star: 3, gap: 4 } as const;

/** How many stars there are at the most while nothing is in their way, and the sky each has at Maßstab 1 in px². */
const STARS = { most: 36, sky: 1500 } as const;

/** The height of the sun at which it stands at the top, in degrees: about a summer noon in the middle of Europe. */
const HIGHEST = 60;

const meet = (one: Area, other: Area): boolean =>
    one.left < other.left + other.width &&
    other.left < one.left + one.width &&
    one.top < other.top + other.height &&
    other.top < one.top + one.height;

/** Every stretch between two of the places, each a place and a length. */
const stretches = (places: readonly number[], least: number): [number, number][] =>
    places.flatMap(from => places.filter(to => to - from >= least).map((to): [number, number] => [from, to - from]));

/** The largest area of a box without a text, at least a square of a size; high up counts for more. */
function largestFree(box: MeasuredBox, texts: readonly Area[], least: number): Area | undefined {
    const across = [0, box.width, ...texts.flatMap(text => [text.left, text.left + text.width])];
    const down = [0, box.height, ...texts.flatMap(text => [text.top, text.top + text.height])];
    const within = (places: number[], end: number): number[] => places.filter(place => place >= 0 && place <= end);
    const worth = ({ top, width, height }: Area): number => width * height * (2 * box.height - top);
    let largest: Area | undefined;
    for (const [left, width] of stretches(within(across, box.width), least)) {
        for (const [top, height] of stretches(within(down, box.height), least)) {
            const area = { left, top, width, height };
            if (worth(area) > (largest ? worth(largest) : 0) && !texts.some(text => meet(area, text))) {
                largest = area;
            }
        }
    }
    return largest;
}

/** Where the sun is. */
export interface SunOnSky {
    /** The part of the day that has passed, 0..1: the sun goes from left to right. */
    readonly passed: number;
    /** Its height in degrees. */
    readonly height: number;
}

/**
 * The room the sun takes with its glow.
 *
 * @param box - The box of the arrangement.
 * @param plan - The plan.
 * @param plan.texts - Where its lines may write.
 * @param plan.scale - The Maßstab.
 * @param plan.sky - The room kept for the sun.
 * @param sun - Where the sun is.
 * @param sun.passed - The part of the day that has passed.
 * @param sun.height - Its height in degrees.
 * @returns A square in the room kept for it, else in the largest free part of the sky; nothing where none holds it.
 */
export function discOn(
    box: MeasuredBox,
    { texts, scale, sky: kept }: Pick<DayViewPlan, 'texts' | 'scale' | 'sky'>,
    { passed, height }: SunOnSky,
): Area | undefined {
    const size = SIZE.sun * scale;
    const sky = kept ?? largestFree(box, texts, size);
    const up = Math.min(1, Math.max(0, height / HIGHEST));
    return (
        sky && {
            left: sky.left + passed * (sky.width - size),
            top: sky.top + (1 - up) * (sky.height - size),
            width: size,
            height: size,
        }
    );
}

/** A number between 0 and 1 for each star; the steps spread them evenly without a pattern. */
const scattered = (star: number, step: number): number => (0.5 + star * step) % 1;

/**
 * The stars.
 *
 * @param box - The box of the arrangement.
 * @param texts - Where its lines may write.
 * @param scale - The Maßstab.
 * @returns A square each; always the same ones in a box.
 */
export function starsOn(box: MeasuredBox, texts: readonly Area[], scale: number): Area[] {
    const gap = SIZE.gap * scale;
    const length = Math.min(STARS.most, Math.ceil((box.width * box.height) / (STARS.sky * scale ** 2)));
    return Array.from({ length }, (_, star): Area => {
        // Whole pixels: less than that and they are not round.
        const size = Math.max(1, Math.round(SIZE.star * scale * (star % 3 ? 0.6 : 1)));
        return {
            left: Math.floor(scattered(star, 0.7549) * (box.width - size)),
            top: Math.floor(scattered(star, 0.5698) * (box.height - size)),
            width: size,
            height: size,
        };
    }).filter(
        ({ left, top, width, height }) =>
            !texts.some(text =>
                meet({ left: left - gap, top: top - gap, width: width + 2 * gap, height: height + 2 * gap }, text),
            ),
    );
}
