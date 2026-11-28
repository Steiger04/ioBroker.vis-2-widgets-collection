/**
 * The Fußbodenheizung's size rule and arrangement plan at their interface (ADR-0122 Nachtrag „Maßstab
 * und Anordnungswahl“, Nachtrag 2026-11-28).
 *
 * @module HeatingFloorCollectionWidget/floorHeatingStages.plan.test
 * @remarks
 * One pure function from the stage, the box and what the content shows (circuits, zones, chips) to
 * the Maßstab and the sizes of every part. The thresholds follow from the content's need at the
 * least Maßstab, worked by hand below (spacing 8 px, a text line of 1.5, text widths at 0.6 em per
 * character; the Kartenkopf by its need — a name reserve of 4 em, the chips from their texts):
 *
 * - Voll's least Maßstab is 11 / 12 (the bar label and the detail labels, 12 px; ± 44 px only bind
 *   at 40 / 44). With twelve circuits a bar needs the width of „Kreis 12“ at the label's font,
 *   8 × 0.6 × 12 = 57.6 px, so the row needs 12 × 57.6 + 11 × 8 = 779.2 px at the design and
 *   714.27 px at the least Maßstab. Its height there: the Kartenkopf (45.45 px damped to 43.98),
 *   three gaps of 12 px (33), the bars' value, track and label (138 → 126.5), one row of zone
 *   buttons (44 → 40.33) and the detail bar (68 → 62.33): 306.14 px.
 * - Einfach's least Maßstab is 11 / 14 (the row's name). A row needs 215.5 px at the design
 *   (169.3 px at the least); the Kartenkopf row (its name, with a chip the chip's height) and one
 *   row 60.26 px of height (65.1 px with a chip).
 *
 * The start size (1000 × 524 px outer) gives 976 × 460 px of Content-Box in the standard frame and
 * 952 × 436 px inside the standard Inhaltsabstand — Voll with the longest bar label of every
 * interface language („Circuito 12“ needs 951.87 px).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { tileArea } from '../lib/heating/SizeStages';
import {
    FLOOR_HEATING_START_SHAPE,
    FLOOR_HEATING_START_SIZE,
    floorHeatingLeastBox,
    floorHeatingPlan,
    floorHeatingStage,
    type FloorHeatingShapeInput,
} from './floorHeatingStages';

/** The card's inset, the frame's header and footer line flat at 20 px each, the base padding on both sides. */
const contentBoxOf = (width: number, height: number): { width: number; height: number } => ({
    width: width - 8 - 16,
    height: height - 8 - 2 * 20 - 16,
});

/** The standard Inhaltsabstand (1.5 units of 8 px) on both sides. */
const INHALTSABSTAND = 2 * 12;

/** Twelve circuits and four zones, as the design. */
const START: FloorHeatingShapeInput = FLOOR_HEATING_START_SHAPE;

const stageOf = (width: number, height: number, shape: FloorHeatingShapeInput = START): string =>
    floorHeatingStage({ width, height }, shape);

describe('Startstufe: the Fußbodenheizung starts in Voll (spec „Fußbodenheizung (Typ)“ → Startgröße)', () => {
    it('starts at the Voll design size plus the standard Inhaltsabstand: 1000 × 524 px', () => {
        expect(FLOOR_HEATING_START_SIZE).toEqual({ width: 1000, height: 524 });
        expect(START).toMatchObject({ circuits: 12, zones: 4 });
    });

    it('reaches Voll from the start size inside the standard Inhaltsabstand with twelve circuits and four zones', () => {
        const box = contentBoxOf(1000, 524);
        const content = { width: box.width - INHALTSABSTAND, height: box.height - INHALTSABSTAND };

        expect(content).toEqual({ width: 952, height: 436 });
        expect(stageOf(content.width, content.height)).toBe('voll');
    });
});

describe('Startstufe in every interface language: the real texts the plan measures', () => {
    const I18N_DIR = resolve(process.cwd(), 'src', 'i18n');
    const LANGUAGES = readdirSync(I18N_DIR).filter(file => file.endsWith('.json'));
    /** A translation with its `%s` filled in order, as the host's `t` fills them. */
    const fill = (text: string, ...args: string[]): string => args.reduce((out, arg) => out.replace('%s', arg), text);

    it('reads all eleven language files', () => {
        expect(LANGUAGES).toHaveLength(11);
    });

    it.each(LANGUAGES)(
        '%s: reaches Voll from the start size with the longest bar label and both chips at their longest',
        file => {
            const words = JSON.parse(readFileSync(resolve(I18N_DIR, file), 'utf8')) as Record<string, string>;
            const { circuits, zones } = START;
            const box = contentBoxOf(FLOOR_HEATING_START_SIZE.width, FLOOR_HEATING_START_SIZE.height);
            const shape: FloorHeatingShapeInput = {
                ...START,
                // „Kreis 12“: the label of the last circuit, as the content counts it.
                labelChars: fill(words.heating_kreis, String(circuits)).length,
                // „12 von 12 Kreisen offen“ and „4 Meldungen“: every zone with a Meldung.
                chips: [
                    fill(words.heating_kreise_geoeffnet, String(circuits), String(circuits)),
                    fill(words.heating_meldungen, String(zones)),
                ],
            };

            expect(stageOf(box.width - INHALTSABSTAND, box.height - INHALTSABSTAND, shape)).toBe('voll');
        },
    );
});

