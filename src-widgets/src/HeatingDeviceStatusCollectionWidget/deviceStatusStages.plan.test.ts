/**
 * The Gerätestatus' size rule and plan at their interface (ADR-0122 Nachtrag „Maßstab und
 * Anordnungswahl“, Nachtrag 2026-11-29 grilling of stage 3).
 *
 * @module HeatingDeviceStatusCollectionWidget/deviceStatusStages.plan.test
 * @remarks
 * One pure function from the stage, the box and what the content shows (chip, second line, Meldungen,
 * rows per group, Einfach's values, the tile's text) to the Maßstab and the sizes of every part. The
 * thresholds follow from the content's need at the least Maßstab, worked by hand below (spacing 8 px,
 * a text line of 1.5, text widths at 0.6 em per character; the Kartenkopf by its need — a name reserve
 * of 4 em, an unknown chip 11.2 em of 12.5 px — damped by 2^log2(1.3)):
 *
 * - Voll's least Maßstab is 11 / 11.5 = 0.956522 (the group heading), the Kartenkopf damped to
 *   0.983315. Its width: the Kartenkopf (symbol 44, gap 12, name 76, gap 12, chip 140 = 284 px)
 *   279.26 px binds — a row needs 287.2 px at the design (274.71), a Meldung 197.2 px. Its height: the
 *   Kartenkopf with its second line 45.45 px (44.69), the region gap 14 px, a Meldung with its „seit“
 *   line 56.5 px, the gap, the first group's heading 17.25 px, its gap 8 px and four rows of 40 px —
 *   269.75 px at the Maßstab (258.02): 302.71 px.
 * - Einfach's least Maßstab is 11 / 12 = 0.916667 (the values' labels), the Kartenkopf and the line
 *   damped to 0.967601. Its width: name 76 px, gap 12 px, chip 140 px = 228 px (220.61) against three
 *   values of 63 px and two gaps of 16 px = 221 px (202.58). Its height: the chip row 30 px (29.03),
 *   a gap 8 px (7.33), the line as a Meldung 27.5 px damped (26.61), a gap and the values 42.5 px
 *   (38.96): 109.26 px.
 *
 * The canvas holds Voll from 360 × 460 and Einfach from 320 × 190 (inventory, ADR-0122 Nachtrag
 * 2026-11-29): its groups scroll as well, its thresholds are outer sizes at fixed text — compared
 * below, not adopted.
 */
import { describe, expect, it } from 'vitest';

import { tileArea } from '../lib/heating/SizeStages';
import { MESSAGE_CAUSES } from '../lib/heating/deviceMessages';
import { ruleBoxOf } from '../lib/heating/standardFrame';
import {
    DEVICE_STATUS_FULL_SIZE,
    DEVICE_STATUS_START_SHAPE,
    DEVICE_STATUS_START_SIZE,
    deviceStatusLeastBox,
    deviceStatusPlan,
    deviceStatusStage,
    type DeviceStatusShapeInput,
} from './deviceStatusStages';

/** The Theme-Ecken of the acceptance (96/0) in the vis-2 theme modernDark (radius 10, ADR-0125). */
const CORNERS_96_0 = { corners: { topLeft: 96, topRight: 0, bottomRight: 96, bottomLeft: 0 }, baseRadius: 10 };

/** The largest Eckeneinzug ADR-0125 allows: every corner at the studio's 96 px, a vis-2 radius of 0. */
const CORNERS_96_FROM_0 = { corners: { topLeft: 96, topRight: 96, bottomRight: 96, bottomLeft: 96 }, baseRadius: 0 };

const stageOf = (width: number, height: number, shape: DeviceStatusShapeInput = DEVICE_STATUS_START_SHAPE): string =>
    deviceStatusStage({ width, height }, shape);

