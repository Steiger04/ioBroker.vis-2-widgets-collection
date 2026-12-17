/**
 * The count tile of the house types at its interface (ADR-0122 Nr. 5, Nachtrag „Maßstab und
 * Anordnungswahl“ Nr. 9): a count („2 of 6“) as the main value and a footer line, in the area the
 * size-stage module's hull leaves the tile (`tileArea`).
 *
 * @module widgets/families/shared/countTile.test
 * @remarks
 * Worked at the design: the count at 32 px in a 1.2 line, 0.6 em a character („2 of 6“: 6 characters,
 * 115.2 px wide); the footer line at 12 px in the theme's 1.5 line (18 px), a Meldung's with 2 × 2 px
 * of padding (22 px); the hull's head row of 20 px, damped above Maßstab 1, and its 4 px row gap.
 */
import { describe, expect, it } from 'vitest';

import { countTilePlan, type CountTileText } from './countTile';
import { headScale } from './scaleRule';
import { tileArea } from './TileStages';

/** What a tile says: the count and a quiet footer line. */
const says = (main: string): CountTileText => ({ main, line: { text: 'heating' } });

describe('countTilePlan: the footer line as soon as it fits at its least Maßstab', () => {
    it('shows the footer in a tile of 200 × 120 px and draws the count at the largest Maßstab the area holds', () => {
        /*
         * Area 200 × 96 px. With the footer the height holds 38.4 s + 4 + 18 s + 20 (headScale(s) − 1)
         * ≤ 96 up to s ≈ 1.56; the width 115.2 s ≤ 200 up to 1.736 — the height binds.
         */
        const plan = countTilePlan(tileArea({ width: 200, height: 120 }), { text: says('2 of 6') });

        expect(plan.footer).toMatchObject({ font: expect.closeTo(12 * plan.scale, 5) });
        expect(plan.scale).toBeGreaterThan(1.55);
        expect(plan.scale).toBeLessThan(1.57);
        expect(plan.mainFont).toBeCloseTo(32 * plan.scale, 5);
        expect(plan.headScale).toBeCloseTo(headScale(plan.scale), 5);
    });

    it('leaves the footer out where it does not fit at 11 px, and the count fills the rest', () => {
        // Area 200 × 26 px: the footer needs 56.4 × 0.917 = 51.7 px; the count alone 38.4 s ≤ 26 → 0.677.
        const plan = countTilePlan(tileArea({ width: 200, height: 50 }), { text: says('2 of 6') });

        expect(plan.footer).toBeUndefined();
        expect(plan.scale).toBeCloseTo(0.677, 3);
        expect(plan.headScale).toBe(1);
    });

    it('counts a Meldung’s padded footer: it needs 4 px more than the quiet one', () => {
        // Quiet: 4 + 18 × 0.917 + 38.4 × 0.917 = 55.7 px; a Meldung: 4 + 22 × 0.917 + 35.2 = 59.4 px.
        const area = tileArea({ width: 200, height: 24 + 57 });

        expect(countTilePlan(area, { text: says('2 of 6') }).footer).toBeDefined();
        expect(
            countTilePlan(area, { text: { main: '2 of 6', line: { text: '1 Meldung', message: 'störung' } } }).footer,
        ).toBeUndefined();
    });

    it('counts the characters of the count: a longer one is bound by the width', () => {
        // „12 von 14“: 9 characters, 172.8 px at 32 px — in 150 px of width at most 0.868.
        const plan = countTilePlan(tileArea({ width: 150, height: 300 }), { text: says('12 von 14') });

        expect(plan.scale).toBeCloseTo(0.868, 3);
    });

    it('draws a word smaller before its footer goes', () => {
        const area = tileArea({ width: 132, height: 82 });
        const text = says('All quiet');

        expect(countTilePlan(area, { text }).footer).toBeUndefined();
        const plan = countTilePlan(area, { text, word: true });
        expect(plan.footer?.font).toBeGreaterThanOrEqual(11);
        // 9 characters of 0.6 em in 132 px.
        expect(plan.mainFont).toBeCloseTo(24.4, 1);
    });

    it('never draws the footer larger than the design below a word that has given way to the width', () => {
        // 10 characters need 192 px at 32 px; the height alone would hold Maßstab 1.5.
        const plan = countTilePlan(tileArea({ width: 148, height: 120 }), { text: says('One moment'), word: true });

        expect(plan.mainFont).toBeCloseTo(148 / 6, 1);
        expect(plan.footer?.font).toBeCloseTo(12, 1);
    });

    it('draws at most at Maßstab 2.0', () => {
        const plan = countTilePlan(tileArea({ width: 1000, height: 1000 }), { text: says('2 of 6') });

        expect(plan).toMatchObject({ scale: 2, mainFont: 64 });
    });
});
