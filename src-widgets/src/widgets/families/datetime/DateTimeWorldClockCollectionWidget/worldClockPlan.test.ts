/**
 * What the Weltzeit shows in its box, how it lays out its lines and how large: from the box, the settings and the
 * widths of its texts, never from the time it is (ADR-0122).
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/worldClockPlan.test
 * @remarks
 * Counted with narrow letters ({@link NARROW_WORLD_CLOCK_WIDTHS}) where nothing says otherwise; the boxes are those
 * the plan reads, inside frame and Inhaltsabstand.
 */
import { describe, expect, it } from 'vitest';

import { hasMiniDialog } from '@/widgets/families/datetime/shared/leftOutReasons';
import type { ListPlan } from '@/widgets/families/datetime/shared/listPlan';
import { fixedTextWidths } from '@/widgets/families/datetime/shared/textWidths';
import { readWorldClockData } from './worldClockFields';
import { NARROW_WORLD_CLOCK_WIDTHS } from '@/testing/worldClockTextWidths';
import { cappedStage } from '@/widgets/families/shared/stageRule';
import {
    DAY_STRIP,
    NAME_FONT,
    plannedListOf,
    SUBLINE_FONT,
    stripHeightOf,
    stripScaleOf,
    WORLD_CLOCK_LEFT_OUT,
    worldClockPlan,
    worldClockStage,
    worldClockTexts,
    type LineParts,
    type WorldClockInput,
} from './worldClockPlan';

/** The Start-Anordnung's settings: four Orte with Unterzeile and Tagesleiste. */
const FOUR: WorldClockInput = {
    data: readWorldClockData({ ortAnzahl: 4 }),
    lang: 'de',
    textWidths: NARROW_WORLD_CLOCK_WIDTHS,
};

/** Four Orte with other settings. */
const fourWith = (data: Record<string, unknown>): WorldClockInput => ({
    ...FOUR,
    data: readWorldClockData({ ortAnzahl: 4, ...data }),
});

/** The plan of a box as the widget draws it: in the stage the box allows, capped by `ansicht`; the tile in Einfach. */
const planIn = (width: number, height: number, input: WorldClockInput = FOUR): ListPlan<LineParts> => {
    const box = { width, height };
    const stage = cappedStage(worldClockStage(box, input), input.data.ansicht);
    return worldClockPlan(stage === 'mini' ? 'einfach' : stage, box, input);
};

/** What a box shows, as one reads it: the stage, the Orte, the parts of their lines. */
const shownIn = (width: number, height: number, input: WorldClockInput = FOUR): string => {
    const box = { width, height };
    const { places, parts } = planIn(width, height, input);
    return [worldClockStage(box, input), `${places} Orte`, parts.strip && 'strip', parts.subline && 'subline']
        .filter(Boolean)
        .join(' ');
};

/** How a box lays the lines out: form and columns × rows. */
const laidOutIn = (width: number, height: number, input: WorldClockInput = FOUR): string => {
    const { form, columns, rows } = planIn(width, height, input);
    return `${form} ${columns}×${rows}`;
};

/** What the boxes from high to low show, each content once, in the order they go. */
function stepsDown(width: number, input: WorldClockInput = FOUR): string[] {
    const steps: string[] = [];
    for (let height = 700; height >= 10; height -= 1) {
        const shown = shownIn(width, height, input);
        if (steps.at(-1) !== shown) {
            steps.push(shown);
        }
    }
    return steps;
}

/** What goes in the order of the Spec: each content once. */
const ORDER = [
    'voll 4 Orte strip subline',
    'einfach 4 Orte subline',
    'einfach 4 Orte',
    'einfach 3 Orte',
    'einfach 2 Orte',
    'einfach 1 Orte',
    'mini 1 Orte',
];

describe('what goes first where room is short', () => {
    it('is the Tagesleiste (the end of Voll), then the Unterzeile, then Orte from the end down to one, then the tile', () => {
        // 200 px wide: three Orte stand in a row where four no longer do.
        expect(stepsDown(200)).toEqual(ORDER.filter(step => step !== 'einfach 1 Orte'));
        // 110 px wide: one Ort stands where two no longer do.
        expect(stepsDown(110)).toEqual(ORDER.filter(step => step !== 'einfach 3 Orte'));
    });

    it('goes in that order in every width, from the tile to the wall tablet', () => {
        for (const width of [110, 140, 160, 200, 240, 272, 320, 436, 620, 900, 1280]) {
            const indices = stepsDown(width).map(step => ORDER.indexOf(step));
            expect([width, indices.every((index, at) => index > (indices[at - 1] ?? -1))]).toEqual([width, true]);
        }
    });

    it('keeps the Tagesleiste in the canvas square, gives it up first in the strip, holds four Orte in the tile', () => {
        expect(shownIn(240, 240)).toBe('voll 4 Orte strip subline');
        expect(shownIn(436, 96)).toBe('einfach 4 Orte subline');
        expect(shownIn(110, 110)).toBe('einfach 4 Orte');
    });

    it('starts with the Unterzeile where the Tagesleiste is off, with the Kernzeilen where both are', () => {
        const withoutStrip = fourWith({ tagesleisteZeigen: false });
        const withoutBoth = fourWith({ tagesleisteZeigen: false, unterzeileZeigen: false });
        const withoutSubline = fourWith({ unterzeileZeigen: false });

        expect(stepsDown(200, withoutStrip).slice(0, 2)).toEqual(['voll 4 Orte subline', 'einfach 4 Orte']);
        expect(stepsDown(200, withoutSubline).slice(0, 2)).toEqual(['voll 4 Orte strip', 'einfach 4 Orte']);
        expect(stepsDown(200, withoutBoth).slice(0, 2)).toEqual(['voll 4 Orte', 'einfach 3 Orte']);
    });
});

