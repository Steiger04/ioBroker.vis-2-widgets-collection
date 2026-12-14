/**
 * The Start-Anordnung's sizes by a type's fixed text widths, and where its rule is broken: the widget
 * still loads.
 *
 * @module widgets/families/shared/startArrangement.test
 * @remarks
 * A type that measures its texts has nothing to measure when its stage module loads: its Start-Anordnung
 * counts them by fixed widths, in the form of the measured ones.
 *
 * The Start-Anordnung runs when a type's stage module loads; a broken rule must not fail the widget's
 * import in the host — the roster test (`startArrangementRoster.test`) catches the break instead.
 */
import { describe, expect, it } from 'vitest';

import { ruleBoxOf } from './standardFrame';
import { startArrangementOf, type StartArrangement, type StartArrangementRule } from './startArrangement';
import { arrangementLeastBox, boxStage, type Arrangement, type TextWidths } from './stageChoice';

import type { MeasuredBox, SizeStage } from './stageRule';

/** A least box of the type's plan, in px. */
const LEAST = { width: 300, height: 200 };

/** A rule whose Start-Anordnung shows in every box. */
const holding: StartArrangementRule = { least: LEAST, stage: () => 'voll', shows: () => true };

/** A rule whose Start-Anordnung shows in no box: the type's rule is broken. */
const broken: StartArrangementRule = { least: LEAST, stage: () => 'einfach', shows: () => false };

describe('startArrangementOf with a broken rule', () => {
    it('does not throw', () => {
        expect(() => startArrangementOf(broken)).not.toThrow();
    });

    it('starts at the size its least box gives, as a holding rule would', () => {
        const start = startArrangementOf(broken);
        const held = startArrangementOf(holding);

        expect(start.least).toEqual(held.least);
        expect(start.size).toEqual(held.size);
        expect(start.dialogSize).toEqual(held.dialogSize);
    });
});

describe('startArrangementOf with fixed text widths', () => {
    /** The type's time of day, 100 px large at the design; without widths handed in it counts 2 em. */
    const clock: Arrangement<'time'> = {
        least: 1,
        need: (scale, _box, { time } = { time: 2 }) => ({ width: 100 * scale * time, height: 200 * scale }),
    };
    const stageWith = (box: MeasuredBox, textWidths?: TextWidths<'time'>): SizeStage =>
        boxStage({ voll: [clock], einfach: [] }, box, { textWidths });
    const startWith = (textWidths?: TextWidths<'time'>): StartArrangement =>
        startArrangementOf({
            least: arrangementLeastBox(clock, { textWidths }),
            stage: box => stageWith(box, textWidths),
            shows: box => stageWith(box, textWidths) === 'voll',
        });

    it('starts at a size that holds the texts at these widths', () => {
        const { least, size } = startWith({ time: 4 });

        expect(least).toEqual({ width: 400, height: 200 });
        expect(ruleBoxOf(size).width).toBeGreaterThanOrEqual(400);
        expect(ruleBoxOf(startWith().size).width).toBeLessThan(400);
    });

    it('keeps the Start-Anordnung there at every measured width up to the fixed one', () => {
        const box = ruleBoxOf(startWith({ time: 4 }).size);

        expect(stageWith(box, { time: 1.8 })).toBe('voll');
        expect(stageWith(box, { time: 4 })).toBe('voll');
    });
});
