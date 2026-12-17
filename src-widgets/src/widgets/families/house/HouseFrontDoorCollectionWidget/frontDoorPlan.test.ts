import { describe, expect, it } from 'vitest';

import { LARGEST_CORNER_INSET, ruleBoxOf } from '@/widgets/families/shared/standardFrame';
import { miniDialogAreaOf } from '@/widgets/families/shared/startArrangement';
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';

import {
    HOUSE_FRONT_DOOR_START,
    houseFrontDoorDialogHeight,
    houseFrontDoorPlan,
    houseFrontDoorStage,
    wordFont,
} from './frontDoorPlan';

/** What a widget of an outer size shows: its stage, and what it gives up. */
const shownAt = (width: number, height: number): string => {
    const box = ruleBoxOf({ width, height });
    const stage = houseFrontDoorStage(box);
    if (stage !== 'voll') {
        return stage;
    }
    const { symbol, undo } = houseFrontDoorPlan(stage, box);
    return [stage, ...(symbol ? [] : ['no symbol']), ...(undo === 'icon' ? ['undo as a symbol'] : [])].join(', ');
};

describe('the size stages of the widget „Haustür“', () => {
    it.each<[string, number, number, string]>([
        ['the board', 420, 600, 'voll'],
        ['the narrowest column of a page', 320, 460, 'voll, undo as a symbol'],
        ['a column narrower than that', 272, 460, 'voll, no symbol, undo as a symbol'],
        ['the simple board', 360, 200, 'einfach'],
        ['the board of the tile', 180, 130, 'mini'],
        ['a narrow column that is not high enough', 360, 300, 'einfach'],
    ])('%s (%i × %i) is %s', (_name, width, height, shown) => {
        expect(shownAt(width, height)).toBe(shown);
    });

    it('starts with everything in its place, with the largest Theme-Ecken and in the dialog', () => {
        const { size, dialogSize, shows } = HOUSE_FRONT_DOOR_START;

        expect(size).toEqual({ width: 456, height: 592 });
        expect(
            [ruleBoxOf(size), ruleBoxOf(size, LARGEST_CORNER_INSET), miniDialogAreaOf(dialogSize)].map(shows),
        ).toEqual([true, true, true]);
    });

    it.each<[string, MeasuredBox]>([
        ['a telephone', { width: 296, height: 560 }],
        ['a telephone on its side', { width: 700, height: 220 }],
    ])('is drawn in full in the dialog on %s', (_name, area) => {
        const height = Math.max(area.height, houseFrontDoorDialogHeight(area));

        expect(houseFrontDoorStage({ ...area, height })).toBe('voll');
    });

    it('keeps the button as large as a finger needs it', () => {
        const { parts } = houseFrontDoorPlan('voll', ruleBoxOf({ width: 320, height: 420 })).sizes;

        expect(parts.action).toBeGreaterThanOrEqual(40);
    });
});

describe('the word', () => {
    it('keeps its size while it fits, and shrinks with a longer one', () => {
        expect(wordFont('Geh ruhig', 46, 372)).toBe(46);
        expect(wordFont('Un momento ancora, prego', 46, 372)).toBeCloseTo(372 / (24 * 0.6), 5);
    });

    it('stays to be read', () => {
        expect(wordFont('x'.repeat(200), 46, 100)).toBe(16);
    });
});
