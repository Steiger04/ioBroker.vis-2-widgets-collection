/**
 * The plan rule of the lists at its interface: from a box and what a type hands in — its ladder of row parts, the
 * number of rows set up and the need of a row per form — to the form, the columns, the places, the Maßstab and the
 * value's size.
 *
 * @module widgets/families/datetime/shared/listPlan.test
 * @remarks
 * Pinned with an example type whose row grows linearly with the Maßstab `s` and the value's size `v`, its name 14 px
 * at Maßstab 1 (the value at least 21 px there; 28 px is what an arrangement keeps for it before it grows):
 * - Liste: `80s` name (+ `30s` icon) beside `3v` value; as high as name (+ `15s` Unterzeile) or `1.25v`, whichever
 *   is higher, (+ `10s` band below);
 * - Raster: as wide as the name (+ icon) or the value; name, value (+ Unterzeile, + band) stacked.
 *
 * Fields are `16s` apart. Every number below is counted by hand from these; the value's size is found to a
 * thousandth of its least, so it is checked to 0.05 px.
 */
import { describe, expect, it } from 'vitest';

import type { MeasuredBox, SizeStage } from '@/widgets/families/shared/stageRule';
import { hasMiniDialog } from './leftOutReasons';
import { listLeftOut } from './listLeftOut';
import { listDialogHeight, listLeastBox, listPlan, listStage, type ListRung, type PlannedList } from './listPlan';

/** The parts of the example's rows. */
interface Parts {
    readonly icon?: boolean;
    readonly below?: boolean;
    readonly band?: boolean;
}

const box = (width: number, height: number): MeasuredBox => ({ width, height });

/** The example's row: see the module's remarks. Without a name (`nameAside` null) a standing row is its value. */
const rowNeed: PlannedList<Parts>['rowNeed'] = (form, { icon, below, band }, s, v, nameAside = 0) => {
    const name = nameAside === null ? 0 : 80 * s + (icon ? 30 * s : 0) + nameAside;
    const nameHeight = nameAside === null ? 0 : 20 * s;
    const under = (below ? 15 * s : 0) + (band ? 10 * s : 0);
    return form === 'liste'
        ? { width: name + 3 * v, height: Math.max(20 * s + (below ? 15 * s : 0), 1.25 * v) + (band ? 10 * s : 0) }
        : { width: Math.max(name, 3 * v), height: nameHeight + 1.25 * v + under };
};

/** A rung of the example's ladder at least Maßstab 1. */
const rung = (parts: Parts, leavesOut: boolean): ListRung<Parts> => ({ parts, least: 1, leavesOut });

/** The ladder of a Weltzeit: the band goes, there Voll ends; then the Unterzeile; Kernzeilen remain. */
const WORLD = [rung({ band: true, below: true }, false), rung({ below: true }, true), rung({}, true)] as const;

/** The ladder of the Zeitpunkte: the icon goes first and counts not; then the Unterzeile, there Voll ends. */
const POINTS = [rung({ icon: true, below: true }, false), rung({ below: true }, false), rung({}, true)] as const;

/** Kernzeilen alone: nothing to leave out. */
const CORE = [rung({}, false)] as const;

/** The same ladder from where the band has gone. */
const WITHOUT_BAND = [WORLD[1], WORLD[2]] as const;

const list = (count: number, ladder: PlannedList<Parts>['ladder'] = WORLD): PlannedList<Parts> => ({
    ladder,
    count,
    nameFont: 14,
    rowNeed,
});

/** What the family makes of a plan (`listLeftOut`): the band and the Unterzeile count, the icon does not. */
const LEFT_OUT = listLeftOut<Parts>(['band', 'below']);

/** Whether a list shows less than is set up in a stage and box: then its Mini-Dialog exists. */
const opens = (stage: SizeStage, at: MeasuredBox, planned: PlannedList<Parts>): boolean =>
    hasMiniDialog(LEFT_OUT, stage, at, planned, false);

