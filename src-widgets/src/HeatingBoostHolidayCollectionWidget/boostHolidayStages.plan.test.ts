/**
 * The plan of Boost und Urlaub (ADR-0122 Nachträge „Maßstab und Anordnungswahl“ and 2026-11-29): the
 * one size source of the type — its stage rule, its arrangements nebeneinander and gestapelt, Einfach,
 * the tile, the Maßstab's bounds and the start size.
 *
 * @module HeatingBoostHolidayCollectionWidget/boostHolidayStages.plan.test
 * @remarks
 * The least boxes are pinned as literals: the content's need at the least Maßstab in the standard
 * theme (spacing 8 px, text 16 px, line 1.5). The thresholds are checked a pixel before and behind.
 */
import { describe, expect, it } from 'vitest';

import { SCALE_BOUNDS } from '../lib/heating/scaleRule';
import { tileArea } from '../lib/heating/SizeStages';
import { ruleBoxOf } from '../lib/heating/standardFrame';
import {
    BOOST_HOLIDAY_FULL_SIZE,
    BOOST_HOLIDAY_START_SIZE,
    boostHolidayLeastBox,
    boostHolidayPlan,
    boostHolidaySizes,
    boostHolidayStage,
    type BoostHolidaySizes,
    type BoostHolidayStagePlan,
} from './boostHolidayStages';

/** The Theme-Ecken of the acceptance (96/0) in the vis-2 theme modernDark (radius 10, ADR-0125). */
const CORNERS_96_0 = { corners: { topLeft: 96, topRight: 0, bottomRight: 96, bottomLeft: 0 }, baseRadius: 10 };

/** The largest Eckeneinzug ADR-0125 allows: every corner at the studio's 96 px, a vis-2 radius of 0. */
const CORNERS_96_FROM_0 = { corners: { topLeft: 96, topRight: 96, bottomRight: 96, bottomLeft: 96 }, baseRadius: 0 };

/** A box one px narrower or lower. */
const narrower = (box: { width: number; height: number }): { width: number; height: number } => ({
    ...box,
    width: box.width - 1,
});
const lower = (box: { width: number; height: number }): { width: number; height: number } => ({
    ...box,
    height: box.height - 1,
});

/** The plan of a drawn stage in a box. */
const voll = (width: number, height: number): BoostHolidayStagePlan => boostHolidayPlan('voll', { width, height });

/** Every text size a stage plan draws in full (not the damped head). */
const fullTexts = (sizes: BoostHolidaySizes): number[] => [
    sizes.boost.title,
    sizes.boost.note,
    sizes.boost.countdown,
    sizes.boost.buttonFont,
    sizes.pills.font,
    sizes.holiday.title,
    sizes.holiday.status,
    sizes.holiday.value,
];

