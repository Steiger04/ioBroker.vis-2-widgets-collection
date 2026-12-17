import { describe, expect, it } from 'vitest';

import { LARGEST_CORNER_INSET, ruleBoxOf } from '@/widgets/families/shared/standardFrame';
import { miniDialogAreaOf } from '@/widgets/families/shared/startArrangement';
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';

import {
    HOUSE_OPEN_ITEMS_START,
    houseOpenItemsDialogHeight,
    houseOpenItemsPlan,
    houseOpenItemsRoom,
    houseOpenItemsStage,
    rowsInEinfach,
} from './openItemsPlan';

/** What a widget of an outer size shows: its stage, and whether its rows have their symbol. */
const shownAt = (width: number, height: number): string => {
    const box = ruleBoxOf({ width, height });
    const stage = houseOpenItemsStage(box);
    return stage === 'mini' || houseOpenItemsPlan(stage, box).symbol ? stage : `${stage} no symbol`;
};

/** How many of so many rows a widget of an outer size shows in Einfach. */
const rowsAt = (width: number, height: number, count: number, remark = false): number => {
    const box = ruleBoxOf({ width, height });
    const plan = houseOpenItemsPlan('einfach', box);
    return rowsInEinfach(plan.sizes.parts, houseOpenItemsRoom('einfach', plan, box), count, remark);
};

describe('the size stages of the widget „Noch offen“', () => {
    it.each<[string, number, number, string]>([
        ['the board', 464, 524, 'voll'],
        ['the low board', 384, 384, 'voll'],
        ['a telephone', 360, 600, 'voll no symbol'],
        ['as low as it goes', 384, 307, 'voll'],
        ['the narrowest column of a page', 320, 460, 'voll no symbol'],
        ['the simple board', 464, 284, 'einfach'],
        ['one row', 464, 223, 'einfach'],
        ['lower than that', 464, 222, 'mini'],
        ['the board of the tile', 180, 130, 'mini'],
    ])('%s (%i × %i) is %s', (_name, width, height, shown) => {
        expect(shownAt(width, height)).toBe(shown);
    });

    it('starts with the list of the design, with the largest Theme-Ecken and in the dialog', () => {
        const { size, dialogSize, shows } = HOUSE_OPEN_ITEMS_START;

        expect(size).toEqual({ width: 512, height: 504 });
        expect(
            [ruleBoxOf(size), ruleBoxOf(size, LARGEST_CORNER_INSET), miniDialogAreaOf(dialogSize)].map(shows),
        ).toEqual([true, true, true]);
    });

    it.each<[string, MeasuredBox]>([
        ['a telephone', { width: 296, height: 560 }],
        ['a telephone on its side', { width: 700, height: 220 }],
    ])('is drawn in full in the dialog on %s', (_name, area) => {
        const height = Math.max(area.height, houseOpenItemsDialogHeight(area));

        expect(houseOpenItemsStage({ ...area, height })).toBe('voll');
    });

    it('keeps every button as large as a finger needs it', () => {
        for (const [width, height] of [
            [320, 300],
            [464, 223],
        ]) {
            const box = ruleBoxOf({ width, height });
            const { parts } = houseOpenItemsPlan('einfach', box).sizes;
            expect(Math.min(parts.action, parts.more)).toBeGreaterThanOrEqual(40);
        }
    });
});

describe('the rows of the simple view', () => {
    it('are all of them where they fit, else as many as leave room for what names the others', () => {
        expect([1, 2, 3, 4, 9].map(count => rowsAt(464, 284, count))).toEqual([1, 2, 2, 2, 2]);
        expect([1, 2, 9].map(count => rowsAt(464, 223, count))).toEqual([1, 1, 1]);
    });

    it('leave room for a remark', () => {
        expect([1, 2].map(count => rowsAt(464, 250, count))).toEqual([1, 2]);
        expect([1, 2].map(count => rowsAt(464, 250, count, true))).toEqual([1, 1]);
    });

    it('are never none', () => {
        expect(rowsAt(200, 100, 5)).toBe(1);
    });
});