describe('the stage', () => {
    it('is the Kernzeilen of every Ort in `ansicht` `einfach`, however large the box', () => {
        expect(shownIn(900, 1200, fourWith({ ansicht: 'einfach' }))).toBe('einfach 4 Orte');
    });

    it('holds the widest Unterzeile measured in Chrome in any of the eleven languages with its fixed width', () => {
        // Inter, the widest font measured, in Portuguese.
        expect(fixedTextWidths(worldClockTexts(FOUR)).subline).toBeGreaterThanOrEqual(15.59);
    });

    it('is Voll in a field 320 px wide, before any text is measured', () => {
        // Frame and Inhaltsabstand take 48 px; the widest texts in the language with the longest, AM and PM.
        const settings = { ...FOUR, lang: 'en', data: readWorldClockData({ ortAnzahl: 4, stundenformat: 'h12' }) };
        const widest = { ...settings, textWidths: fixedTextWidths(worldClockTexts(settings)) };

        expect(shownIn(272, 600, widest)).toBe('voll 4 Orte strip subline');
    });

    it('is Voll in a field 320 px wide as a Raster of one column where a lying line is too wide', () => {
        // Verdana in Portuguese: the widest Unterzeile is 17.2 em.
        const settings = { ...FOUR, lang: 'en', data: readWorldClockData({ ortAnzahl: 4, stundenformat: 'h12' }) };
        const wide = { ...settings, textWidths: { ...fixedTextWidths(worldClockTexts(settings)), subline: 17.2 } };

        expect(shownIn(272, 600, wide)).toBe('voll 4 Orte strip subline');
        expect(laidOutIn(272, 600, wide)).toBe('raster 1×4');
    });

    it('plans one place for the Ruhetext, as for one Ort, and opens nothing: nothing is set up', () => {
        const none = fourWith({ ortAnzahl: 0 });
        const one = fourWith({ ortAnzahl: 1 });

        for (const [width, height] of [
            [272, 400],
            [240, 60],
            [110, 40],
        ]) {
            const box = { width, height };
            expect(planIn(width, height, none)).toEqual(planIn(width, height, one));
            expect(
                hasMiniDialog(WORLD_CLOCK_LEFT_OUT, worldClockStage(box, none), box, plannedListOf(none), false),
            ).toBe(false);
        }
    });
});

describe('the measures', () => {
    /** Boxes from the tile to the wall tablet. */
    const BOXES: [number, number][] = [
        [110, 110],
        [140, 76],
        [240, 240],
        [272, 360],
        [436, 96],
        [620, 380],
        [1280, 200],
        [1280, 800],
    ];

    it('keep every time at least 1.5 times as large as the name, the name and the Unterzeile at 11 px or more', () => {
        for (const [width, height] of BOXES) {
            const { valueFont, scale, parts } = planIn(width, height);
            const name = NAME_FONT * scale;
            expect([width, height, valueFont >= 1.5 * name, name >= 11]).toEqual([width, height, true, true]);
            if (parts.subline) {
                expect([width, height, SUBLINE_FONT * scale >= 11]).toEqual([width, height, true]);
            }
        }
    });

    it('draw the Tagesleiste with a band of 6 px or more and a Jetzt-Marke that reaches 3 px beyond it, its light core wider than its edges', () => {
        for (const [width, height] of BOXES) {
            const { scale, parts } = planIn(width, height);
            if (parts.strip) {
                const grown = stripScaleOf(scale);
                const { band, edge, reach } = DAY_STRIP;
                expect([
                    width,
                    height,
                    band * grown >= 6,
                    edge * grown >= 1.5,
                    reach * grown >= 3,
                    band + 2 * reach - 2 * edge > 2 * edge,
                ]).toEqual([width, height, true, true, true, true]);
            }
        }
        // It grows with the Maßstab.
        expect(stripHeightOf(2)).toBe(2 * stripHeightOf(1));
    });

    it('give every line the same height in a box', () => {
        const { field, rows, gap } = planIn(272, 600);
        expect(rows * field.height + (rows - 1) * gap).toBeCloseTo(600);
    });
});
