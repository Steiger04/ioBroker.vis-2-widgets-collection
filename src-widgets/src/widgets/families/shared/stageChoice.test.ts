/**
 * The stage-choice scaffold at its interface (ADR-0122 Nachtrag 2026-11-30, K2).
 *
 * @module widgets/families/shared/stageChoice.test
 * @remarks
 * Pinned with plain arrangements whose need grows linearly with the Maßstab: a stage holds while one
 * of its arrangements fits at its least Maßstab; the box's stage is Voll, else Einfach, else Mini; in
 * a stage the first rank with a holding arrangement wins, within it the larger Maßstab, the earlier on
 * a tie; the arrangement draws at the largest Maßstab its box holds, never below its least; a box too
 * small for the stage draws the type's floor at its least Maßstab; the least box is the need at the
 * least Maßstab, in the width it needs itself. What a type hands in — upper bound, comparison, text
 * widths — takes effect; without it the rule above holds.
 */
import { describe, expect, it } from 'vitest';

import {
    arrangementHolds,
    arrangementLeastBox,
    boxStage,
    chooseArrangement,
    type Arrangement,
    type ChoiceInputs,
    type StageRanks,
} from './stageChoice';
import type { MeasuredBox } from './stageRule';

/** A named arrangement whose need at the design is `width` × `height`, growing with the Maßstab. */
interface Named extends Arrangement {
    readonly name: string;
}

const linear = (name: string, width: number, height: number, least: number): Named => ({
    name,
    least,
    need: scale => ({ width: width * scale, height: height * scale }),
});

const box = (width: number, height: number): MeasuredBox => ({ width, height });

describe('stageChoice: whether an arrangement holds', () => {
    const card = linear('card', 100, 50, 0.8);

    it.each([
        ['at its least box', box(80, 40), true],
        ['in a larger box', box(300, 300), true],
        ['one px too narrow', box(79, 40), false],
        ['one px too low', box(80, 39), false],
    ])('holds %s: %s', (_case, at, holds) => {
        expect(arrangementHolds(card, at)).toBe(holds);
    });
});

describe('stageChoice: the box stage', () => {
    const stages = {
        voll: [linear('wide', 200, 100, 1), linear('tall', 100, 200, 1)],
        einfach: [linear('row', 100, 40, 1)],
    };

    it.each([
        ['Voll by its first arrangement', box(200, 100), 'voll'],
        ['Voll by its second arrangement', box(100, 200), 'voll'],
        ['Einfach below both of Voll', box(199, 199), 'einfach'],
        ['Mini where nothing holds', box(99, 300), 'mini'],
    ])('gives %s', (_case, at, stage) => {
        expect(boxStage(stages, at)).toBe(stage);
    });
});

describe('stageChoice: the arrangement of a stage', () => {
    const wide = linear('wide', 200, 50, 0.5);
    const tall = linear('tall', 50, 200, 0.5);
    const tile = linear('tile', 40, 40, 0.5);
    const floor = linear('floor', 10, 10, 0.75);

    it.each<[string, StageRanks<Named>, MeasuredBox, string, number]>([
        // One stage, one arrangement: 150 / 100 binds before 100 / 50.
        ['one arrangement at the Maßstab its box holds', [[wide]], box(300, 100), 'wide', 1.5],
        ['one arrangement at most at 2.0', [[wide]], box(4000, 4000), 'wide', 2],
        // Wide holds 400 × 120 at 2.0, tall only at 0.6.
        ['the larger Maßstab within a rank', [[tall, wide]], box(400, 120), 'wide', 2],
        // A square box: both hold at 1.0.
        ['the earlier one on a tie', [[tall, wide]], box(200, 200), 'tall', 1],
        // Tile alone would draw at 2.0; the first rank holds and wins.
        ['the first rank that holds', [[wide], [tile]], box(400, 120), 'wide', 2],
        // Wide does not hold at 0.5 (100 px wide); the next rank does.
        ['the next rank where the first does not hold', [[wide], [tile]], box(99, 120), 'tile', 2],
        ['the floor at its least Maßstab where nothing holds', [[wide, tall], [tile]], box(19, 19), 'floor', 0.75],
    ])('takes %s', (_case, ranks, at, name, scale) => {
        const choice = chooseArrangement(ranks, at, floor);
        expect(choice.arrangement.name).toBe(name);
        expect(choice.scale).toBe(scale);
    });

    it('draws a holding arrangement at its least Maßstab, not below, where its box holds it only there', () => {
        // 100 × 50 at 0.8125 in 81.25 × 41: the found Maßstab is rounded down to 0.812.
        const card = linear('card', 100, 50, 0.8125);
        expect(chooseArrangement([[card]], box(81.25, 41), floor)).toEqual({ arrangement: card, scale: 0.8125 });
    });
});