describe('listPlan: the choice', () => {
    it('takes the fuller content before the larger value', () => {
        // 400 × 60, one place: with the band in a Liste at Maßstab 1.333 the value has 37.34 px; without the band it
        // would have 48 px (Maßstab 1.714).
        const plan = listPlan('voll', box(400, 60), list(1));
        expect(plan).toMatchObject({ form: 'liste', columns: 1, places: 1, parts: { band: true, below: true } });
        expect(plan.valueFont).toBeCloseTo(37.34, 1);
        expect(listPlan('einfach', box(400, 60), list(1, WITHOUT_BAND)).valueFont).toBeCloseTo(48, 1);
    });

    it('takes the largest value, not the largest Maßstab', () => {
        // Two places, a name two lines high, 300 × 150: a Liste in one column draws its values at 50 px (Maßstab
        // 1.562); a Raster in two columns would draw at the larger Maßstab 1.63, its values at 45.65 px.
        const tall: PlannedList<Parts> = {
            ...list(2, CORE),
            rowNeed: (form, _parts, s, v) =>
                form === 'liste'
                    ? { width: 80 * s + 3 * v, height: Math.max(40 * s, 1.25 * v) }
                    : { width: Math.max(80 * s, 3 * v), height: 40 * s + 1.25 * v },
        };
        const plan = listPlan('voll', box(300, 150), tall);
        expect(plan).toMatchObject({ form: 'liste', columns: 1, rows: 2, scale: 1.562 });
        expect(plan.valueFont).toBeCloseTo(50, 1);
    });

    it('takes the Liste before the Raster when both draw the value as large', () => {
        const same: PlannedList<Parts> = {
            ...list(1, CORE),
            rowNeed: (_form, _parts, s, v) => rowNeed('liste', {}, s, v),
        };
        expect(listPlan('voll', box(300, 100), same)).toMatchObject({ form: 'liste', columns: 1 });
    });

    it('takes the Liste before the Raster even with more columns', () => {
        // Two places in a square: the Liste's row is tall, the Raster's the same lying down; a Liste in two columns
        // and a Raster in one draw the value alike, and better than either does the other way round.
        const turned: PlannedList<Parts> = {
            ...list(2, CORE),
            rowNeed: (form, _parts, _s, v) =>
                form === 'liste' ? { width: 1.25 * v, height: 3 * v } : { width: 3 * v, height: 1.25 * v },
        };
        expect(listPlan('voll', box(300, 300), turned)).toMatchObject({ form: 'liste', columns: 2, rows: 1 });
    });

    it('takes fewer columns before more when they draw the value as large', () => {
        // A square row in a square box: one column of two rows and two columns of one row are the same turned.
        const square: PlannedList<Parts> = {
            ...list(2, CORE),
            rowNeed: (form, _parts, _s, v) =>
                form === 'liste' ? { width: 2 * v, height: 2 * v } : { width: 5 * v, height: 5 * v },
        };
        expect(listPlan('voll', box(300, 300), square)).toMatchObject({ form: 'liste', columns: 1, rows: 2 });
    });
});

describe('listPlan: a Raster with any number of columns', () => {
    it("in one row of three, the canvas's Quer", () => {
        // 436 × 96, three places: a Liste holds only in two columns (values 31.26 px at Maßstab 1.116), the Raster in
        // one row draws them at 42.99 px (Maßstab 1.535).
        const plan = listPlan('voll', box(436, 96), list(3, CORE));
        expect(plan).toMatchObject({ form: 'raster', columns: 3, rows: 1, places: 3, scale: 1.535 });
        expect(plan.valueFont).toBeCloseTo(42.99, 1);
    });

    it.each([
        // Six places, 600 × 240: three columns of two rows draw the values at 53.35 px; a Liste in two columns at
        // 48.84, six fields in one row at 28.77.
        ['in two rows', box(600, 240), { columns: 3, rows: 2, scale: 1.904 }, 53.35],
        // 900 × 96: one row of six fields, 43.15 px; a Liste in three columns of two rows at 31.26.
        ['in one row', box(900, 96), { columns: 6, rows: 1, scale: 1.541 }, 43.15],
    ])('%s', (_case, at, arranged, value) => {
        const plan = listPlan('voll', at, list(6, CORE));
        expect(plan).toMatchObject({ form: 'raster', places: 6, ...arranged });
        expect(plan.valueFont).toBeCloseTo(value, 1);
    });
});