describe('boostHolidayPlan: start size and design size', () => {
    it('starts at 824 × 520: nebeneinander at its least box 738 × 396 inside the standard frame under the largest Eckeneinzug', () => {
        // The largest Eckeneinzug is 96 × (1 − 1/√2) = 28.12 px per side, which the Inhaltsabstand of
        // 12 px counts towards: 738 + 2 × 28.12 + 24 = 818.2 and 396 + 2 × 28.12 + 64 = 516.2, rounded up to
        // whole spacing units of 8 px.
        expect(BOOST_HOLIDAY_START_SIZE).toEqual({ width: 824, height: 520 });
        expect(ruleBoxOf(BOOST_HOLIDAY_START_SIZE)).toEqual({ width: 776, height: 432 });
        const tight = ruleBoxOf(BOOST_HOLIDAY_START_SIZE, CORNERS_96_FROM_0);
        expect(tight.width).toBeCloseTo(743.76, 2);
        expect(tight.height).toBeCloseTo(399.76, 2);
        // A spacing unit smaller drops below the least box on that axis.
        expect(ruleBoxOf({ width: 816, height: 520 }, CORNERS_96_FROM_0).width).toBeLessThan(738);
        expect(ruleBoxOf({ width: 824, height: 512 }, CORNERS_96_FROM_0).height).toBeLessThan(396);
    });

    it('shows Voll nebeneinander at its start size inside the standard frame with every Bedeutung bound', () => {
        const box = ruleBoxOf(BOOST_HOLIDAY_START_SIZE);

        // The standard content: chip text not known, Hinweiszeile, pills and button, VON, BIS and the reason.
        expect(boostHolidayStage(box)).toBe('voll');
        expect(boostHolidayPlan('voll', box).arrangement).toBe('nebeneinander');
        // A geplant Urlaub: its status line in place of the reason, the draft prefilled.
        const planned = { shown: { holiday: { status: true, problem: false } } };
        expect(boostHolidayStage(box, planned)).toBe('voll');
        expect(boostHolidayPlan('voll', box, planned).arrangement).toBe('nebeneinander');
    });

    it('shows Voll at its start size with every Bedeutung bound under the Theme-Ecken 96/0 (vis-2 radius 10)', () => {
        const box = ruleBoxOf(BOOST_HOLIDAY_START_SIZE, CORNERS_96_0);

        expect(boostHolidayStage(box)).toBe('voll');
        expect(boostHolidayPlan('voll', box).arrangement).toBe('nebeneinander');
    });

    it('shows Voll at its start size under the largest Eckeneinzug: every corner 96, vis-2 radius 0', () => {
        const box = ruleBoxOf(BOOST_HOLIDAY_START_SIZE, CORNERS_96_FROM_0);
        const planned = { shown: { holiday: { status: true, problem: false } } };

        expect(boostHolidayStage(box)).toBe('voll');
        expect(boostHolidayPlan('voll', box).arrangement).toBe('nebeneinander');
        expect(boostHolidayStage(box, planned)).toBe('voll');
    });

    it('draws Voll nebeneinander in the Mini-Dialog of the design size', () => {
        expect(boostHolidayPlan('voll', BOOST_HOLIDAY_FULL_SIZE).arrangement).toBe('nebeneinander');
    });

    it('holds Voll in the Mini-Dialog: the start size less the standard Inhaltsabstand, measured inside its sides and bottom', () => {
        // The dialog window has the Voll design size (ADR-0122 Nr. 7); its area keeps the standard
        // Inhaltsabstand of 12 px at the sides and the bottom (the title line lies above it).
        const dialogArea = { width: BOOST_HOLIDAY_FULL_SIZE.width - 24, height: BOOST_HOLIDAY_FULL_SIZE.height - 12 };

        expect(BOOST_HOLIDAY_FULL_SIZE).toEqual({
            width: BOOST_HOLIDAY_START_SIZE.width - 24,
            height: BOOST_HOLIDAY_START_SIZE.height - 24,
        });
        expect(boostHolidayStage(dialogArea)).toBe('voll');
        expect(boostHolidayPlan('voll', dialogArea).arrangement).toBe('nebeneinander');
    });

    it('stacks the surfaces from about 480 × 752 inside the standard frame (the canvas: 440 × 750)', () => {
        expect(boostHolidayPlan('voll', ruleBoxOf({ width: 480, height: 752 })).arrangement).toBe('gestapelt');
        expect(boostHolidayStage(ruleBoxOf({ width: 472, height: 752 }))).toBe('einfach');
    });
});

describe('boostHolidayPlan: Voll nebeneinander or gestapelt', () => {
    it('needs 738 × 396 nebeneinander and 426 × 664 gestapelt with the standard content', () => {
        expect(boostHolidayLeastBox('nebeneinander')).toEqual({ width: 738, height: 396 });
        expect(boostHolidayLeastBox('gestapelt')).toEqual({ width: 426, height: 664 });
    });

    it('stacks the surfaces in a high, narrow box (the canvas: from 440 × 750)', () => {
        expect(boostHolidayStage({ width: 440, height: 750 })).toBe('voll');
        expect(voll(440, 750).arrangement).toBe('gestapelt');
    });

    it('holds nebeneinander at its least box and drops it a pixel narrower or lower', () => {
        const least = boostHolidayLeastBox('nebeneinander');

        expect(voll(least.width, least.height).arrangement).toBe('nebeneinander');
        expect(boostHolidayStage(narrower(least))).not.toBe('voll');
        expect(boostHolidayStage(lower(least))).not.toBe('voll');
    });

    it('holds gestapelt at its least box and drops it a pixel narrower or lower', () => {
        const least = boostHolidayLeastBox('gestapelt');

        expect(voll(least.width, least.height).arrangement).toBe('gestapelt');
        expect(boostHolidayStage(narrower(least))).not.toBe('voll');
        expect(boostHolidayStage(lower(least))).not.toBe('voll');
    });

    it('takes the arrangement with the larger Maßstab where both hold, nebeneinander on a wide box', () => {
        const wide = voll(1600, 800);
        const tall = voll(800, 1600);

        expect(wide.arrangement).toBe('nebeneinander');
        expect(tall.arrangement).toBe('gestapelt');
        expect(wide.sizes.scale).toBe(SCALE_BOUNDS.max);
    });

    it('counts only the parts shown: an Urlaub that only shows lets Voll shrink below the design', () => {
        const readOnly = { shown: { holiday: { draft: false, problem: false } } } as const;
        const least = boostHolidayLeastBox('nebeneinander', readOnly);

        expect(least).toEqual({ width: 413, height: 330 });
        expect(boostHolidayStage(least, readOnly)).toBe('voll');
        expect(boostHolidayStage(least)).not.toBe('voll');
    });
});