describe('floorHeatingStage: Voll holds while bars, zone buttons and detail bar fit at the least Maßstab', () => {
    it('holds Voll from 714.27 × 306.14 px with twelve circuits and four zones', () => {
        expect(stageOf(715, 307)).toBe('voll');
        expect(stageOf(714, 307)).toBe('einfach');
        expect(stageOf(715, 306)).toBe('einfach');
        expect(floorHeatingLeastBox('voll', START)).toEqual({
            width: expect.closeTo(714.27, 2),
            height: expect.closeTo(306.14, 2),
        });
    });

    it('counts a second row of zone buttons where they wrap: eight zones need 47.67 px more', () => {
        const eight = { ...START, zones: 8 };

        expect(stageOf(715, 354, eight)).toBe('voll');
        expect(stageOf(715, 353, eight)).toBe('einfach');
    });

    it('lets fewer circuits hold Voll narrower, down to what the detail bar needs (624.25 px)', () => {
        const four = { circuits: 4, zones: 2 };

        expect(stageOf(625, 307, four)).toBe('voll');
        expect(stageOf(624, 307, four)).toBe('einfach');
    });

    it('takes the bar width from the longest circuit label: „Circuit 12“ needs 10 characters', () => {
        // 12 × 10 × 0.6 × 12 + 11 × 8 = 952 px at the design, 872.67 px at the least Maßstab.
        const english = { ...START, labelChars: 10 };

        expect(stageOf(873, 307, english)).toBe('voll');
        expect(stageOf(872, 307, english)).toBe('einfach');
    });
});

describe('floorHeatingStage: Einfach holds while the Kartenkopf row and one zone row fit', () => {
    it('holds Einfach from 169.3 × 60.26 px without a chip, below it the tile', () => {
        // The Kartenkopf row is its name line alone (24.7 px, damped to 22.54), a gap (9.43), a row (28.29).
        expect(stageOf(170, 61)).toBe('einfach');
        expect(stageOf(169, 61)).toBe('mini');
        expect(stageOf(170, 60)).toBe('mini');
    });

    it('counts the chips of the Kartenkopf row: „4 of 6 circuits open“ (20 characters) needs 253.75 px', () => {
        // The name's reserve of 4 em (69.37 px damped), a gap (10.95) and the chip (173.42).
        const chipped = { ...START, chips: ['4 of 6 circuits open'] };

        expect(stageOf(254, 66, chipped)).toBe('einfach');
        expect(stageOf(253, 66, chipped)).toBe('mini');
    });
});

describe('floorHeatingPlan: the Maßstab of an arrangement and its bounds', () => {
    it('draws the start box at the largest Maßstab its bars fit: 896 / 779.2 = 1.149', () => {
        const plan = floorHeatingPlan('voll', { width: 896, height: 436 }, START);

        expect(plan.sizes.scale).toBeCloseTo(1.149, 3);
        expect(plan.sizes.design.step).toBeCloseTo(44 * 1.149, 2);
    });

    it('draws at most at Maßstab 2.0 in a very large box', () => {
        const plan = floorHeatingPlan('voll', { width: 3000, height: 2000 }, START);

        expect(plan.sizes.scale).toBe(2);
        expect(plan.sizes.design.step).toBe(88);
    });

    it('keeps ± at 40 px and no text below 11 px at Voll’s least box', () => {
        const { sizes } = floorHeatingPlan('voll', { width: 715, height: 307 }, START);
        const { design, head } = sizes;

        expect(design.step).toBeGreaterThanOrEqual(40);
        expect(
            Math.min(
                design.barValue,
                design.barLabel,
                design.zoneName,
                design.zoneActual,
                design.detailName,
                design.detailLabel,
                design.detailValue,
                design.setpointValue,
                head.name,
                head.second,
                head.chipFont,
            ),
        ).toBeGreaterThanOrEqual(11);
    });

    it('gives the zone buttons one width from the plan: 180.6 px at the design', () => {
        expect(floorHeatingPlan('voll', { width: 779.2, height: 600 }, START).sizes.zoneWidth).toBeCloseTo(180.6, 1);
    });

    it('scales Einfach up as long as every row fits, else keeps the least Maßstab and scrolls', () => {
        const few = floorHeatingPlan('einfach', { width: 400, height: 200 }, START);
        // 24.7 px of name line damped, a gap of 12 px and four rows of 36 px fill 200 px at 1.116.
        expect(few.sizes.scale).toBeCloseTo(1.116, 3);

        const many = floorHeatingPlan('einfach', { width: 400, height: 200 }, { ...START, zones: 12 });
        expect(many.sizes.scale).toBeCloseTo(11 / 14, 3);
    });
});

describe('floorHeatingPlan: the count tile', () => {
    /** „4 of 6“ with the quiet footer line. */
    const FOUR_OF_SIX = { main: '4 of 6', line: { text: 'circuits open' } };

    it('shows „k von b“ and the footer line where both fit', () => {
        const plan = floorHeatingPlan('mini', tileArea({ width: 150, height: 94 }), { tile: FOUR_OF_SIX });

        expect(plan.tile.footer).toBeDefined();
        expect(plan.tile.mainFont).toBeGreaterThanOrEqual(32 * (11 / 12));
    });

    it('drops the footer line where „4 of 6“ would not keep it at 11 px: 6 × 0.6 × 29.3 = 105.6 px > 100 px', () => {
        const plan = floorHeatingPlan('mini', tileArea({ width: 100, height: 64 }), { tile: FOUR_OF_SIX });

        expect(plan.tile.footer).toBeUndefined();
    });
});
