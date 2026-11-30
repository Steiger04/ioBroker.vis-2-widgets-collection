/**
 * The Verlauf's size rule and arrangement plan at their interface (ADR-0122 Nachtrag „Maßstab und
 * Anordnungswahl“, Nachtrag 2026-11-29 grilling of stage 3).
 *
 * @module HeatingHistoryCollectionWidget/historyStages.plan.test
 * @remarks
 * One pure function from the stage, the box and what the content shows (legend entries, the tile's
 * text) to the Maßstab and the sizes of every part. The thresholds follow from the content's need at
 * the least Maßstab, worked by hand below (spacing 8 px, a text line of 1.5, text widths at 0.6 em
 * per character; the Kartenkopf by its need — a name reserve of 4 em — damped by 2^log2(1.3)):
 *
 * - Voll's least Maßstab is 11 / 12.5 = 0.88 (the legend), the Kartenkopf damped to 0.952766. The
 *   chart's design is the canvas's at 780 × 380: 698 × 200 px (plot and time labels), so at the least
 *   Maßstab it needs 614.24 × 176 px. The head row (Kartenkopf 132 px damped, its gap, the segment
 *   230.8 px + 2 px line) needs 342.30 px, the legend's three entries 418.88 px: the chart binds the
 *   width. The height: the Kartenkopf 45.45 px damped to 43.30, two gaps of 12 px (21.12), the legend
 *   line 18.75 px (16.5), the chart (176): 256.92 px.
 * - Einfach's least Maßstab is 0.88 too (the label „Actual now“ 12.5 px). The head row (name reserve
 *   76 px damped, the gap, the label 75 px, 7 px, the value 84 px) needs 229.92 px; its height the
 *   name line 24.7 px damped (23.53), a gap (10.56) and the curve's least 48 px (42.24): 76.33 px.
 *
 * The canvas holds Voll while its chart is at least 518 px wide (inventory, ADR-0122 Nachtrag
 * 2026-11-29): its texts do not scale, its chart does. The family rule scales both, so Voll needs
 * 614.24 px of chart — compared below, not adopted.
 */
import { describe, expect, it } from 'vitest';

import { tileArea } from '../lib/heating/SizeStages';
import { ruleBoxOf } from '../lib/heating/standardFrame';
import {
    HISTORY_FULL_SIZE,
    HISTORY_START_SHAPE,
    HISTORY_START_SIZE,
    historyLeastBox,
    historyPlan,
    historyStage,
    type HistoryShapeInput,
} from './historyStages';

/** The Theme-Ecken of the acceptance (96/0) in the vis-2 theme modernDark (radius 10, ADR-0125). */
const CORNERS_96_0 = { corners: { topLeft: 96, topRight: 0, bottomRight: 96, bottomLeft: 0 }, baseRadius: 10 };

/** The largest Eckeneinzug ADR-0125 allows: every corner at the studio's 96 px, a vis-2 radius of 0. */
const CORNERS_96_FROM_0 = { corners: { topLeft: 96, topRight: 96, bottomRight: 96, bottomLeft: 96 }, baseRadius: 0 };

const stageOf = (width: number, height: number, shape: HistoryShapeInput = HISTORY_START_SHAPE): string =>
    historyStage({ width, height }, shape);

describe('Startstufe: the Verlauf starts in Voll (spec „Verlauf (Typ)“, ADR-0122 Nachtrag 2026-11-29)', () => {
    it('starts at the Voll design size 780 × 380 plus the standard Inhaltsabstand: 804 × 404 px', () => {
        expect(HISTORY_FULL_SIZE).toEqual({ width: 780, height: 380 });
        expect(HISTORY_START_SIZE).toEqual({ width: 804, height: 404 });
        expect(HISTORY_START_SHAPE).toEqual({ legend: 3 });
    });

    it('reaches Voll from the start size inside the standard frame and Inhaltsabstand, at Maßstab 1.083', () => {
        const content = ruleBoxOf(HISTORY_START_SIZE);

        expect(content).toEqual({ width: 756, height: 316 });
        expect(stageOf(content.width, content.height)).toBe('voll');
        // The chart's design width binds: 756 / 698, rounded down to a thousandth.
        expect(historyPlan('voll', content, HISTORY_START_SHAPE).sizes.scale).toBe(1.083);
    });

    it('stays Voll at the start size under the Theme-Ecken 96/0 and the largest Eckeneinzug', () => {
        for (const geometry of [CORNERS_96_0, CORNERS_96_FROM_0]) {
            const content = ruleBoxOf(HISTORY_START_SIZE, geometry);
            expect(stageOf(content.width, content.height)).toBe('voll');
        }
    });

    it('draws Voll in its Mini-Dialog: the Voll design size holds it', () => {
        expect(stageOf(HISTORY_FULL_SIZE.width, HISTORY_FULL_SIZE.height)).toBe('voll');
    });
});