describe('boostHolidayPlan: the Maßstab’s bounds', () => {
    it('keeps ± at 40 px (their keys at the 44 px hit area) and no text below 11 px at the least box', () => {
        for (const arrangement of ['nebeneinander', 'gestapelt'] as const) {
            const least = boostHolidayLeastBox(arrangement);
            const { sizes } = voll(least.width, least.height);

            expect(sizes.scale).toBeGreaterThanOrEqual(1);
            expect(sizes.holiday.stepper).toBeGreaterThanOrEqual(44);
            expect(Math.min(...fullTexts(sizes))).toBeGreaterThanOrEqual(SCALE_BOUNDS.minText);
            expect(sizes.head.second).toBeGreaterThanOrEqual(SCALE_BOUNDS.minText);
        }
    });

    it('grows at most to 2.0, the head damped to about 1.3', () => {
        const { sizes } = voll(4000, 4000);

        expect(sizes.scale).toBe(2);
        expect(sizes.boost.ring).toBe(272);
        expect(sizes.head.name / 19).toBeCloseTo(1.3, 2);
    });

    it('keeps the Stepper-Leiste’s keys at their 44 px hit area and grows them above it', () => {
        expect(boostHolidaySizes(1).holiday.stepper).toBe(44);
        expect(boostHolidaySizes(2).holiday.stepper).toBe(80);
    });
});

describe('boostHolidayPlan: Einfach and the tile', () => {
    it('needs 293 × 123 for the Kartenkopf row and the two rows at their least Maßstab', () => {
        expect(boostHolidayLeastBox('einfach')).toEqual({ width: 293, height: 123 });
    });

    it('is Einfach below Voll and Mini a pixel below Einfach', () => {
        const least = boostHolidayLeastBox('einfach');

        expect(boostHolidayStage(least)).toBe('einfach');
        expect(boostHolidayStage({ width: 400, height: 300 })).toBe('einfach');
        expect(boostHolidayStage(narrower(least))).toBe('mini');
        expect(boostHolidayStage(lower(least))).toBe('mini');
    });

    it('draws the rows with no text below 11 px at the least box and floors a box too small in the dialog', () => {
        const least = boostHolidayLeastBox('einfach');
        const plan = boostHolidayPlan('einfach', least);
        const floored = boostHolidayPlan('einfach', { width: 100, height: 60 });

        expect(plan.arrangement).toBe('einfach');
        expect(Math.min(plan.sizes.row.text, plan.sizes.row.buttonFont)).toBeGreaterThanOrEqual(SCALE_BOUNDS.minText);
        expect(floored.sizes.row.text).toBeCloseTo(SCALE_BOUNDS.minText, 6);
    });

    it('fills the tile with what it says: the running Übersteuerung and its footer line', () => {
        const text = { main: '12:34', line: { text: 'Boost' } };
        const plan = boostHolidayPlan('mini', tileArea({ width: 200, height: 140 }), { shown: { tile: text } });

        expect(plan.arrangement).toBe('mini');
        expect(plan.tile.text).toBe(text);
        expect(plan.tile.footer).toBeDefined();
    });
});
