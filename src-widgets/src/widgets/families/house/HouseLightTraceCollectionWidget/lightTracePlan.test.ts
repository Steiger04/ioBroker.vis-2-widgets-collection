/**
 * The size stages and the Start-Anordnung of the widget „Lichtspur“ (ADR-0122).
 */
import { describe, expect, it } from 'vitest';

import { LARGEST_CORNER_INSET, ruleBoxOf } from '@/widgets/families/shared/standardFrame';
import { miniDialogAreaOf } from '@/widgets/families/shared/startArrangement';
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';

import {
    LIGHT_TRACE_START,
    lightTraceDialogHeight,
    lightTracePlan,
    lightTraceStage,
    namesWidth,
} from './lightTracePlan';

/** What a widget of an outer size shows: its stage, in Voll with its layout. */
const shownAt = (width: number, height: number): string => {
    const box = ruleBoxOf({ width, height });
    const stage = lightTraceStage(box);
    if (stage !== 'voll') {
        return stage;
    }
    const { names, symbol } = lightTracePlan(stage, box).layout!;
    return [stage, ...(names ? ['names'] : []), ...(symbol ? ['symbol'] : [])].join(' ');
};

describe('the size stages of the widget „Lichtspur“', () => {
    it.each<[string, number, number, string]>([
        ['the wide board', 1160, 520, 'voll names symbol'],
        ['the board of the design', 696, 400, 'voll names symbol'],
        ['the start size', 584, 352, 'voll names symbol'],
        ['a telephone', 380, 400, 'voll symbol'],
        ['the narrowest column of a page', 320, 300, 'einfach'],
        ['a strip', 900, 180, 'mini'],
        ['the board of the tile', 180, 130, 'mini'],
    ])('%s (%i × %i) is %s', (_name, width, height, shown) => {
        expect(shownAt(width, height)).toBe(shown);
    });

    it('starts with the names beside the lanes, with the largest Theme-Ecken and in the dialog', () => {
        const { size, dialogSize, shows } = LIGHT_TRACE_START;

        expect(size).toEqual({ width: 584, height: 352 });
        expect(
            [ruleBoxOf(size), ruleBoxOf(size, LARGEST_CORNER_INSET), miniDialogAreaOf(dialogSize)].map(shows),
        ).toEqual([true, true, true]);
    });

    it.each<[string, MeasuredBox]>([
        ['a telephone', { width: 304, height: 560 }],
        ['a telephone on its side', { width: 700, height: 160 }],
    ])('leaves nothing out in the dialog on %s', (_name, area) => {
        const height = Math.max(area.height, lightTraceDialogHeight(area));

        expect(lightTraceStage({ ...area, height })).toBe('voll');
    });

    it('gives the names the room of the longest, and never more than leaves the lanes theirs', () => {
        expect(namesWidth(['Bath', 'Kitchen'], 10, 600)).toBe(42);
        expect(namesWidth(['Bath', 'Room of the grandparents upstairs'], 10, 600)).toBe(168);
    });
});
