/**
 * What the Zeitpunkte show in their box, how they lay out their rows and how large: from the box, the entries set up,
 * their settings and the widths of their texts, never from the time it is (ADR-0122).
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/pointsPlan.test
 * @remarks
 * Counted with narrow letters ({@link NARROW_POINTS_WIDTHS}) where nothing says otherwise; the boxes are those the plan
 * reads, inside frame and Inhaltsabstand.
 */
import { describe, expect, it } from 'vitest';

import { hasMiniDialog } from '@/widgets/families/datetime/shared/leftOutReasons';
import { listPlan, listStage, type ListPlan } from '@/widgets/families/datetime/shared/listPlan';
import { NARROW_POINTS_WIDTHS } from '@/testing/pointsTextWidths';
import { ruleBoxOf } from '@/widgets/families/shared/standardFrame';
import { cappedStage } from '@/widgets/families/shared/stageRule';
import {
    capsuleSizes,
    FIXED_POINT_WIDTHS,
    POINT_FONTS,
    POINT_PROGRESS,
    POINTS_LEFT_OUT,
    POINTS_START,
    pointsList,
    sublineFont,
    symbolSize,
    type PointParts,
    type PointsInput,
    type RowParts,
} from './pointsPlan';

/** Every part a row can hold switched on: a Symbol, the Unterzeile, a Fortschritt and a Warnschwelle. */
const ALL: RowParts = { symbol: true, subline: true, progress: true, capsule: true };

/** The Start-Anordnung's content: five entries with every part. */
const FIVE: PointsInput = { count: 5, widths: NARROW_POINTS_WIDTHS, parts: ALL };

/** Five entries with other parts or settings. */
const fiveWith = (input: Partial<PointsInput>): PointsInput => ({ ...FIVE, ...input });

/** The plan of a box as the widget draws it: in the stage the box allows, capped by `ansicht`; the tile in Einfach. */
const planIn = (width: number, height: number, input: PointsInput = FIVE): ListPlan<PointParts> => {
    const box = { width, height };
    const list = pointsList(input);
    const stage = cappedStage(listStage(box, list), input.coreOnly ? 'einfach' : 'voll');
    return listPlan(stage === 'mini' ? 'einfach' : stage, box, list);
};

/** How a box lays the rows out: form and columns × rows. */
const laidOutIn = (width: number, height: number, input: PointsInput = FIVE): string => {
    const { form, columns, rows } = planIn(width, height, input);
    return `${form} ${columns}×${rows}`;
};

/** What a box shows, as one reads it: the stage, the entries, the parts of their rows. */
const shownIn = (width: number, height: number, input: PointsInput = FIVE): string => {
    const { places, parts } = planIn(width, height, input);
    return [
        listStage({ width, height }, pointsList(input)),
        String(places),
        parts.symbol && 'symbol',
        parts.subline && 'subline',
        parts.progress && 'progress',
    ]
        .filter(Boolean)
        .join(' ');
};

/** What the boxes from high to low show, each content once, in the order they go. */
function stepsDown(width: number, input: PointsInput = FIVE): string[] {
    const steps: string[] = [];
    for (let height = 900; height >= 10; height -= 1) {
        const shown = shownIn(width, height, input);
        if (steps.at(-1) !== shown) {
            steps.push(shown);
        }
    }
    return steps;
}

/** What goes in the order of the Spec: each content once. */
const ORDER = [
    'voll 5 symbol subline progress',
    'voll 5 subline progress',
    'einfach 5 progress',
    'einfach 5',
    'einfach 4',
    'einfach 3',
    'einfach 2',
    'einfach 1',
    'mini 1',
];

