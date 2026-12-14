/**
 * The plan of the Monatsblatt (ADR-0135 no. 7, spec „Monatsblatt“ → Maße): the canvas's measures at Maßstab 1,
 * columns sharing the width and rows the height, the smaller Maßstab of the two, and its lower bound.
 *
 * @module widgets/families/datetime/shared/monthSheetPlan.test
 */
import { describe, expect, it } from 'vitest';

import { leastMonthSheetBox, monthSheetPlan } from './monthSheetPlan';

describe('the plan of the Monatsblatt', () => {
    it('draws the canvas at Maßstab 1 in its design box: cell 40, disc 32, number 13, head and arrows 44', () => {
        const plan = monthSheetPlan({ width: 280, height: 304, weekNumbers: false });

        expect(plan).toMatchObject({ scale: 1, holds: true, columns: 7, cellWidth: 40, cellHeight: 40 });
        expect(plan).toMatchObject({ disc: 32, number: 13, head: 44, arrow: 44, weekday: 12 });
    });

    it('pins its smallest box: about 240 × 260 px without the KW column, about 272 px wide with it', () => {
        expect(leastMonthSheetBox(false)).toEqual({ width: 238, height: 263 });
        expect(leastMonthSheetBox(true)).toEqual({ width: 272, height: 263 });
    });

    it('keeps cells of 34 px, day numbers of 11 px and arrows of 40 px in its smallest box', () => {
        for (const weekNumbers of [false, true]) {
            const plan = monthSheetPlan({ ...leastMonthSheetBox(weekNumbers), weekNumbers });

            expect(plan.holds).toBe(true);
            expect(plan.cellWidth).toBeGreaterThanOrEqual(34);
            expect(plan.cellHeight).toBeGreaterThanOrEqual(34);
            expect(plan.number).toBeGreaterThanOrEqual(11);
            expect(plan.weekday).toBeGreaterThanOrEqual(11);
            expect(plan.arrow).toBeGreaterThanOrEqual(40);
        }
    });

    it('does not hold a pixel below its smallest box, and never draws smaller than its lower bound', () => {
        const { width, height } = leastMonthSheetBox(true);

        expect(monthSheetPlan({ width: width - 1, height, weekNumbers: true }).holds).toBe(false);
        expect(monthSheetPlan({ width, height: height - 1, weekNumbers: true }).holds).toBe(false);
        const tiny = monthSheetPlan({ width: 100, height: 100, weekNumbers: true });
        expect(tiny).toMatchObject({ holds: false, cellWidth: 34, cellHeight: 34 });
        expect(tiny.number).toBeCloseTo(11.05);
    });

    it('lets columns share the width and rows the height, the disc following the smaller Maßstab', () => {
        const plan = monthSheetPlan({ width: 560, height: 304, weekNumbers: false });

        expect(plan.scale).toBe(1);
        expect(plan.cellWidth).toBe(80);
        expect(plan.cellHeight).toBe(40);
        expect(plan.disc).toBe(32);
    });

    it('grows its grid without bound, its head and arrows up to 2.0', () => {
        const plan = monthSheetPlan({ width: 1400, height: 1600, weekNumbers: false });

        expect(plan.scale).toBeGreaterThan(4);
        expect(plan.arrow).toBe(88);
    });

    it('gives the KW column a column of its own', () => {
        expect(monthSheetPlan({ width: 320, height: 304, weekNumbers: true })).toMatchObject({
            columns: 8,
            cellWidth: 40,
        });
    });

    it('shows the narrow weekday names where the short ones do not fit their column', () => {
        const box = { ...leastMonthSheetBox(false), weekNumbers: false };

        expect(monthSheetPlan({ ...box, textWidths: { weekdayShort: 2 } }).narrowWeekdays).toBe(false);
        expect(monthSheetPlan({ ...box, textWidths: { weekdayShort: 4 } }).narrowWeekdays).toBe(true);
    });
});
