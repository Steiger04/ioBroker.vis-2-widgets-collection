/**
 * Why a widget of the family leaves something out, and whether its Mini-Dialog exists (ADR-0122 Nachtrag 2026-12-08
 * no. 1): at the interface of the module, with a stand-in type.
 *
 * @module widgets/families/datetime/shared/leftOutReasons.test
 */
import { describe, expect, it, vi } from 'vitest';

import { cappedStage, type MeasuredBox, type SizeStage } from '@/widgets/families/shared/stageRule';
import { hasMiniDialog, leftOutByReason, leftOutPer, type LeavingOut, type LeftOutByReason } from './leftOutReasons';

/** A stand-in: a clock with a date, a sign, a switch and rows; the box's width says what it holds. */
interface Input {
    readonly rows: number;
    readonly longPattern: boolean;
    readonly coreOnly?: boolean;
}
interface Gone {
    readonly date: boolean;
    readonly sign: boolean;
    readonly switch: boolean;
    readonly rows: number;
}

/** Voll from 300 px, Einfach from 100 px; a long pattern takes 50 px more for the date. */
const stageOf = ({ width }: MeasuredBox, { longPattern }: Input): SizeStage =>
    width >= 300 ? 'voll' : width >= (longPattern ? 150 : 100) ? 'einfach' : 'mini';

const STAND_IN: LeavingOut<Input, Gone> = {
    stage: stageOf,
    leftOut: (stage, { width }, input) => ({
        date: stage === 'mini' || (input.longPattern && width < 200),
        sign: stage !== 'voll',
        switch: stage !== 'voll',
        rows: stage === 'voll' && !input.coreOnly ? 0 : stage === 'einfach' ? input.rows - 1 : input.rows,
    }),
    parts: { date: 'content', sign: 'sign', switch: 'control', rows: 'content' },
    withShortPattern: input => ({ ...input, longPattern: false }),
    withoutAnsicht: input => ({ ...input, coreOnly: false }),
};

const NONE: Gone = { date: false, sign: false, switch: false, rows: 0 };

/** What is left out in a box under an Ansicht, by its reasons. */
const reasonsIn = (
    width: number,
    ansicht: 'voll' | 'einfach',
    input: Input,
    tileWidth = width,
): LeftOutByReason<Gone> => {
    const stage = cappedStage(stageOf({ width, height: 100 }, input), ansicht);
    return leftOutByReason(STAND_IN, stage, { width: stage === 'mini' ? tileWidth : width, height: 100 }, input);
};

describe('the reasons for leaving out', () => {
    it('give the size what the box leaves out by itself', () => {
        expect(reasonsIn(120, 'voll', { rows: 3, longPattern: false })).toEqual({
            ansicht: NONE,
            muster: NONE,
            groesse: { date: false, sign: true, switch: true, rows: 2 },
        });
    });

    it('give the Ansicht only what the box would have shown, counts by their difference', () => {
        expect(reasonsIn(320, 'einfach', { rows: 3, longPattern: false })).toEqual({
            ansicht: { date: false, sign: true, switch: true, rows: 2 },
            muster: NONE,
            groesse: NONE,
        });
    });

    it('give the Ansicht what the settings without it would show', () => {
        expect(reasonsIn(320, 'voll', { rows: 3, longPattern: false, coreOnly: true })).toEqual({
            ansicht: { ...NONE, rows: 3 },
            muster: NONE,
            groesse: NONE,
        });
    });

    it('give a long pattern what a short one would show, and the size what both leave out', () => {
        expect(reasonsIn(160, 'voll', { rows: 3, longPattern: true })).toEqual({
            ansicht: NONE,
            muster: { ...NONE, date: true },
            groesse: { date: false, sign: true, switch: true, rows: 2 },
        });
    });

    it('never blame the tile on the Ansicht, however large its own box', () => {
        expect(reasonsIn(80, 'einfach', { rows: 3, longPattern: true }, 320)).toEqual({
            ansicht: NONE,
            muster: NONE,
            groesse: { date: true, sign: true, switch: true, rows: 3 },
        });
    });

    it('leave nothing to any reason where everything is shown', () => {
        expect(reasonsIn(320, 'voll', { rows: 3, longPattern: true })).toEqual({
            ansicht: NONE,
            muster: NONE,
            groesse: NONE,
        });
    });
});

describe('the Mini-Dialog', () => {
    const box = (width: number): MeasuredBox => ({ width, height: 100 });

    it('exists while content is left out, whatever can be written', () => {
        expect(hasMiniDialog(STAND_IN, 'einfach', box(120), { rows: 3, longPattern: false }, false)).toBe(true);
        expect(hasMiniDialog(STAND_IN, 'mini', box(80), { rows: 0, longPattern: false }, false)).toBe(true);
    });

    it('counts a missing control only while a Stellwert can be written, and a sign never', () => {
        const one = { rows: 1, longPattern: false };
        expect(hasMiniDialog(STAND_IN, 'einfach', box(120), one, false)).toBe(false);
        expect(hasMiniDialog(STAND_IN, 'einfach', box(120), one, true)).toBe(true);
    });

    it('does not exist where everything is shown', () => {
        expect(hasMiniDialog(STAND_IN, 'voll', box(320), { rows: 3, longPattern: true }, true)).toBe(false);
    });
});

describe('one render of a type', () => {
    /** The stand-in with its plan and its rule counted. */
    const counted = (): {
        readonly type: LeavingOut<Input, Gone>;
        readonly plans: () => number;
        readonly rules: () => number;
    } => {
        const leftOut = vi.fn(STAND_IN.leftOut);
        const stage = vi.fn(STAND_IN.stage);
        return {
            type: { ...STAND_IN, leftOut, stage },
            plans: () => leftOut.mock.calls.length,
            rules: () => stage.mock.calls.length,
        };
    };
    const input: Input = { rows: 3, longPattern: true };
    const box = { width: 120, height: 100 };

    it('asks the plan of the stage once for the Mini-Dialog question and the Platzhinweis', () => {
        const { type, plans } = counted();
        const leftOutAt = leftOutPer(type, input, false);

        expect(leftOutAt('einfach', box).opens).toBe(true);
        expect(leftOutAt('einfach', { ...box }).reasons()).toEqual(leftOutByReason(STAND_IN, 'einfach', box, input));
        // The stage without the Ansicht, and with a short pattern: once each.
        expect(plans()).toBe(3);
        leftOutAt('einfach', box).reasons();
        expect(plans()).toBe(3);
    });

    it('finds the reasons only when they are asked: the Mini-Dialog question alone asks one plan, no rule', () => {
        const { type, plans, rules } = counted();
        const leftOutAt = leftOutPer(type, input, true);

        expect(leftOutAt('voll', { width: 320, height: 100 }).opens).toBe(false);
        expect([plans(), rules()]).toEqual([1, 0]);
    });

    it('answers anew for another stage or box', () => {
        const { type, plans } = counted();
        const leftOutAt = leftOutPer(type, input, false);

        leftOutAt('einfach', box);
        leftOutAt('mini', box);
        leftOutAt('mini', { width: 80, height: 100 });
        expect(plans()).toBe(3);
    });
});