describe('listPlan: what the ladder says', () => {
    it.each([
        // 150 × 50, one place: the icon has no room in either form, the row without it holds as a Liste.
        ['Voll without an icon, which counts not', box(150, 50), list(1, POINTS), 'voll', { below: true }, 1, false],
        // 300 × 40, one place: the band has no room, the Unterzeile has.
        ['Einfach without the band, which counts', box(300, 40), list(1), 'einfach', { below: true }, 1, true],
        // 200 × 70, four places: two Kernzeilen hold, three do not; two rows with their Unterzeile would, but places go
        // only from the Kernzeilen.
        ['Einfach with places gone from the end', box(200, 70), list(4), 'einfach', {}, 2, true],
    ])('%s', (_case, at, planned, stage, parts, places, less) => {
        expect(listStage(at, planned)).toBe(stage);
        const plan = listPlan(stage as 'voll', at, planned);
        expect(plan).toMatchObject({ places });
        expect(opens(stage as 'voll', at, planned)).toBe(less);
        expect(plan.parts).toEqual(parts);
    });

    it('is Mini where not one Kernzeile holds', () => {
        expect(listStage(box(140, 30), list(4))).toBe('mini');
    });

    it('draws one Kernzeile in a Liste where the stage has no room', () => {
        const plan = listPlan('einfach', box(140, 30), list(4));
        expect(plan).toMatchObject({ form: 'liste', columns: 1, places: 1, scale: 1 });
        expect(opens('einfach', box(140, 30), list(4))).toBe(true);
        expect(plan.parts).toEqual({});
    });
});

describe('listPlan: Kernzeilen alone (`ansicht: einfach`)', () => {
    const large = box(1000, 1000);

    it('shows every place as a Kernzeile, however large the box', () => {
        expect(listPlan('einfach', large, list(3)).parts).toEqual({ below: true });
        const plan = listPlan('einfach', large, { ...list(3), coreOnly: true });
        expect(plan).toMatchObject({ places: 3 });
        expect(opens('einfach', large, { ...list(3), coreOnly: true })).toBe(true);
        expect(plan.parts).toEqual({});
    });

    it('shows no less than is set up where the Kernzeilen are all there is', () => {
        expect(listPlan('einfach', large, { ...list(3, CORE), coreOnly: true })).toMatchObject({ places: 3 });
        expect(opens('einfach', large, { ...list(3, CORE), coreOnly: true })).toBe(false);
    });

    it('still goes from the end where the places have no room', () => {
        expect(listPlan('einfach', box(200, 70), { ...list(4), coreOnly: true })).toMatchObject({ places: 2 });
    });
});

describe('listPlan: an empty list', () => {
    it('keeps one place for its Ruhetext and shows Voll', () => {
        const empty = list(0);
        expect(listStage(box(300, 100), empty)).toBe('voll');
        expect(listPlan('voll', box(300, 100), empty)).toMatchObject({ places: 1, columns: 1, rows: 1 });
        expect(opens('voll', box(300, 100), empty)).toBe(false);
    });

    it('shows no less than is set up where its Ruhetext stands without what it would leave out: nothing is set up', () => {
        // 300 × 40: the band has no room, so Einfach; but there is no row to have one.
        expect(listPlan('einfach', box(300, 40), list(0))).toMatchObject({ places: 1 });
        expect(opens('einfach', box(300, 40), list(0))).toBe(false);
        expect(opens('einfach', box(1000, 1000), { ...list(0), coreOnly: true })).toBe(false);
    });
});

