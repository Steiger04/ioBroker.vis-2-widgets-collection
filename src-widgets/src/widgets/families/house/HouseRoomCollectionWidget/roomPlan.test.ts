import { describe, expect, it } from 'vitest';

import { LARGEST_CORNER_INSET, ruleBoxOf } from '@/widgets/families/shared/standardFrame';
import { miniDialogAreaOf } from '@/widgets/families/shared/startArrangement';
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';

import { ROOM_START, roomDialogHeight, roomPlan, roomStage } from './roomPlan';

/** What a widget of an outer size shows: its stage, in Voll with its layout. */
const shownAt = (width: number, height: number): string => {
    const box = ruleBoxOf({ width, height });
    const stage = roomStage(box);
    if (stage !== 'voll') {
        return stage;
    }
    const { symbol, labels } = roomPlan(stage, box).layout!;
    return [stage, ...(symbol ? ['symbol'] : []), ...(labels ? [] : ['no labels'])].join(' ');
};

describe('the size stages of the widget „Raum“', () => {
    it.each<[string, number, number, string]>([
        ['a wide board', 600, 520, 'voll symbol'],
        ['the board of the design', 320, 380, 'voll'],
        ['a column of a telephone', 344, 320, 'voll'],
        ['the narrow board of the design', 250, 320, 'voll no labels'],
        ['a low box', 320, 188, 'einfach'],
        ['a strip', 900, 80, 'mini'],
        ['two columns on a telephone', 170, 170, 'mini'],
        ['the board of the tile', 180, 130, 'mini'],
    ])('%s (%i × %i) is %s', (_name, width, height, shown) => {
        expect(shownAt(width, height)).toBe(shown);
    });

    it('starts as the design draws it, with the largest Theme-Ecken and in the dialog', () => {
        const { size, dialogSize, shows } = ROOM_START;

        expect(size).toEqual({ width: 360, height: 384 });
        expect(
            [ruleBoxOf(size), ruleBoxOf(size, LARGEST_CORNER_INSET), miniDialogAreaOf(dialogSize)].map(shows),
        ).toEqual([true, true, true]);
    });

    it.each<[string, MeasuredBox]>([
        ['a telephone', { width: 296, height: 560 }],
        ['a telephone on its side', { width: 700, height: 220 }],
    ])('leaves nothing out in the dialog on %s', (_name, area) => {
        expect(roomStage({ ...area, height: Math.max(area.height, roomDialogHeight(area)) })).toBe('voll');
    });
});
