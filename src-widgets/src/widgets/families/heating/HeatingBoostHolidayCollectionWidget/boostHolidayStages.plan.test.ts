/**
 * The plan of Boost und Urlaub (ADR-0122 Nachträge „Maßstab und Anordnungswahl“ and 2026-11-29): the
 * one size source of the type — its stage rule, its arrangements nebeneinander and gestapelt, Einfach,
 * the tile, the Maßstab's bounds and the start size.
 *
 * @module widgets/families/heating/HeatingBoostHolidayCollectionWidget/boostHolidayStages.plan.test
 * @remarks
 * The least boxes are pinned as literals: the content's need at the least Maßstab in the standard
 * theme (spacing 8 px, text 16 px, line 1.5). The thresholds are checked a pixel before and behind.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { textWidth } from '@/widgets/families/heating/shared/kartenkopfSizes';
import { SCALE_BOUNDS } from '@/widgets/families/shared/scaleRule';
import { tileArea } from '@/widgets/families/heating/shared/HeatingSizeStages';
import { LARGEST_CORNER_INSET, ruleBoxOf } from '@/widgets/families/shared/standardFrame';
import { miniDialogAreaOf } from '@/widgets/families/shared/startArrangement';
import { BOOST_PILL_MINUTES } from './boostSurfaceModel';
import {
    BOOST_HOLIDAY_START,
    boostHolidayLeastBox,
    boostHolidayPlan,
    boostHolidaySizes,
    boostHolidayStage,
    type BoostHolidaySizes,
    type BoostHolidayStagePlan,
} from './boostHolidayStages';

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

/** The standard theme's spacing unit in px. */
const SPACING = 8;

/** The longest duration pill of all interface languages („30 Min.“), in characters. */
const LONGEST_PILL_CHARS = Math.max(
    ...readdirSync(resolve(__dirname, '../../../../i18n'))
        .filter(file => file.endsWith('.json'))
        .map(
            file =>
                JSON.parse(readFileSync(resolve(__dirname, '../../../../i18n', file), 'utf8')) as Record<
                    string,
                    string
                >,
        )
        .flatMap(words =>
            BOOST_PILL_MINUTES.map(minutes => words.heating_boost_minuten.replace('%s', String(minutes))).map(
                text => text.length,
            ),
        ),
);

/**
 * The width the Boost surface needs for its four duration pills unshortened: each the longest label by
 * the family's estimate (`textWidth`) and its padding, the gaps between them, the surface's padding.
 */
const pillSurfaceWidth = ({ pills, boost }: BoostHolidaySizes): number =>
    BOOST_PILL_MINUTES.length * (textWidth(LONGEST_PILL_CHARS, pills.font) + 2 * pills.padUnits * SPACING) +
    (BOOST_PILL_MINUTES.length - 1) * pills.rowGapUnits * SPACING +
    2 * boost.padUnits * SPACING;

describe('boostHolidayPlan: the duration pills unshortened in the longest language', () => {
    it.each([
        ['the start size in the standard frame', ruleBoxOf(BOOST_HOLIDAY_START.size)],
        ['the start size under the largest Eckeneinzug', ruleBoxOf(BOOST_HOLIDAY_START.size, LARGEST_CORNER_INSET)],
        ['the Mini-Dialog', miniDialogAreaOf(BOOST_HOLIDAY_START.dialogSize)],
        ['the least box nebeneinander', boostHolidayLeastBox('nebeneinander')],
    ])('gives the Boost surface room for its four pills at %s', (_case, box) => {
        const plan = voll(box.width, box.height);

        expect(plan.arrangement).toBe('nebeneinander');
        expect(plan.sizes.boost.width).toBeGreaterThanOrEqual(pillSurfaceWidth(plan.sizes));
    });

    it('holds them gestapelt at its least box, the surface across the width', () => {
        const least = boostHolidayLeastBox('gestapelt');
        const plan = voll(least.width, least.height);

        expect(plan.arrangement).toBe('gestapelt');
        expect(least.width).toBeGreaterThanOrEqual(pillSurfaceWidth(plan.sizes));
    });
});

describe('boostHolidayPlan: gestapelt in the standard frame', () => {
    // The Start-Anordnung (nebeneinander with the standard content and with a geplant Urlaub, under the
    // largest Eckeneinzug too) and the Mini-Dialog are the roster's (`widgets/families/shared/startArrangementRoster.test`).
    it('stacks the surfaces from about 480 × 752 inside the standard frame (the canvas: 440 × 750)', () => {
        expect(boostHolidayPlan('voll', ruleBoxOf({ width: 480, height: 752 })).arrangement).toBe('gestapelt');
        expect(boostHolidayStage(ruleBoxOf({ width: 472, height: 752 }))).toBe('einfach');
    });
});

describe('boostHolidayPlan: Voll nebeneinander or gestapelt', () => {
    it('needs 785 × 396 nebeneinander and 426 × 664 gestapelt with the standard content', () => {
        // Nebeneinander: the Boost surface 346.8 px wide for its pills (the design's 300 px shortened them).
        expect(boostHolidayLeastBox('nebeneinander')).toEqual({
            width: expect.closeTo(784.8, 1),
            height: expect.closeTo(395.2, 1),
        });
        expect(boostHolidayLeastBox('gestapelt')).toEqual({ width: 426, height: expect.closeTo(663.95, 2) });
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

        expect(least).toEqual({ width: expect.closeTo(450.43, 1), height: expect.closeTo(329.2, 1) });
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
        expect(boostHolidayLeastBox('einfach')).toEqual({
            width: expect.closeTo(292.03, 2),
            height: expect.closeTo(122.28, 2),
        });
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
