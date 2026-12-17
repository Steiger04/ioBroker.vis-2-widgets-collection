import { describe, expect, it } from 'vitest';

import { LARGEST_CORNER_INSET, ruleBoxOf } from '@/widgets/families/shared/standardFrame';
import { miniDialogAreaOf } from '@/widgets/families/shared/startArrangement';
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';

import {
    HOUSE_GOOD_NIGHT_START,
    houseGoodNightDialogHeight,
    houseGoodNightPlan,
    houseGoodNightStage,
} from './houseGoodNightPlan';

/** What a widget of an outer size shows: its stage, in Voll with its layout. */
const shownAt = (width: number, height: number): string => {
    const box = ruleBoxOf({ width, height });
    const stage = houseGoodNightStage(box);
    return stage === 'voll' && !houseGoodNightPlan(stage, box).layout!.symbol ? 'voll without symbol' : stage;
};

describe('the size stages of the widget „Gute Nacht“', () => {
    it.each<[string, number, number, string]>([
        ['the board of the design', 420, 600, 'voll'],
        ['a wide board', 900, 560, 'voll'],
        ['a column of a telephone', 344, 480, 'voll'],
        ['a narrow column', 300, 480, 'voll without symbol'],
        ['the low board of the design', 360, 200, 'einfach'],
        ['a wide low box', 700, 300, 'einfach'],
        ['a strip', 900, 80, 'mini'],
        ['two columns on a telephone', 170, 170, 'mini'],
        ['the board of the tile', 180, 130, 'mini'],
    ])('%s (%i × %i) is %s', (_name, width, height, shown) => {
        expect(shownAt(width, height)).toBe(shown);
    });

    it('starts as the design draws it, with the largest Theme-Ecken and in the dialog', () => {
        const { size, dialogSize, shows } = HOUSE_GOOD_NIGHT_START;

        expect(size).toEqual({ width: 432, height: 576 });
        expect(
            [ruleBoxOf(size), ruleBoxOf(size, LARGEST_CORNER_INSET), miniDialogAreaOf(dialogSize)].map(shows),
        ).toEqual([true, true, true]);
    });

    it.each<[string, MeasuredBox]>([
        ['a telephone', { width: 296, height: 560 }],
        ['a telephone on its side', { width: 700, height: 220 }],
    ])('leaves nothing out in the dialog on %s', (_name, area) => {
        expect(houseGoodNightStage({ ...area, height: Math.max(area.height, houseGoodNightDialogHeight(area)) })).toBe(
            'voll',
        );
    });
});
