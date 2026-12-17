import { describe, expect, it } from 'vitest';

import { LARGEST_CORNER_INSET, ruleBoxOf } from '@/widgets/families/shared/standardFrame';
import { miniDialogAreaOf } from '@/widgets/families/shared/startArrangement';
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';

import {
    HOUSE_OVERVIEW_START,
    houseOverviewDialogHeight,
    houseOverviewPlan,
    houseOverviewStage,
} from './houseOverviewPlan';

/** What a widget of an outer size shows: its stage, in Voll with its layout. */
const shownAt = (width: number, height: number): string => {
    const box = ruleBoxOf({ width, height });
    const stage = houseOverviewStage(box);
    if (stage !== 'voll') {
        return stage;
    }
    const { action, counters, words, symbol } = houseOverviewPlan(stage, box).layout!;
    return [stage, words, counters, action, ...(symbol ? [] : ['no symbol'])].join(' ');
};

describe('the size stages of the widget „Haus“', () => {
    it.each<[string, number, number, string]>([
        ['the wide board', 1160, 520, 'voll long row beside'],
        ['as wide, and low', 1200, 420, 'voll long row beside'],
        ['the start size', 656, 576, 'voll long row below'],
        ['a tablet beside a menu', 560, 480, 'voll short row below'],
        ['a telephone', 380, 620, 'voll short stacked below'],
        ['the narrowest column of a page', 320, 620, 'voll short stacked below no symbol'],
        ['the same, as low as it goes', 320, 486, 'voll short stacked below no symbol'],
        ['lower than that', 320, 485, 'einfach'],
        ['a square', 400, 400, 'einfach'],
        ['the least picture', 288, 329, 'einfach'],
        ['lower than that', 288, 328, 'mini'],
        ['narrower than that', 287, 329, 'mini'],
        ['a strip', 900, 180, 'mini'],
        ['the board of the tile', 180, 130, 'mini'],
    ])('%s (%i × %i) is %s', (_name, width, height, shown) => {
        expect(shownAt(width, height)).toBe(shown);
    });

    it.each<[string, number, number, 'long' | 'short']>([
        ['as wide as a page, and low', 1200, 420, 'long'],
        ['the start size', 656, 576, 'long'],
        ['a telephone', 380, 620, 'short'],
    ])('has the whole second line where it fits: %s (%i × %i)', (_name, width, height, line) => {
        expect(houseOverviewPlan('voll', ruleBoxOf({ width, height })).layout!.line).toBe(line);
    });

    it('starts with the long words and „Alles aus“ in its own row, with the largest Theme-Ecken and in the dialog', () => {
        const { size, dialogSize, shows } = HOUSE_OVERVIEW_START;

        expect(size).toEqual({ width: 656, height: 576 });
        expect(
            [ruleBoxOf(size), ruleBoxOf(size, LARGEST_CORNER_INSET), miniDialogAreaOf(dialogSize)].map(shows),
        ).toEqual([true, true, true]);
    });

    it.each<[string, MeasuredBox]>([
        ['a telephone', { width: 296, height: 560 }],
        ['a telephone on its side', { width: 700, height: 260 }],
    ])('leaves nothing out in the dialog on %s', (_name, area) => {
        const height = Math.max(area.height, houseOverviewDialogHeight(area));

        expect(houseOverviewStage({ ...area, height })).toBe('voll');
    });
});