describe('historyStage: Voll holds while head row, legend and chart fit at the least Maßstab', () => {
    it('holds Voll from 614.24 × 256.92 px, below it Einfach', () => {
        expect(stageOf(615, 257)).toBe('voll');
        expect(stageOf(614, 257)).toBe('einfach');
        expect(stageOf(615, 256)).toBe('einfach');
        expect(historyLeastBox('voll', HISTORY_START_SHAPE)).toEqual({
            width: expect.closeTo(614.24, 2),
            height: expect.closeTo(256.92, 2),
        });
    });

    it('needs no more for fewer legend entries: the chart binds the width', () => {
        expect(stageOf(615, 257, { legend: 1 })).toBe('voll');
        expect(stageOf(614, 257, { legend: 1 })).toBe('einfach');
    });

    it('compared with the canvas: Voll needs 614.24 px of chart where the canvas needs 518 px', () => {
        const chart = historyPlan('voll', historyLeastBox('voll', HISTORY_START_SHAPE), HISTORY_START_SHAPE).sizes
            .chart;

        expect(chart.width).toBeCloseTo(614.24, 2);
        expect(chart.width).toBeGreaterThan(518);
        // A box whose chart the canvas would draw at 518 px (600 px outer) falls to Einfach.
        const content = ruleBoxOf({ width: 600, height: 404 });
        expect(stageOf(content.width, content.height)).toBe('einfach');
    });
});

describe('historyStage: Einfach holds while its head row and the least curve fit', () => {
    it('holds Einfach from 229.92 × 76.33 px, below it the tile', () => {
        expect(stageOf(230, 77)).toBe('einfach');
        expect(stageOf(229, 77)).toBe('mini');
        expect(stageOf(230, 76)).toBe('mini');
        expect(historyLeastBox('einfach', HISTORY_START_SHAPE)).toEqual({
            width: expect.closeTo(229.92, 2),
            height: expect.closeTo(76.33, 2),
        });
    });

    it('holds Einfach in the narrowest grid section (296 px inside the frame, 272 px inside the Inhaltsabstand)', () => {
        expect(stageOf(272, 120)).toBe('einfach');
    });
});

describe('historyPlan: the Maßstab of each stage', () => {
    it('draws Voll at its least Maßstab 0.88 at its least box, its legend at 11 px', () => {
        const { sizes } = historyPlan('voll', { width: 614.24, height: 256.93 }, HISTORY_START_SHAPE);

        expect(sizes.scale).toBe(0.88);
        expect(sizes.legendFont).toBeCloseTo(11, 5);
        expect(sizes.segment.font).toBeCloseTo(11.88, 5);
    });

    it('never draws Voll below its least Maßstab, even in a box too small for it', () => {
        expect(historyPlan('voll', { width: 300, height: 100 }).sizes.scale).toBe(0.88);
    });

    it('draws Voll at most at Maßstab 2.0, its Kartenkopf damped to 1.3', () => {
        const { sizes } = historyPlan('voll', { width: 3000, height: 2000 });

        expect(sizes.scale).toBe(2);
        expect(sizes.head.name).toBeCloseTo(19 * 1.3, 5);
    });

    it('keeps the axis labels at 11 px where the Maßstab would shrink them, else 11.5 px times it', () => {
        expect(historyPlan('voll', { width: 614.24, height: 256.93 }).sizes.axisFont).toBe(11);
        expect(historyPlan('voll', { width: 1396, height: 600 }).sizes.axisFont).toBeCloseTo(23, 5);
    });

    it('draws Einfach at the largest Maßstab its box holds: the height binds a low box', () => {
        // The value's line 24 s beside the damped name, a gap and the least curve 60 s: 84 s ≤ 120 px.
        const { sizes } = historyPlan('einfach', { width: 600, height: 120 });

        expect(sizes.scale).toBe(1.428);
    });

    it('never draws Einfach below its least Maßstab', () => {
        expect(historyPlan('einfach', { width: 100, height: 40 }).sizes.scale).toBe(0.88);
    });

    it('plans the tile from what it says: the Ist and its footer line where it holds 11 px', () => {
        const shape: HistoryShapeInput = { tile: { main: '21.5 °C', line: { text: 'Actual now' } } };
        const roomy = historyPlan('mini', tileArea({ width: 180, height: 130 }), shape).tile;
        const low = historyPlan('mini', tileArea({ width: 180, height: 40 }), shape).tile;

        expect(roomy.text).toEqual(shape.tile);
        expect(roomy.footer).toBeDefined();
        expect(low.footer).toBeUndefined();
    });
});
