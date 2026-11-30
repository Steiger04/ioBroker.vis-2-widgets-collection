/**
 * The Servicemeldungen' size rule and plan at their interface (ADR-0122 Nachtrag „Maßstab und
 * Anordnungswahl“, Nachtrag 2026-11-29 grilling of stage 3).
 *
 * @module HeatingServiceMessagesCollectionWidget/serviceMessagesStages.plan.test
 * @remarks
 * One pure function from the stage, the box and what the content shows (second line, footer,
 * „Quittieren“ in the rows, the tile's text) to the Maßstab and the sizes of every part. The list's rows are a reserve, not the live
 * count, so a coming or going Meldung changes neither the stage nor the Maßstab. The thresholds follow
 * from the content's need at the least Maßstab, worked by hand below (spacing 8 px, a text line of
 * 1.5, text widths at 0.6 em per character; the Kartenkopf by its need — a name reserve of 4 em, an
 * unknown chip 11.2 em of 12.5 px — damped by 2^log2(1.3)):
 *
 * - The least Maßstab of both stages is 11 / 12.5 = 0.88 (the „Gerät · seit“ line, the footer, the
 *   „und n weitere“ line), the Kartenkopf damped to 0.952766.
 * - Voll: its width is the Kartenkopf's (symbol 44, gap 12, name 76, gap 12, chip 140 = 284 px)
 *   270.59 px — a row needs 191.2 px at the design. Its height: the Kartenkopf with its second line
 *   45.45 px (43.30), the gap 12 px, two rows of 72 px, the gap and the footer 44 px — 212 px at the
 *   Maßstab (186.56): 229.86 px.
 * - Einfach: its width is the Kartenkopf's row (name 76, gap 12, chip 140 = 228 px) 217.23 px. Its
 *   height: the chip row 30 px (28.58), a gap 8 px, one row 72 px, a gap and the „und n weitere“ line
 *   18.75 px — 106.75 px at the Maßstab (93.94): 122.52 px.
 * - With the Homematic-Zusatz on, a row ends in „Quittieren“ (2 × 1.5 units and 12 characters of
 *   12.5 px = 114 px): a row then needs 317.2 px, 279.14 px at the least Maßstab, and binds the width.
 * - The Maßstab draws the Kartenkopf, four rows (the design's list) and the footer: at the start size
 *   inside the standard Inhaltsabstand (456 × 456 px) 45.45 px damped and 356 px at the Maßstab hold
 *   up to 1.146.
 *
 * The canvas holds Voll from 420 × 330 and Einfach from 340 × 190 (inventory, ADR-0122 Nachtrag
 * 2026-11-29): its list scrolls as well, its thresholds are outer sizes at fixed text — compared
 * below, not adopted.
 */
import { describe, expect, it } from 'vitest';

import { tileArea } from '../lib/heating/SizeStages';
import { ruleBoxOf } from '../lib/heating/standardFrame';
import {
    SERVICE_MESSAGES_FULL_SIZE,
    SERVICE_MESSAGES_START_SHAPE,
    SERVICE_MESSAGES_START_SIZE,
    serviceMessagesLeastBox,
    serviceMessagesPlan,
    serviceMessagesStage,
    type ServiceMessagesShapeInput,
} from './serviceMessagesStages';

/** The Theme-Ecken of the acceptance (96/0) in the vis-2 theme modernDark (radius 10, ADR-0125). */
const CORNERS_96_0 = { corners: { topLeft: 96, topRight: 0, bottomRight: 96, bottomLeft: 0 }, baseRadius: 10 };

/** The largest Eckeneinzug ADR-0125 allows: every corner at the studio's 96 px, a vis-2 radius of 0. */
const CORNERS_96_FROM_0 = { corners: { topLeft: 96, topRight: 96, bottomRight: 96, bottomLeft: 96 }, baseRadius: 0 };

const stageOf = (
    width: number,
    height: number,
    shape: ServiceMessagesShapeInput = SERVICE_MESSAGES_START_SHAPE,
): string => serviceMessagesStage({ width, height }, shape);

describe('Startstufe: the Servicemeldungen start in Voll (spec „Servicemeldungen (Typ)“, ADR-0122 Nachtrag 2026-11-29)', () => {
    it('starts at the Voll design size 480 × 520 plus the standard Inhaltsabstand: 504 × 544 px', () => {
        expect(SERVICE_MESSAGES_FULL_SIZE).toEqual({ width: 480, height: 520 });
        expect(SERVICE_MESSAGES_START_SIZE).toEqual({ width: 504, height: 544 });
    });

    it('reaches Voll from the start size inside the standard frame and Inhaltsabstand, at Maßstab 1.146', () => {
        const content = ruleBoxOf(SERVICE_MESSAGES_START_SIZE);

        expect(content).toEqual({ width: 456, height: 456 });
        expect(stageOf(content.width, content.height)).toBe('voll');
        expect(serviceMessagesPlan('voll', content, SERVICE_MESSAGES_START_SHAPE).sizes.scale).toBe(1.146);
    });

    it('stays Voll at the start size with the Zusatz on: „Quittieren“ in the rows, the footer', () => {
        const content = ruleBoxOf(SERVICE_MESSAGES_START_SIZE);

        expect(stageOf(content.width, content.height, { ...SERVICE_MESSAGES_START_SHAPE, actions: true })).toBe('voll');
    });

    it('stays Voll at the start size under the Theme-Ecken 96/0 and the largest Eckeneinzug, the Zusatz on', () => {
        for (const geometry of [CORNERS_96_0, CORNERS_96_FROM_0]) {
            const content = ruleBoxOf(SERVICE_MESSAGES_START_SIZE, geometry);
            expect(stageOf(content.width, content.height)).toBe('voll');
            expect(stageOf(content.width, content.height, { ...SERVICE_MESSAGES_START_SHAPE, actions: true })).toBe(
                'voll',
            );
        }
    });

    it('draws Voll in its Mini-Dialog: the Voll design size holds it', () => {
        expect(stageOf(SERVICE_MESSAGES_FULL_SIZE.width, SERVICE_MESSAGES_FULL_SIZE.height)).toBe('voll');
    });
});

