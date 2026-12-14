/**
 * The plan of the clock face: how long and how strong its ticks and hands are in a box, which numerals and ticks it
 * shows, how large its small date is and in which stage it stands.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/dialPlan
 * @remarks
 * One arrangement, in the middle of the box: the face is as large as the smaller side. Every measure belongs to a
 * face of 240 px (Maßstab 1) and grows with it; in a small face the lines keep their least widths — hands 3, 2 and
 * 1 px, hour ticks 2 px, minute ticks 1 px — so no line is thinner than 1 px. What has no room goes in the order of the
 * spec: the numerals from all twelve to four to none (a numeral stands from 11 px on), then the 48 minute ticks (once
 * they stand closer than 3 px), then the date, its short form first (the end of Voll). Where two compete for room the
 * earlier one gives way: the numerals never stand where they take the date its fuller form, and the minute ticks
 * never go before the numerals. A part that frees no room for another does not go for it: the minute ticks take
 * nothing from the date. Hands, the twelve hour ticks, the centre and the second hand set up never go. Counted with
 * the longest date of the settings, never with the day it is. Pure; all sizes in px.
 */
import type { MeasuredBox, SizeRule, SizeStage } from '@/widgets/families/shared/stageRule';
import { dialLeftOutOf, isWorthDialog, type RingLeftOut } from './dayRingLeftOut';
import type { DateForm, DayRingInput } from './dayRingPlan';
import { TEXT_LINE } from './dayRingTexts';

/** The diameter the measures at Maßstab 1 belong to, in px. */
const DIAL_DESIGN = 240;

/** The least size of the date, in px. */
const LEAST_TEXT = 11;

/**
 * The measures of the face at Maßstab 1, in px: the room between the edge of the box and the ticks, the length and
 * width of an hour tick and of a minute tick, the width of the hands, the radius of the centre, the size of the
 * numerals and of the date, the gap between ticks, numerals and date, and the least gap between two minute ticks.
 */
export const DIAL = {
    inset: 2,
    hourTick: { length: 13, width: 3 },
    minuteTick: { length: 6, width: 1 },
    hand: { hour: 7, minute: 5, second: 1.25 },
    centre: 5.5,
    numerals: 20,
    date: 13,
    gap: 6,
    minuteGap: 3,
} as const;

/** The least widths of the lines, in px. */
const LEAST = { hourTick: 2, minuteTick: 1, hour: 3, minute: 2, second: 1 } as const;

/**
 * The least diameter of the face: below it an hour tick, at its least width, would be less than twice as long as
 * wide and read as a dot. Smaller faces are the tile (Mini).
 */
export const DIAL_LEAST = (DIAL_DESIGN * 2 * LEAST.hourTick) / 14;

/** How far each hand reaches from the centre, and the second hand behind it, in shares of the face's radius. */
const REACH = { hour: 0.5, minute: 0.8, second: 0.86, tail: 0.18 } as const;

/** Where the middle of the date stands below the centre, in shares of the face's radius: above the 5 and the 7. */
const DATE_AT = 0.36;

/** Half the width of a digit of a numeral, and half the height of its digits, in em. */
const NUMERAL_DIGIT = 0.32;
const NUMERAL_CAP = 0.36;

/** The numerals of the face: none, 12, 3, 6 and 9, or all twelve. */
export type DialNumerals = 'keine' | 'vier' | 'alle';

/** The numerals each choice shows. */
export const DIAL_NUMERALS: Readonly<Record<DialNumerals, readonly number[]>> = {
    keine: [],
    vier: [12, 3, 6, 9],
    alle: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
};

/** What each choice of numerals gives way to, the fullest first. */
const NUMERALS_DOWN: Readonly<Record<DialNumerals, readonly DialNumerals[]>> = {
    alle: ['alle', 'vier', 'keine'],
    vier: ['vier', 'keine'],
    keine: ['keine'],
};

/** A line of the face: how long and how strong it is. */
export interface DialLine {
    readonly length: number;
    readonly width: number;
}