describe('stageChoice: what a type hands in', () => {
    const card = linear('card', 100, 50, 0.5);

    it.each([
        ['at most at 2.0 without an upper bound handed in', undefined, 2],
        ['at most at its own upper bound', { maxScale: 3 }, 3],
        ['as large as its box holds without one', { maxScale: Infinity }, 12.8],
    ])('draws %s', (_case, inputs, scale) => {
        expect(chooseArrangement([[card]], box(1280, 800), card, inputs).scale).toBe(scale);
    });

    // A main value that fills the room beside the rest. In 400 × 120 the row draws at 2.0 and leaves it
    // 400 − 2 × 170 = 60 px, the column at 0.6 and leaves it 400 − 0.6 × 50 = 370 px.
    const row = { ...linear('row', 200, 50, 0.5), rest: 170 };
    const column = { ...linear('column', 50, 200, 0.5), rest: 50 };
    const byMainValue: ChoiceInputs<typeof row>['compareBy'] = ({ arrangement, scale }, at) =>
        at.width - scale * arrangement.rest;

    it.each([
        ['by the Maßstab without a measure handed in', undefined, 'row', 2],
        ['by the measure handed in', { compareBy: byMainValue }, 'column', 0.6],
    ])('compares two arrangements %s', (_case, inputs, name, scale) => {
        const choice = chooseArrangement([[row, column]], box(400, 120), row, inputs);
        expect(choice.arrangement.name).toBe(name);
        expect(choice.scale).toBe(scale);
    });
});

describe('stageChoice: the text widths a type hands in', () => {
    // A 20 px text, estimated at 3 em (60 px) by the type itself, and a font that needs 4 em (80 px).
    const clock: Arrangement<'time'> = {
        least: 1,
        need: (scale, _box, widths = { time: 3 }) => ({ width: widths.time * 20 * scale, height: 20 * scale }),
    };
    const wideFont = { textWidths: { time: 4 } };

    it('count in whether an arrangement holds', () => {
        expect(arrangementHolds(clock, box(79, 100))).toBe(true);
        expect(arrangementHolds(clock, box(79, 100), wideFont)).toBe(false);
    });

    it('count in the box stage', () => {
        const stages = { voll: [clock], einfach: [] };
        expect(boxStage(stages, box(79, 100))).toBe('voll');
        expect(boxStage(stages, box(79, 100), wideFont)).toBe('mini');
    });

    it('count in the Maßstab an arrangement draws at', () => {
        expect(chooseArrangement([[clock]], box(96, 100), clock).scale).toBe(1.6);
        expect(chooseArrangement([[clock]], box(96, 100), clock, wideFont).scale).toBe(1.2);
    });

    it('count in the least box', () => {
        expect(arrangementLeastBox(clock)).toEqual({ width: 60, height: 20 });
        expect(arrangementLeastBox(clock, wideFont)).toEqual({ width: 80, height: 20 });
    });

    it('reach the measure two arrangements are compared by', () => {
        const second = { ...clock };
        // Both draw at the same Maßstab; the measure alone decides, by the width of the time.
        const inputs: ChoiceInputs<typeof clock, 'time'> = {
            ...wideFont,
            compareBy: ({ arrangement }, _box, widths) => (arrangement === second ? (widths?.time ?? 0) : 3),
        };
        expect(chooseArrangement([[clock, second]], box(96, 100), clock, inputs).arrangement).toBe(second);
    });
});

describe('stageChoice: the least box', () => {
    it('is the need at the least Maßstab', () => {
        expect(arrangementLeastBox(linear('card', 100, 50, 0.8))).toEqual({ width: 80, height: 40 });
    });

    it('lays parts that wrap out in the width the arrangement needs itself', () => {
        // 30 px buttons wrap in the box's width beside a 100 px wide row: 3 per line, 7 buttons in 3 lines.
        const wrapping: Arrangement = {
            least: 1,
            need: (scale, room) => {
                const perLine = Math.max(1, Math.floor(room.width / (30 * scale)));
                return { width: 100 * scale, height: Math.ceil(7 / perLine) * 20 * scale };
            },
        };
        expect(arrangementLeastBox(wrapping)).toEqual({ width: 100, height: 60 });
    });
});
