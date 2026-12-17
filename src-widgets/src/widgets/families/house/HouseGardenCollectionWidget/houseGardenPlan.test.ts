import { describe, expect, it } from 'vitest';

import { LARGEST_CORNER_INSET, ruleBoxOf } from '@/widgets/families/shared/standardFrame';
import { miniDialogAreaOf } from '@/widgets/families/shared/startArrangement';
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';

import { HOUSE_GARDEN_START, houseGardenDialogHeight, houseGardenPlan, houseGardenStage } from './houseGardenPlan';

/** What a widget of an outer size shows: its stage, in Voll with its layout. */
const shownAt = (width: number, height: number): string => {
    const box = ruleBoxOf({ width, height });
    const stage = houseGardenStage(box);
    if (stage !== 'voll') {
        return stage;
    }
    const { counters, words, symbol } = houseGardenPlan(stage, box).layout!;
    return [stage, words, counters, ...(symbol ? [] : ['no symbol'])].join(' ');
};

describe('the size stages of the widget „Garten“', () => {
    it.each<[string, number, number, string]>([
        ['the start size', 608, 488, 'voll long row'],
        ['the size of the draft', 656, 576, 'voll long row'],
        ['a tablet beside a menu', 560, 480, 'voll short row'],
        ['a telephone', 380, 520, 'voll short stacked'],
        ['the narrowest column of a page', 320, 520, 'voll short stacked no symbol'],
        ['a square', 340, 340, 'einfach'],
        ['a strip', 900, 180, 'mini'],
        ['the board of the tile', 180, 130, 'mini'],
    ])('%s (%i × %i) is %s', (_name, width, height, shown) => {
        expect(shownAt(width, height)).toBe(shown);
    });

    it('starts with the long words, with the largest Theme-Ecken and in the dialog', () => {
        const { size, dialogSize, shows } = HOUSE_GARDEN_START;

        expect(size).toEqual({ width: 608, height: 488 });
        expect(
            [ruleBoxOf(size), ruleBoxOf(size, LARGEST_CORNER_INSET), miniDialogAreaOf(dialogSize)].map(shows),
        ).toEqual([true, true, true]);
    });

    it.each<[string, MeasuredBox]>([
        ['a telephone', { width: 296, height: 560 }],
        ['a telephone on its side', { width: 700, height: 260 }],
    ])('leaves nothing out in the dialog on %s', (_name, area) => {
        const height = Math.max(area.height, houseGardenDialogHeight(area));

        expect(houseGardenStage({ ...area, height })).toBe('voll');
    });
});
