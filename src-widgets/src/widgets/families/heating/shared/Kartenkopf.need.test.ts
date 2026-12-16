/**
 * The Kartenkopf's need at its interface (ADR-0123 Nachtrag 2026-11-29 K3): what it shows and its
 * sizes in, width and height out.
 *
 * @module widgets/families/heating/shared/Kartenkopf.need.test
 * @remarks
 * Worked by hand at the design (factor 1) in the standard theme (spacing 8 px, a text line of 1.5):
 * the name keeps 4 em of its 19 px (76 px) before its ellipsis; a chip takes its text at 0.6 em per
 * character of its 12.5 px, 2 × 1.5 units of padding (24 px), the triangle's 9 px and the 7 px gap
 * beside it — „Heizt“ 77.5 px, „Nicht erreichbar“ 160 px; a chip whose text is not known while
 * planning takes 140 px. Name line 24.7 px, with the second line 24.7 + 2 + 12.5 × 1.5 = 45.45 px.
 */
import { describe, expect, it } from 'vitest';

import { kartenkopfNeed, type KartenkopfShown } from './Kartenkopf';
import { kartenkopfSizes } from './kartenkopfSizes';

const MEASURES = { spacing: 8, textLine: 1.5 };
const SHORT = 'Heizt';
const LONG = 'Nicht erreichbar';

describe('kartenkopfNeed: width and height of what the Kartenkopf shows', () => {
    it.each<[string, KartenkopfShown, number, number]>([
        ['a row without chip', { form: 'zeile', chips: [] }, 76, 24.7],
        ['a row without chip, with the second line', { form: 'zeile', secondLine: true, chips: [] }, 76, 45.45],
        ['a row with a short chip', { form: 'zeile', chips: [SHORT] }, 165.5, 30],
        ['a row with a long chip', { form: 'zeile', chips: [LONG] }, 248, 30],
        ['a row with a long chip and the second line', { form: 'zeile', secondLine: true, chips: [LONG] }, 248, 45.45],
        [
            'a row with symbol, second line and a long chip',
            { form: 'zeile', symbol: true, secondLine: true, chips: [LONG] },
            304,
            45.45,
        ],
        ['a row with two chips, one unit apart', { form: 'zeile', chips: [SHORT, LONG] }, 333.5, 30],
        ['a row with a chip not known while planning', { form: 'zeile', chips: [null] }, 228, 30],
        ['stacked without chip, with the second line', { form: 'gestapelt', secondLine: true, chips: [] }, 76, 45.45],
        [
            'stacked with a short chip: the chip is wider than the name',
            { form: 'gestapelt', chips: [SHORT] },
            77.5,
            64.7,
        ],
        [
            'stacked with a long chip and the second line',
            { form: 'gestapelt', secondLine: true, chips: [LONG] },
            160,
            85.45,
        ],
        ['stacked with a chip not known while planning', { form: 'gestapelt', chips: [null] }, 140, 64.7],
    ])('%s', (_case, shown, width, height) => {
        const need = kartenkopfNeed(kartenkopfSizes(1), shown, MEASURES);

        expect(need.width).toBeCloseTo(width, 6);
        expect(need.height).toBeCloseTo(height, 6);
    });

    it('follows the damped factor: at 0.9 every measure is 0.9 of the design', () => {
        const need = kartenkopfNeed(kartenkopfSizes(0.9), { form: 'zeile', chips: [LONG] }, MEASURES);

        expect(need.width).toBeCloseTo(248 * 0.9, 6);
        expect(need.height).toBeCloseTo(30 * 0.9, 6);
    });

    it.each<[string, KartenkopfShown, number]>([
        // 20 characters of the 19 px name: 20 × 0.6 × 19 = 228 px, beyond the 76 px reserve.
        ['a row whose name stands unshortened', { form: 'zeile', chips: [], lines: { name: 20 } }, 228],
        // The second line's 40 characters of 12.5 px are 300 px, wider than the name's 228 px.
        [
            'a row whose second line stands unshortened, wider than its name',
            { form: 'zeile', secondLine: true, chips: [], lines: { name: 20, second: 40 } },
            300,
        ],
        // Without the second line shown its text takes no room.
        ['a row whose second line is not shown', { form: 'zeile', chips: [], lines: { name: 20, second: 40 } }, 228],
        // 5 characters are 57 px: the reserve stays the least.
        ['a short name keeps the reserve', { form: 'zeile', chips: [], lines: { name: 5 } }, 76],
        // Symbol 44 + 12 + 228 + 12 + the long chip's 160 px.
        [
            'a row with symbol, unshortened name and a chip',
            { form: 'zeile', symbol: true, chips: [LONG], lines: { name: 20 } },
            456,
        ],
        ['stacked: the unshortened name is the widest', { form: 'gestapelt', chips: [LONG], lines: { name: 20 } }, 228],
    ])('%s: its lines take their texts', (_case, shown, width) => {
        expect(kartenkopfNeed(kartenkopfSizes(1), shown, MEASURES).width).toBeCloseTo(width, 6);
    });

    it("counts the chip's padding and the gaps in the theme's spacing unit", () => {
        // 10 px a unit: padding 30 px and the gap 15 px — 6 + 3 px more than at 8 px.
        const need = kartenkopfNeed(
            kartenkopfSizes(1),
            { form: 'zeile', chips: [SHORT] },
            { ...MEASURES, spacing: 10 },
        );

        expect(need.width).toBeCloseTo(165.5 + 9, 6);
    });
});