describe('listPlan: the tile', () => {
    // The open symbol beside the name: 1.3 em of the name (14 px at Maßstab 1), so 18.2 px at Maßstab 1.

    it('stands the first place as a Kernzeile, its name above its value, as large as the tile holds', () => {
        // 120 × 100, one place without parts: above its least Maßstab the value keeps 28s, so the width holds Maßstab
        // 120 / 84; the value fills the width then, 40 px.
        const plan = listPlan('mini', box(120, 100), list(1, CORE));
        expect(plan).toMatchObject({ form: 'raster', columns: 1, places: 1, named: true, scale: 1.428 });
        expect(plan.parts).toEqual({});
        expect(plan.valueFont).toBeCloseTo(40, 1);
    });

    it('opens nothing and shows no open symbol where it leaves out nothing', () => {
        expect(listPlan('mini', box(120, 100), list(1, CORE))).toMatchObject({ open: false });
        expect(opens('mini', box(120, 100), list(1, CORE))).toBe(false);
    });

    it('opens the rest beside its name where places or parts are left out', () => {
        // Three places; with the open symbol the name needs 98.2 px at Maßstab 1.
        expect(listPlan('mini', box(200, 100), list(3, CORE))).toMatchObject({ named: true, open: true });
        expect(opens('mini', box(200, 100), list(3, CORE))).toBe(true);
        expect(listPlan('mini', box(200, 100), list(1))).toMatchObject({ named: true, open: true });
        expect(opens('mini', box(200, 100), list(1))).toBe(true);
    });

    it('keeps its name without the open symbol where only the name has room, and still opens', () => {
        // 90 px: the name holds (80 px), with the symbol (98.2 px) it does not.
        expect(listPlan('mini', box(90, 60), list(2, CORE))).toMatchObject({ named: true, open: false });
        expect(opens('mini', box(90, 60), list(2, CORE))).toBe(true);
    });

    it('drops its name below 11 px, keeps the value however small, and opens it then', () => {
        // 70 × 60: no name of 80 px; the value alone holds 70 / 3 px.
        const plan = listPlan('mini', box(70, 60), list(1, CORE));
        expect(plan).toMatchObject({ named: false, open: false, places: 1 });
        expect(opens('mini', box(70, 60), list(1, CORE))).toBe(true);
        expect(plan.valueFont).toBeCloseTo(70 / 3, 1);
        expect(listPlan('mini', box(20, 10), list(1, CORE)).valueFont).toBeCloseTo(20 / 3, 1);
    });

    it('breaks the value onto two lines where it grows clearly by that, and only there', () => {
        // The value in two lines: half as wide, twice as high. On 70 × 60 one line holds 70 / 3 px; in two lines the
        // height holds 60 / 2.5 px, hardly more: it stays in one line. On 70 × 90 the two lines hold 36 px.
        const wrapped: PlannedList<Parts>['rowNeed'] = (form, parts, s, v, nameAside = 0) => {
            const bare = rowNeed(form, parts, s, 0, nameAside);
            return { width: Math.max(bare.width, 1.5 * v), height: bare.height + 2.5 * v };
        };
        const breaking = { ...list(1, CORE), wrapped };
        expect(listPlan('mini', box(70, 60), breaking)).toMatchObject({ wrapped: false, named: false });
        const tall = listPlan('mini', box(70, 90), breaking);
        expect(tall).toMatchObject({ wrapped: true, named: false });
        expect(tall.valueFont).toBeCloseTo(36, 1);
        // A name that holds stays: it never goes for a larger value.
        expect(listPlan('mini', box(90, 60), breaking)).toMatchObject({ named: true });
        // Without a drawing in two lines, and off the tile, it keeps one.
        expect(listPlan('mini', box(70, 90), list(1, CORE))).toMatchObject({ wrapped: false });
        expect(listPlan('einfach', box(300, 90), breaking)).toMatchObject({ wrapped: false });
    });

    it('opens nothing for a list without places, whatever its tile leaves out', () => {
        expect(listPlan('mini', box(70, 60), list(0))).toMatchObject({ named: false });
        expect(opens('mini', box(70, 60), list(0))).toBe(false);
        expect(listPlan('mini', box(200, 100), list(0))).toMatchObject({ named: true, open: false });
        expect(opens('mini', box(200, 100), list(0))).toBe(false);
    });
});

describe('listPlan: the Mini-Dialog and the Start-Anordnung', () => {
    it.each([
        // Three rows with band and Unterzeile at Maßstab 1: a lying row is 143 × 45 px, a standing one 80 × 71.25.
        ['a Liste where it is wide enough', 300, 'liste', 3 * 45 + 2 * 16],
        ['a Raster where the Liste is too wide', 120, 'raster', 3 * 71.25 + 2 * 16],
    ])('shows everything in one column: %s', (_case, width, form, height) => {
        expect(listDialogHeight(box(width, 100), list(3))).toBe(height);
        const plan = listPlan('dialog', box(width, height), list(3));
        expect(plan).toMatchObject({ form, columns: 1, places: 3 });
        expect(plan.parts).toEqual({ band: true, below: true });
    });

    it('stays in one column in a dialog with room for more', () => {
        expect(listPlan('dialog', box(1000, 400), list(3))).toMatchObject({ columns: 1, places: 3 });
    });

    it('has the least box of everything in a Liste of one column', () => {
        expect(listLeastBox(list(3))).toEqual({ width: 143, height: 167 });
        expect(listStage(listLeastBox(list(3)), list(3))).toBe('voll');
        expect(listPlan('voll', listLeastBox(list(3)), list(3))).toMatchObject({
            form: 'liste',
            columns: 1,
            places: 3,
        });
    });
});