describe('what goes first where room is short', () => {
    it('is the Symbol, then the Unterzeile (the end of Voll), the Fortschritt, entries from the end down to one, the tile', () => {
        // 160 px wide: the rows stand, and each part gives way in a box of its own.
        expect(stepsDown(160)).toEqual(ORDER);
    });

    it('goes in that order in every width, from the tile to the wall tablet', () => {
        for (const width of [110, 140, 160, 200, 240, 272, 320, 436, 620, 900, 1280]) {
            const indices = stepsDown(width).map(step => ORDER.indexOf(step));
            expect([width, indices.every((index, at) => index > (indices[at - 1] ?? -1))]).toEqual([width, true]);
        }
    });

    it('leaves out of the ladder what is switched off', () => {
        const without = (parts: RowParts): string[] => stepsDown(160, fiveWith({ parts })).slice(0, 3);

        expect(without({ ...ALL, symbol: false })).toEqual([
            'voll 5 subline progress',
            'einfach 5 progress',
            'einfach 5',
        ]);
        expect(without({ ...ALL, subline: false })).toEqual(['voll 5 symbol progress', 'voll 5 progress', 'einfach 5']);
        expect(without({ capsule: true, symbol: true })).toEqual(['voll 5 symbol', 'voll 5', 'einfach 4']);
    });
});

describe('the stage', () => {
    it('is the Kernzeilen of every entry in `ansicht` `einfach`, however large the box', () => {
        expect(shownIn(900, 1200, fiveWith({ coreOnly: true }))).toBe('einfach 5');
    });

    it('holds the widest texts measured in Chrome in any of the eleven languages with its fixed widths', () => {
        // Inter, the widest font measured: the value in Polish, the Unterzeile in Portuguese with AM and PM.
        expect(FIXED_POINT_WIDTHS.value).toBeGreaterThanOrEqual(14.15);
        expect(FIXED_POINT_WIDTHS.subline).toBeGreaterThanOrEqual(14.65);
    });

    it('is Voll in a field 320 px wide with the fixed widths, before any text is measured', () => {
        // Frame and Inhaltsabstand take 48 px.
        expect(shownIn(272, 700, fiveWith({ widths: FIXED_POINT_WIDTHS }))).toBe('voll 5 symbol subline progress');
    });

    it('is Voll in a field 320 px wide as a Raster of one column where a lying row is too wide', () => {
        // A value as wide as „fertig seit 23 Std. 59 Min.“ in a wide font.
        const wide = fiveWith({ widths: { ...NARROW_POINTS_WIDTHS, value: 12 } });

        expect(shownIn(272, 700, wide)).toBe('voll 5 symbol subline progress');
        expect(laidOutIn(272, 700, wide)).toBe('raster 1×5');
    });

    it('counts the Unterzeile with its longest date: where a long one does not stand whole, it goes', () => {
        const short = fiveWith({ widths: { ...NARROW_POINTS_WIDTHS, subline: 6 } });
        const long = fiveWith({ widths: { ...NARROW_POINTS_WIDTHS, subline: 18 } });

        expect(shownIn(300, 300, short)).toBe('voll 5 symbol subline progress');
        expect(shownIn(300, 300, long)).toBe('einfach 5 progress');
    });

    it('counts the widest value by the settings: a narrow one holds Voll where a wide one does not', () => {
        const narrow = fiveWith({ widths: { ...NARROW_POINTS_WIDTHS, value: 3 } });
        const wide = fiveWith({ widths: { ...NARROW_POINTS_WIDTHS, value: 12 } });

        expect(shownIn(272, 300, narrow)).toBe('voll 5 symbol subline progress');
        expect(shownIn(272, 300, wide)).not.toMatch(/^voll/);
    });

    it('is Voll for a freshly placed widget without entries at the start size', () => {
        const box = ruleBoxOf(POINTS_START.size);

        expect(listStage(box, pointsList({ count: 0 }))).toBe('voll');
    });

    it('plans one place for the Ruhetext, as for one entry, and opens nothing: nothing is set up', () => {
        for (const [width, height] of [
            [272, 400],
            [240, 60],
            [110, 40],
        ]) {
            const box = { width, height };
            const empty = pointsList(fiveWith({ count: 0 }));
            expect(planIn(width, height, fiveWith({ count: 0 }))).toEqual(
                planIn(width, height, fiveWith({ count: 1 })),
            );
            expect(hasMiniDialog(POINTS_LEFT_OUT, listStage(box, empty), box, empty, false)).toBe(false);
        }
    });
});