/** The face in a box. */
export interface DialPlan {
    /** The stage of what it shows: Voll while the date stands, Mini below the least diameter. */
    readonly stage: SizeStage;
    readonly diameter: number;
    /** The Maßstab: the diameter against that of the design. */
    readonly scale: number;
    /** The room between the edge of the face and the outer end of the ticks. */
    readonly inset: number;
    /** The twelve hour ticks, and the 48 minute ticks while they have room. */
    readonly ticks: { readonly hour: DialLine; readonly minute?: DialLine };
    readonly hands: {
        readonly hour: DialLine;
        readonly minute: DialLine;
        readonly second: DialLine & { readonly tail: number };
    };
    /** The radius of the centre. */
    readonly centre: number;
    /** The numerals: which, their size and the radius their middles stand on. */
    readonly numerals: { readonly shown: DialNumerals; readonly font: number; readonly radius: number };
    /** The date: its form, its size and how far its middle stands below the centre. */
    readonly date: { readonly form: DateForm; readonly font: number; readonly at: number };
    /** What is set up and has no room: only the date can be. */
    readonly leftOut: RingLeftOut;
    /** Whether there is more to see than it shows: then a tap opens the rest. */
    readonly opens: boolean;
}

/**
 * Which numerals a widget shows: an unknown stored value reads as `vier`, the default.
 *
 * @param stored - The stored `ziffern`.
 * @returns The numerals.
 */
export const dialNumeralsOf = (stored: unknown): DialNumerals =>
    stored === 'keine' || stored === 'alle' ? stored : 'vier';

/** A width of a line at a Maßstab, never below its least. */
const lineWidth = (width: number, least: number, scale: number): number => Math.max(least, width * scale);

/**
 * The face in a box.
 *
 * @param box - The box the face stands in.
 * @param input - The settings and the widths.
 * @param stage - The stage it is drawn in: Einfach (also by `ansicht`) and the tile leave the date out.
 * @returns The plan.
 */