describe('Startstufe: the Gerätestatus starts in Voll (spec „Gerätestatus (Typ)“, ADR-0122 Nachtrag 2026-11-29)', () => {
    it('starts at the Voll design size 440 × 780 plus the standard Inhaltsabstand: 464 × 804 px', () => {
        expect(DEVICE_STATUS_FULL_SIZE).toEqual({ width: 440, height: 780 });
        expect(DEVICE_STATUS_START_SIZE).toEqual({ width: 464, height: 804 });
    });

    it('reaches Voll from the start size inside the standard frame and Inhaltsabstand, its whole content at Maßstab 1.134', () => {
        const content = ruleBoxOf(DEVICE_STATUS_START_SIZE);

        expect(content).toEqual({ width: 416, height: 716 });
        expect(stageOf(content.width, content.height)).toBe('voll');
        // The height binds: 45.45 px damped and 589 px at the Maßstab ≤ 716 px.
        expect(deviceStatusPlan('voll', content, DEVICE_STATUS_START_SHAPE).sizes.scale).toBe(1.134);
    });

    it('stays Voll at the start size with every Bedeutung bound and every Meldung active, the Zusatz on', () => {
        const content = ruleBoxOf(DEVICE_STATUS_START_SIZE);
        // Every cause of the Meldungs-Regel at once, each with „Quittieren“, the central unit unreachable,
        // the chip's text not known.
        const worst = {
            ...DEVICE_STATUS_START_SHAPE,
            messages: MESSAGE_CAUSES.length,
            acknowledge: true,
            centralUnreachable: true,
        };

        expect(stageOf(content.width, content.height, worst)).toBe('voll');
    });

    it('stays Voll at the start size under the Theme-Ecken 96/0 and the largest Eckeneinzug', () => {
        for (const geometry of [CORNERS_96_0, CORNERS_96_FROM_0]) {
            const content = ruleBoxOf(DEVICE_STATUS_START_SIZE, geometry);
            expect(stageOf(content.width, content.height)).toBe('voll');
        }
    });

    it('draws Voll in its Mini-Dialog: the Voll design size holds it', () => {
        expect(stageOf(DEVICE_STATUS_FULL_SIZE.width, DEVICE_STATUS_FULL_SIZE.height)).toBe('voll');
    });
});

describe('deviceStatusStage: Voll holds while Kartenkopf, Meldungsbox and four rows fit at the least Maßstab', () => {
    it('holds Voll from 279.26 × 302.71 px, below it Einfach', () => {
        expect(stageOf(280, 303)).toBe('voll');
        expect(stageOf(279, 303)).toBe('einfach');
        expect(stageOf(280, 302)).toBe('einfach');
        expect(deviceStatusLeastBox('voll', DEVICE_STATUS_START_SHAPE)).toEqual({
            width: expect.closeTo(279.26, 2),
            height: expect.closeTo(302.71, 2),
        });
    });

    it('lets the groups scroll: twelve valve rows need no more than the first four rows', () => {
        expect(stageOf(280, 303, { ...DEVICE_STATUS_START_SHAPE, groups: [6, 16] })).toBe('voll');
    });

    it('needs only the Kartenkopf and the quiet box without groups and Meldungen', () => {
        // Name 76 px alone; the quiet box 38 px: Kartenkopf 44 px (symbol), gap, box at 0.956522.
        const least = deviceStatusLeastBox('voll', { messages: 0 });

        expect(least.height).toBeCloseTo(44 * 0.983315 + (14 + 38) * 0.956522, 2);
    });

    it('widens a Meldung by „Quittieren“ when a row ends in it (Zusatz): 311.7 px at the design', () => {
        // The Meldung 197.2 px, then the gap 8 px and the button: 2 × 12 px padding and 11 characters of
        // 12.5 px (82.5 px) — 311.7 px, at 0.956522 298.15 px, wider than the Kartenkopf's 279.26 px.
        const shape = { ...DEVICE_STATUS_START_SHAPE, acknowledge: true };

        expect(deviceStatusLeastBox('voll', shape).width).toBeCloseTo(298.15, 2);
        expect(deviceStatusLeastBox('voll', shape).height).toBeCloseTo(302.71, 2);
        expect(stageOf(290, 303, shape)).toBe('einfach');
    });

    it('compared with the canvas: holds Voll below its 360 × 460 px', () => {
        expect(stageOf(360, 460)).toBe('voll');
        expect(stageOf(340, 320)).toBe('voll');
    });
});