describe('the measures', () => {
    /** Boxes from the tile to the wall tablet; the canvas boxes among them. */
    const BOXES: [number, number][] = [
        [160, 200],
        [240, 240],
        [272, 700],
        [436, 96],
        [620, 380],
        [1280, 200],
        [1280, 800],
    ];

    it('keep every value at least 1.5 times as large as the name, name and Unterzeile at 11 px or more', () => {
        for (const [width, height] of BOXES) {
            const { valueFont, scale, parts } = planIn(width, height);
            const name = POINT_FONTS.name * scale;
            expect([width, height, valueFont >= 1.5 * name, name >= 11]).toEqual([width, height, true, true]);
            if (parts.subline) {
                expect([width, height, sublineFont(scale) >= 11]).toEqual([width, height, true]);
            }
        }
    });

    it('draw the Symbol at 16 px or more, the Fortschritt at 3 px or more, the Warnkapsel at its least', () => {
        for (const [width, height] of BOXES) {
            const { valueFont, scale, form, parts } = planIn(width, height);
            const { padX, padY, sign } = capsuleSizes(valueFont);
            expect([
                width,
                height,
                !parts.symbol || symbolSize(scale, form === 'liste' && parts.subline) >= 16,
                Math.max(POINT_PROGRESS.least, POINT_PROGRESS.height * scale) >= 3,
                padX >= 4 && padY >= 2 && sign >= 9,
            ]).toEqual([width, height, true, true, true]);
        }
    });

    it('let the Warnkapsel grow with the value: 0.4 em and 0.15 em of padding, a triangle of 0.7 em', () => {
        expect(capsuleSizes(100)).toEqual({ padX: 40, padY: 15, sign: 70, gap: 40 });
        expect(capsuleSizes(10)).toEqual({ padX: 4, padY: 2, sign: 9, gap: 4 });
    });

    it('hold every value with its Warnkapsel whole in its field, also at a large value', () => {
        for (const [width, height] of [...BOXES, [1280, 1280] as [number, number]]) {
            for (const count of [1, 5]) {
                const input = fiveWith({ count });
                const { form, parts, scale, valueFont, field } = planIn(width, height, input);
                const need = pointsList(input).rowNeed(form, parts, scale, valueFont);
                expect([
                    width,
                    height,
                    count,
                    need.width <= field.width + 1e-6,
                    need.height <= field.height + 1e-6,
                ]).toEqual([width, height, count, true, true]);
            }
        }
        // One entry on the wall tablet: the value is large, and so is its capsule.
        expect(planIn(1280, 800, fiveWith({ count: 1 })).valueFont).toBeGreaterThan(100);
    });

    it('give every row the same height in a box', () => {
        const { field, rows, gap } = planIn(272, 700);
        expect(rows * field.height + (rows - 1) * gap).toBeCloseTo(700);
    });
});

describe('a row with a Fortschritt', () => {
    const need = (progress: boolean, scale: number): { width: number; height: number } =>
        pointsList({ count: 1, widths: NARROW_POINTS_WIDTHS, parts: { progress } }).rowNeed(
            'raster',
            { symbol: false, subline: false, progress },
            scale,
            24,
        );

    it('holds 4 px of track and a gap of 4 px under the value at Maßstab 1', () => {
        expect(need(true, 1).height - need(false, 1).height).toBeCloseTo(8);
        expect(need(true, 1).width).toBe(need(false, 1).width);
    });

    it('never lets the track fall below 3 px', () => {
        expect(need(true, 0.5).height - need(false, 0.5).height).toBeCloseTo(5);
    });
});