export function dialPlan(box: MeasuredBox, input: DayRingInput, stage?: SizeStage): DialPlan {
    const diameter = Math.max(0, Math.min(box.width, box.height));
    const scale = diameter / DIAL_DESIGN;
    const radius = diameter / 2;
    const inset = DIAL.inset * scale;
    const gap = DIAL.gap * scale;
    const hourTick = {
        length: DIAL.hourTick.length * scale,
        width: lineWidth(DIAL.hourTick.width, LEAST.hourTick, scale),
    };
    const minuteTick = {
        length: DIAL.minuteTick.length * scale,
        width: lineWidth(DIAL.minuteTick.width, LEAST.minuteTick, scale),
    };
    const inner = radius - inset - hourTick.length - gap;
    // A numeral stands from 11 px on: below the design's size it keeps 11 px as long as it has room.
    const numeralFont = Math.max(LEAST_TEXT, DIAL.numerals * scale);
    const numeralHalf = (numeralFont * TEXT_LINE) / 2;
    const numeralRadius = inner - numeralHalf;
    const dateAt = DATE_AT * radius;
    const isTile = stage === 'mini' || (stage === undefined && diameter < DIAL_LEAST);
    const hasDate = input.data.datumZeigen && stage !== 'einfach' && !isTile;

    /** Half the width of a numeral. */
    const halfWidthOf = (numeral: number): number => NUMERAL_DIGIT * numeralFont * String(numeral).length;
    /** Where the middle of a numeral stands from the centre. */
    const placeOf = (numeral: number): { x: number; y: number } => {
        const angle = (numeral * Math.PI) / 6;
        return { x: numeralRadius * Math.sin(angle), y: -numeralRadius * Math.cos(angle) };
    };
    /** Whether the numerals stand clear of each other: the digits of two neighbours apart in width or in height. */
    const numeralsFit = (numerals: DialNumerals): boolean => {
        const shown = DIAL_NUMERALS[numerals];
        if (shown.length === 0) {
            return true;
        }
        if (numeralRadius <= numeralHalf) {
            return false;
        }
        return shown.every((numeral, index) => {
            const next = shown[(index + 1) % shown.length];
            const [one, other] = [placeOf(numeral), placeOf(next)];
            return (
                Math.abs(one.x - other.x) - halfWidthOf(numeral) - halfWidthOf(next) >= gap ||
                Math.abs(one.y - other.y) - 2 * NUMERAL_CAP * numeralFont >= gap
            );
        });
    };
    // The gap between two minute ticks where they begin, at the edge.
    const minuteGap = (2 * Math.PI * (radius - inset)) / 60 - minuteTick.width;

    /** How wide a date may be at a size: inside the ticks, beside the numerals of its height. */
    const roomAt = (font: number, numerals: DialNumerals): number => {
        const half = (font * TEXT_LINE) / 2;
        const farthest = dateAt + half;
        let side = farthest < inner ? Math.sqrt(inner ** 2 - farthest ** 2) : 0;
        for (const numeral of DIAL_NUMERALS[numerals]) {
            const { x, y } = placeOf(numeral);
            if (Math.abs(y - dateAt) < numeralHalf + half + gap) {
                side = Math.min(side, Math.abs(x) - halfWidthOf(numeral) - gap);
            }
        }
        return 2 * Math.max(0, side);
    };
    // As large as the design asks, smaller where its line has no room, never below 11 px.
    const designed = Math.max(LEAST_TEXT, DIAL.date * scale);
    const emOf = (form: DateForm): number => (form === 'long' ? input.textWidths.date : input.textWidths.dateShort);
    const largest = (form: DateForm, numerals: DialNumerals): number =>
        Math.min(designed, roomAt(designed, numerals) / emOf(form));
    const fits = (form: DateForm, numerals: DialNumerals): boolean => !form || largest(form, numerals) >= LEAST_TEXT;
    // The fullest date there is room for once every numeral has given way; the numerals give way to it first.
    const form: DateForm = !hasDate ? false : fits('long', 'keine') ? 'long' : fits('short', 'keine') ? 'short' : false;
    // The numerals as set, giving way one step after the other, all with the minute ticks; then without them.
    const tries = [
        ...NUMERALS_DOWN[dialNumeralsOf(input.data.ziffern)].map(numerals => ({ numerals, minutes: true })),
        { numerals: 'keine' as const, minutes: false },
    ];
    const { numerals, minutes } = tries.find(
        ({ numerals: shown, minutes: withMinutes }) =>
            numeralsFit(shown) && (!withMinutes || minuteGap >= DIAL.minuteGap) && fits(form, shown),
    ) as (typeof tries)[number];
    const hourHand = lineWidth(DIAL.hand.hour, LEAST.hour, scale);
    const leftOut = dialLeftOutOf(form, input);

    return {
        stage: stage ?? (isTile ? 'mini' : input.data.datumZeigen && !form ? 'einfach' : 'voll'),
        diameter,
        scale,
        inset,
        ticks: { hour: hourTick, ...(minutes && { minute: minuteTick }) },
        hands: {
            hour: { length: REACH.hour * radius, width: hourHand },
            minute: { length: REACH.minute * radius, width: lineWidth(DIAL.hand.minute, LEAST.minute, scale) },
            second: {
                length: REACH.second * radius,
                width: lineWidth(DIAL.hand.second, LEAST.second, scale),
                tail: REACH.tail * radius,
            },
        },
        // It covers the hour hand also at its least width.
        centre: Math.max(DIAL.centre * scale, 0.75 * hourHand),
        numerals: { shown: numerals, font: numeralFont, radius: numeralRadius },
        date: { form, font: form ? largest(form, numerals) : designed, at: dateAt },
        leftOut,
        opens: isWorthDialog(leftOut),
    };
}

/**
 * The stage of the face in a box: Voll while the date stands (or none is set up), Einfach without it, the tile below
 * its least diameter.
 *
 * @param box - The box.
 * @param input - The settings and the widths.
 * @returns The stage.
 */
export const dialStage: SizeRule<DayRingInput> = (box, input): SizeStage => dialPlan(box, input).stage;
