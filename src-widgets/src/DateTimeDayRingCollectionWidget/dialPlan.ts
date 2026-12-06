/**
 * The plan of the clock face: how long and how strong its ticks and hands are in a box, where its numerals stand and
 * how large its small date is.
 *
 * @module DateTimeDayRingCollectionWidget/dialPlan
 * @remarks
 * One arrangement, in the middle of the box: the face is as large as the smaller side. Every measure belongs to a
 * face of 240 px (Maßstab 1) and grows and shrinks with it; no line is thinner than 1 px. The date stands below the
 * centre, in full where it has room, else in its short form, else not; counted with the longest date of the
 * settings, never with the day it is. Pure; all sizes in px.
 */
import type { MeasuredBox } from '../lib/widgetFamily/stageRule';
import type { DateForm, DayRingInput } from './dayRingPlan';
import { TEXT_LINE } from './dayRingTexts';

/** The diameter the measures at Maßstab 1 belong to, in px. */
const DIAL_DESIGN = 240;

/** The least size of the date, in px. */
const LEAST_TEXT = 11;

/**
 * The measures of the face at Maßstab 1, in px: the room between the edge of the box and the ticks, the length and
 * width of an hour tick and of a minute tick, the width of the hands, the radius of the centre, the size of the
 * numerals and of the date, and the gap between ticks, numerals and date.
 */
export const DIAL = {
    inset: 2,
    hourTick: { length: 14, width: 2 },
    minuteTick: { length: 6, width: 1 },
    hand: { hour: 3, minute: 2, second: 1 },
    centre: 4,
    numerals: 20,
    date: 13,
    gap: 6,
} as const;

/** How far each hand reaches from the centre, and the second hand behind it, in shares of the face's radius. */
const REACH = { hour: 0.5, minute: 0.8, second: 0.86, tail: 0.18 } as const;

/** Where the middle of the date stands below the centre, in shares of the face's radius: above the 5 and the 7. */
const DATE_AT = 0.36;

/** Half the width of a digit of a numeral, in em. */
const NUMERAL_DIGIT = 0.32;

/** The numerals of the face: none, 12, 3, 6 and 9, or all twelve. */
export type DialNumerals = 'keine' | 'vier' | 'alle';

/** The numerals each choice shows. */
export const DIAL_NUMERALS: Readonly<Record<DialNumerals, readonly number[]>> = {
    keine: [],
    vier: [12, 3, 6, 9],
    alle: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
};

/** A line of the face: how long and how strong it is. */
export interface DialLine {
    readonly length: number;
    readonly width: number;
}

/** The face in a box. */
export interface DialPlan {
    readonly diameter: number;
    /** The Maßstab: the diameter against that of the design. */
    readonly scale: number;
    /** The room between the edge of the face and the outer end of the ticks. */
    readonly inset: number;
    readonly ticks: { readonly hour: DialLine; readonly minute: DialLine };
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
}

/**
 * Which numerals a widget shows: an unknown stored value reads as `vier`, the default.
 *
 * @param stored - The stored `ziffern`.
 * @returns The numerals.
 */
export const dialNumeralsOf = (stored: unknown): DialNumerals =>
    stored === 'keine' || stored === 'alle' ? stored : 'vier';

/** A width of a line at a Maßstab: never below 1 px. */
const lineWidth = (width: number, scale: number): number => Math.max(1, width * scale);

/**
 * The face in a box.
 *
 * @param box - The box the face stands in.
 * @param input - The settings and the widths.
 * @returns The plan.
 */
export function dialPlan(box: MeasuredBox, input: DayRingInput): DialPlan {
    const diameter = Math.max(0, Math.min(box.width, box.height));
    const scale = diameter / DIAL_DESIGN;
    const radius = diameter / 2;
    const inset = DIAL.inset * scale;
    const gap = DIAL.gap * scale;
    const hourTick = { length: DIAL.hourTick.length * scale, width: lineWidth(DIAL.hourTick.width, scale) };
    const shown = dialNumeralsOf(input.data.ziffern);
    const numeralFont = DIAL.numerals * scale;
    const numeralHalf = (numeralFont * TEXT_LINE) / 2;
    const numeralRadius = radius - inset - hourTick.length - gap - numeralHalf;
    const dateAt = DATE_AT * radius;
    /** How wide a date may be at a size: inside the ticks, beside the numerals of its height. */
    const roomAt = (font: number): number => {
        const half = (font * TEXT_LINE) / 2;
        const inner = radius - inset - hourTick.length - gap;
        const farthest = dateAt + half;
        let side = farthest < inner ? Math.sqrt(inner ** 2 - farthest ** 2) : 0;
        for (const numeral of DIAL_NUMERALS[shown]) {
            const angle = (numeral * Math.PI) / 6;
            const below = -numeralRadius * Math.cos(angle);
            if (Math.abs(below - dateAt) < numeralHalf + half + gap) {
                const beside =
                    Math.abs(numeralRadius * Math.sin(angle)) - NUMERAL_DIGIT * numeralFont * String(numeral).length;
                side = Math.min(side, beside - gap);
            }
        }
        return 2 * Math.max(0, side);
    };
    // As large as the design asks, smaller where its line has no room, never below 11 px; in full first.
    const designed = Math.max(LEAST_TEXT, DIAL.date * scale);
    const largest = (em: number): number => Math.min(designed, roomAt(designed) / em);
    const { date: longEm, dateShort: shortEm } = input.textWidths;
    const [form, dateFont]: [DateForm, number] = !input.data.datumZeigen
        ? [false, designed]
        : largest(longEm) >= LEAST_TEXT
          ? ['long', largest(longEm)]
          : largest(shortEm) >= LEAST_TEXT
            ? ['short', largest(shortEm)]
            : [false, designed];

    return {
        diameter,
        scale,
        inset,
        ticks: {
            hour: hourTick,
            minute: { length: DIAL.minuteTick.length * scale, width: lineWidth(DIAL.minuteTick.width, scale) },
        },
        hands: {
            hour: { length: REACH.hour * radius, width: lineWidth(DIAL.hand.hour, scale) },
            minute: { length: REACH.minute * radius, width: lineWidth(DIAL.hand.minute, scale) },
            second: {
                length: REACH.second * radius,
                width: lineWidth(DIAL.hand.second, scale),
                tail: REACH.tail * radius,
            },
        },
        centre: Math.max(1.5, DIAL.centre * scale),
        numerals: { shown, font: numeralFont, radius: numeralRadius },
        date: { form, font: dateFont, at: dateAt },
    };
}