describe('deviceStatusStage: Einfach holds while its row, line and values fit', () => {
    it('holds Einfach from 220.61 × 109.26 px, below it the tile', () => {
        expect(stageOf(221, 110)).toBe('einfach');
        expect(stageOf(220, 110)).toBe('mini');
        expect(stageOf(221, 109)).toBe('mini');
        expect(deviceStatusLeastBox('einfach', DEVICE_STATUS_START_SHAPE)).toEqual({
            width: expect.closeTo(220.61, 2),
            height: expect.closeTo(109.26, 2),
        });
    });

    it('needs less without a Meldung: no chip, a quiet line', () => {
        // The values bind the width (202.58); the name 24.7 px, the quiet line 19.5 px damped.
        const least = deviceStatusLeastBox('einfach', { values: 3 });

        expect(least.width).toBeCloseTo(202.58, 2);
        expect(least.height).toBeCloseTo((24.7 + 19.5) * 0.967601 + (8 + 8 + 42.5) * 0.916667, 2);
    });

    it('leaves the values row out where none is bound', () => {
        const least = deviceStatusLeastBox('einfach', { chip: null, messages: 1 });

        expect(least.height).toBeCloseTo((30 + 27.5) * 0.967601 + 8 * 0.916667, 2);
    });

    it('holds Einfach in the narrowest grid section (272 px inside the Inhaltsabstand), as the canvas from 320 × 190', () => {
        expect(stageOf(272, 120)).toBe('einfach');
        expect(stageOf(320, 190)).toBe('einfach');
    });
});

describe('deviceStatusPlan: the Maßstab of each stage', () => {
    it('draws Voll at its least Maßstab at its least box, the group heading at 11 px', () => {
        const { sizes } = deviceStatusPlan('voll', { width: 280, height: 303 }, DEVICE_STATUS_START_SHAPE);

        expect(sizes.scale).toBeCloseTo(0.956522, 5);
        expect(sizes.parts.groupHeading).toBeCloseTo(11, 5);
    });

    it('never draws Voll below its least Maßstab, even where its whole content does not fit: the groups scroll', () => {
        const { sizes } = deviceStatusPlan(
            'voll',
            { width: 280, height: 303 },
            { ...DEVICE_STATUS_START_SHAPE, groups: [6, 16] },
        );

        expect(sizes.scale).toBeCloseTo(0.956522, 5);
        expect(sizes.parts.rowLabel).toBeCloseTo(14 * 0.956522, 3);
    });

    it('draws Voll at most at Maßstab 2.0, its Kartenkopf damped to 1.3', () => {
        const { sizes } = deviceStatusPlan('voll', { width: 3000, height: 3000 }, DEVICE_STATUS_START_SHAPE);

        expect(sizes.scale).toBe(2);
        expect(sizes.head.name).toBeCloseTo(19 * 1.3, 5);
        expect(sizes.parts.row).toBe(80);
    });

    it('draws Einfach at the largest Maßstab its box holds', () => {
        // Without a Meldung: name 24.7 + line 19.5 damped, 58.5 at the Maßstab; a wide box of 120 px.
        const { sizes } = deviceStatusPlan('einfach', { width: 600, height: 120 }, { values: 3 });
        const height = (s: number): number => (24.7 + 19.5) * s ** (Math.log(1.3) / Math.log(2)) + 58.5 * s;

        expect(height(sizes.scale)).toBeLessThanOrEqual(120);
        expect(height(sizes.scale + 0.001)).toBeGreaterThan(120);
        expect(sizes.parts.valueLabel).toBeGreaterThanOrEqual(11);
    });

    it('never draws Einfach below its least Maßstab', () => {
        expect(deviceStatusPlan('einfach', { width: 100, height: 40 }).sizes.parts.valueLabel).toBeCloseTo(11, 5);
    });

    it('plans the tile from what it says: the worst Meldung and its footer line where it holds 11 px', () => {
        const shape: DeviceStatusShapeInput = { tile: { main: 'Unreachable', line: { text: 'Since 08:00' } } };
        const roomy = deviceStatusPlan('mini', tileArea({ width: 220, height: 130 }), shape).tile;
        const low = deviceStatusPlan('mini', tileArea({ width: 220, height: 40 }), shape).tile;

        expect(roomy.text).toEqual(shape.tile);
        expect(roomy.footer).toBeDefined();
        expect(low.footer).toBeUndefined();
    });
});
