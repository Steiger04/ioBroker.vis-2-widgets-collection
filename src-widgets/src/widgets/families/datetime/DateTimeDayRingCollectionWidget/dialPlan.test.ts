/**
 * What the clock face shows in its box and how large its lines are: from the box, the settings and the widths of its
 * texts.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/dialPlan.test
 * @remarks
 * Counted with narrow letters ({@link NARROW_RING_WIDTHS}): the long date 12 em, the short one 8 em. The boxes are
 * those the plan reads, inside frame and Inhaltsabstand.
 */
import { describe, expect, it } from 'vitest';

import { readDayRingData } from './dayRingFields';
import { NARROW_RING_WIDTHS } from '@/testing/dayRingTextWidths';
import type { SizeStage } from '@/widgets/families/shared/stageRule';
import type { DayRingInput } from './dayRingPlan';
import { dialPlan, dialStage, type DialPlan } from './dialPlan';

/** A face with the settings given, else the defaults of the Zifferblatt. */
const inputOf = (data: Record<string, unknown> = {}): DayRingInput => ({
    data: readDayRingData({ darstellung: 'zifferblatt', ...data }),
    lang: 'de',
    hasPlace: true,
    hasAppointments: false,
    textWidths: NARROW_RING_WIDTHS,
    placeHolds: true,
});

const ALL = inputOf({ ziffern: 'alle' });

/** The plan of a square box as the widget draws it, in the stage the box allows. */
const planIn = (side: number, input: DayRingInput = ALL, stage?: SizeStage): DialPlan => {
    const box = { width: side, height: side };
    return dialPlan(box, input, stage ?? dialStage(box, input));
};

/** What stands beside hands, hour ticks and centre, as one reads it. */
const shownIn = (side: number, input: DayRingInput = ALL, stage?: SizeStage): string => {
    const { stage: drawn, numerals, ticks, date } = planIn(side, input, stage);
    return [drawn, numerals.shown, ticks.minute ? 'minute ticks' : 'no minute ticks', date.form || 'no date'].join(
        ', ',
    );
};

/** The sides from large to small, a px at a time. */
const SHRINKING = Array.from({ length: 571 }, (_, index) => 600 - index);

describe('what the clock face leaves out', () => {
    it('lets the numerals go from all twelve to four to none, then the 48 minute ticks, as the face shrinks', () => {
        const states = SHRINKING.map(side => {
            const { numerals, ticks } = planIn(side, inputOf({ ziffern: 'alle', datumZeigen: false }));
            return `${numerals.shown}${ticks.minute ? ' with minute ticks' : ''}`;
        });

        expect([...new Set(states)]).toEqual(['alle with minute ticks', 'vier with minute ticks', 'keine']);
    });

    it('shows a numeral never below 11 px, and minute ticks only 3 px apart', () => {
        for (const side of SHRINKING) {
            const { numerals, ticks, diameter, inset } = planIn(side, inputOf({ ziffern: 'alle', datumZeigen: false }));
            if (numerals.shown !== 'keine') {
                expect(numerals.font).toBeGreaterThanOrEqual(11);
            }
            if (ticks.minute) {
                expect((2 * Math.PI * (diameter / 2 - inset)) / 60 - ticks.minute.width).toBeGreaterThanOrEqual(3);
            }
        }
    });

    it('lets all twelve numerals give way to four where they would take the long date its room', () => {
        // At 240 px the 4 and the 8 stand beside the date: with them the long date had 124 px, 10.3 px a letter.
        expect(shownIn(240)).toBe('voll, vier, minute ticks, long');
        expect(shownIn(400)).toBe('voll, alle, minute ticks, long');
    });

    it('keeps numerals and minute ticks for a date that has no room beside them either', () => {
        // At 185 px the long date had 127 px with no numeral at all: 11.6 px a letter of 12 em is too few.
        expect(shownIn(185)).toBe('voll, alle, minute ticks, short');
        expect(shownIn(110)).toBe('einfach, alle, minute ticks, no date');
    });

    it('shows the date in full, then in its short form, then not, never below 11 px', () => {
        const forms = SHRINKING.map(side => planIn(side).date);

        expect([...new Set(forms.map(({ form }) => form))]).toEqual(['long', 'short', false]);
        for (const { form, font } of forms) {
            if (form) {
                expect(font).toBeGreaterThanOrEqual(11);
            }
        }
    });

    it('in the boxes of the canvas: the strip, the square and the tile', () => {
        expect(shownIn(96)).toBe('einfach, vier, minute ticks, no date');
        expect(shownIn(240)).toBe('voll, vier, minute ticks, long');
        expect(shownIn(110, inputOf({ ziffern: 'alle', datumZeigen: false }))).toBe(
            'voll, alle, minute ticks, no date',
        );
    });
});

describe('the stages of the clock face', () => {
    it('is Voll while the date stands, Einfach without it, Mini only in a very small box', () => {
        const stages = SHRINKING.map(side => planIn(side).stage);

        expect([...new Set(stages)]).toEqual(['voll', 'einfach', 'mini']);
        expect(planIn(69).stage).toBe('einfach');
        expect(planIn(68).stage).toBe('mini');
    });

    it('is Voll down to Mini without a date', () => {
        const stages = SHRINKING.map(side => planIn(side, inputOf({ datumZeigen: false })).stage);

        expect([...new Set(stages)]).toEqual(['voll', 'mini']);
    });

    it('leaves out the date in Einfach and on the tile, whatever room there is', () => {
        expect(shownIn(400, ALL, 'einfach')).toBe('einfach, alle, minute ticks, no date');
        expect(planIn(400, ALL, 'mini').date.form).toBe(false);
    });
});

describe('the lines of the clock face', () => {
    it('never go below their least: hands 3, 2 and 1 px, hour ticks 2 px, minute ticks 1 px', () => {
        for (const side of SHRINKING) {
            const { hands, ticks, centre } = planIn(side);
            expect(hands.hour.width).toBeGreaterThanOrEqual(3);
            expect(hands.minute.width).toBeGreaterThanOrEqual(2);
            expect(hands.second.width).toBeGreaterThanOrEqual(1);
            expect(ticks.hour.width).toBeGreaterThanOrEqual(2);
            expect(ticks.minute?.width ?? 1).toBeGreaterThanOrEqual(1);
            // The centre covers the hour hand.
            expect(2 * centre).toBeGreaterThan(hands.hour.width);
        }
    });

    it('grow with the face from those at 240 px', () => {
        const { hands, ticks } = planIn(480);

        expect([hands.hour.width, hands.minute.width, hands.second.width, ticks.hour.width]).toEqual([14, 10, 2.5, 6]);
    });

    it('never fall below their least in a small one', () => {
        const { hands, ticks } = planIn(80);

        expect([hands.hour.width, hands.minute.width, hands.second.width, ticks.hour.width]).toEqual([3, 2, 1, 2]);
    });
});
