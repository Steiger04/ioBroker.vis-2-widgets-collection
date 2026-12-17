import { describe, expect, it } from 'vitest';

import { designSizes, layoutPlan, startOf } from './sizePlan';

/** A toy type: a text of 13.75 px, so its least Maßstab is 0.8, and a picture beside or above it. */
const SIZES = designSizes({ text: 13.75 }, { texts: ['text'] });

const PLAN = layoutPlan<'beside' | 'above' | 'bare', { text: number }>({
    sizes: SIZES,
    ranks: [['beside', 'above'], ['bare']],
    voll: (layout, { scale }) =>
        ({
            beside: { width: 500 * scale, height: 250 * scale },
            above: { width: 250 * scale, height: 500 * scale },
            bare: { width: 200 * scale, height: 300 * scale },
        })[layout],
    einfach: ({ scale }) => ({ width: 125 * scale, height: 125 * scale }),
});

describe('the sizes of a design', () => {
    it('draw no text below 11 px and no control below its least edge', () => {
        expect(SIZES.least).toBe(0.8);
        expect(SIZES.at(SIZES.least).parts.text).toBe(11);
        expect(designSizes({ text: 22, button: 44 }, { texts: ['text'], controls: ['button'] }).least).toBe(40 / 44);
    });
});

describe('the plan of a type with layouts', () => {
    it('is Voll while a layout holds, then Einfach, then the tile', () => {
        expect(PLAN.stage({ width: 160, height: 240 })).toBe('voll');
        expect(PLAN.stage({ width: 159, height: 240 })).toBe('einfach');
        expect(PLAN.stage({ width: 99, height: 240 })).toBe('mini');
    });

    it('takes the first rank that holds, and of its layouts the one that draws larger', () => {
        const drawn = (width: number, height: number): unknown[] => {
            const { layout, sizes } = PLAN.plan('voll', { width, height });
            return [layout, sizes.scale];
        };
        expect(drawn(500, 420)).toEqual(['beside', 1]);
        expect(drawn(420, 500)).toEqual(['above', 1]);
        // The bare one would draw at 1 here, and still gives way to a layout that gives up less.
        expect(drawn(200, 420)).toEqual(['above', 0.8]);
        expect(drawn(199, 420)).toEqual(['bare', 0.995]);
    });

    it('draws the layout of the narrowest box at its least where the box holds none', () => {
        expect(PLAN.plan('voll', { width: 10, height: 10 })).toMatchObject({ layout: 'bare', sizes: { scale: 0.8 } });
        expect(PLAN.plan('einfach', { width: 10, height: 10 })).toMatchObject({ sizes: { scale: 0.8 } });
    });

    it('opens the dialog as high as the lowest layout its width holds', () => {
        expect(PLAN.dialogHeight({ width: 400, height: 0 })).toBe(200);
        expect(PLAN.dialogHeight({ width: 399, height: 0 })).toBe(240);
        expect(PLAN.dialogHeight({ width: 10, height: 0 })).toBe(240);
    });
});

describe('the Start-Anordnung', () => {
    const rule = {
        arrangement: () => PLAN.voll('beside'),
        headLines: { name: 1, second: 1 },
        stage: PLAN.stage,
        plan: PLAN.plan,
        draws: ({ layout }: ReturnType<typeof PLAN.plan>) => layout === 'beside',
    };

    it('is the least box that shows its layout', () => {
        expect(startOf(rule).least).toEqual({ width: 400, height: 200 });
        expect(startOf(rule).shows({ width: 200, height: 400 })).toBe(false);
    });

    it('is higher where the widget wants more of its picture', () => {
        expect(startOf({ ...rule, extraHeight: 30 }).least).toEqual({ width: 400, height: 230 });
    });
});