describe('serviceMessagesStage: Voll holds while Kartenkopf, two rows and the footer fit at the least Maßstab', () => {
    it('holds Voll from 270.59 × 229.86 px, below it Einfach', () => {
        expect(stageOf(271, 230)).toBe('voll');
        expect(stageOf(270, 230)).toBe('einfach');
        expect(stageOf(271, 229)).toBe('einfach');
        expect(serviceMessagesLeastBox('voll', SERVICE_MESSAGES_START_SHAPE)).toEqual({
            width: expect.closeTo(270.59, 2),
            height: expect.closeTo(229.86, 2),
        });
    });

    it('needs no footer while the duty cycle is unbound, no second line without one', () => {
        expect(serviceMessagesLeastBox('voll', { secondLine: true }).height).toBeCloseTo(180.58, 2);
        expect(serviceMessagesLeastBox('voll', { footer: true }).height).toBeCloseTo(228.48, 2);
    });

    it('reserves „Quittieren“ in the rows while the Zusatz is on: 279.14 px wide in both stages', () => {
        // Symbol 40, gap 12, text 139.2, gap 12, the button 2 × 12 + 12 × 7.5 = 114: 317.2 px at the design.
        const zusatz = { ...SERVICE_MESSAGES_START_SHAPE, actions: true };

        expect(serviceMessagesLeastBox('voll', zusatz).width).toBeCloseTo(279.14, 2);
        expect(serviceMessagesLeastBox('einfach', zusatz).width).toBeCloseTo(279.14, 2);
        expect(stageOf(280, 230, zusatz)).toBe('voll');
        expect(stageOf(279, 230, zusatz)).toBe('mini');
    });

    it('compared with the canvas: holds Voll below its 420 × 330 px', () => {
        expect(stageOf(420, 330)).toBe('voll');
        expect(stageOf(300, 240)).toBe('voll');
    });
});

describe('serviceMessagesStage: Einfach holds while its row, one Meldung and „und n weitere“ fit', () => {
    it('holds Einfach from 217.23 × 122.52 px, below it the tile', () => {
        expect(stageOf(218, 123)).toBe('einfach');
        expect(stageOf(217, 123)).toBe('mini');
        expect(stageOf(218, 122)).toBe('mini');
        expect(serviceMessagesLeastBox('einfach', SERVICE_MESSAGES_START_SHAPE)).toEqual({
            width: expect.closeTo(217.23, 2),
            height: expect.closeTo(122.52, 2),
        });
    });

    it('holds Einfach in the narrowest grid section (272 px inside the Inhaltsabstand), as the canvas from 340 × 190', () => {
        expect(stageOf(272, 130)).toBe('einfach');
        expect(stageOf(340, 190)).toBe('einfach');
    });
});

describe('serviceMessagesPlan: the Maßstab of each stage', () => {
    it('draws Voll at its least Maßstab at its least box, the „Gerät · seit“ line at 11 px', () => {
        const { sizes } = serviceMessagesPlan('voll', { width: 271, height: 230 }, SERVICE_MESSAGES_START_SHAPE);

        expect(sizes.scale).toBeCloseTo(0.88, 5);
        expect(sizes.list.detail).toBeCloseTo(11, 5);
        expect(sizes.list.row).toBeCloseTo(72 * 0.88, 5);
    });

    it('draws Voll at most at Maßstab 2.0, its Kartenkopf damped to 1.3', () => {
        const { sizes } = serviceMessagesPlan('voll', { width: 3000, height: 3000 }, SERVICE_MESSAGES_START_SHAPE);

        expect(sizes.scale).toBe(2);
        expect(sizes.head.name).toBeCloseTo(19 * 1.3, 5);
        expect(sizes.list.row).toBe(144);
    });

    it('draws Einfach at the largest Maßstab its box holds', () => {
        const { sizes } = serviceMessagesPlan('einfach', { width: 600, height: 140 }, SERVICE_MESSAGES_START_SHAPE);
        const height = (s: number): number => 30 * s ** (Math.log(1.3) / Math.log(2)) + 106.75 * s;

        expect(height(sizes.scale)).toBeLessThanOrEqual(140);
        expect(height(sizes.scale + 0.001)).toBeGreaterThan(140);
        expect(sizes.list.more).toBeGreaterThanOrEqual(11);
    });

    it('never draws Einfach below its least Maßstab', () => {
        expect(serviceMessagesPlan('einfach', { width: 100, height: 40 }).sizes.list.detail).toBeCloseTo(11, 5);
    });

    it('plans the tile from what it says: the count and its footer line where it holds 11 px', () => {
        const shape: ServiceMessagesShapeInput = {
            tile: { main: '4', line: { text: 'messages', message: 'störung' } },
        };
        const roomy = serviceMessagesPlan('mini', tileArea({ width: 220, height: 130 }), shape).tile;
        const low = serviceMessagesPlan('mini', tileArea({ width: 220, height: 40 }), shape).tile;

        expect(roomy.text).toEqual(shape.tile);
        expect(roomy.footer).toBeDefined();
        expect(low.footer).toBeUndefined();
    });
});
