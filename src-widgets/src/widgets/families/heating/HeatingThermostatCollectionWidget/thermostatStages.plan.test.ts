/**
 * The Raumthermostat's arrangement plan at its interface (ADR-0122 Nachtrag K7).
 *
 * @module widgets/families/heating/HeatingThermostatCollectionWidget/thermostatStages.plan.test
 * @remarks
 * One pure function from the drawn stage, the box and whether the set-point is writable to the
 * whole plan: arrangement, the operating-mode segment in Quer, dial size and font, the set-point
 * font and the tile's parts. The set-point font of Einfach and the tile from 3.6 px of width per px
 * of font and a 1.2 line, at most 48 and at least 12 px (pinned at the thresholds in
 * `thermostatStages.test`). The tile's plan computes in the area the size-stage module's hull leaves it
 * (`tileArea`); its cases stay in Content-Box sizes.
 *
 * Every plan names its Maßstab and the sizes of all parts it draws with (ADR-0122 Nachtrag „Maßstab
 * und Anordnungswahl“). Voll draws at the largest Maßstab its box holds — between the least, where ±
 * keep 40 px, and 2.0 — its ring filling the room the other parts leave. At Maßstab 1 the sizes are
 * the design's, as the parts drew them before the plan named them: ± 52 px (44 px in the tile) with the theme's 24 px icon, the Kartenkopf's 19 / 12.5 px
 * lines, its 44 px symbol box with a 22 px symbol and its 30 px chip, the hint line's 13 px (12 px in
 * the tile's footer), the pills 44 px high in 13.5 px, the readings' 16 / 12 px, the actual
 * temperature in the surrounding text's size and the gaps in the theme's spacing units.
 */
import { describe, expect, it } from 'vitest';

import { tileArea } from '@/widgets/families/heating/shared/HeatingSizeStages';
import { thermostatPlan, vollLeastBox } from './thermostatStages';

describe('thermostatPlan: Voll fills its box (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“)', () => {
    it('gives a tall, narrow Voll box (380 × 800 px outer, 332 × 752 px inside the Inhaltsabstand) a ring as wide as the middle', () => {
        // Before: Mittel with the ring at width − 52 = 280 px.
        expect(thermostatPlan('voll', { width: 332, height: 752 }, true)).toMatchObject({ dial: { size: 332 } });
    });

    it('lets the ring grow past the design’s 380 px with the room', () => {
        expect(thermostatPlan('voll', { width: 600, height: 900 }, true).dial.size).toBeGreaterThan(380);
    });

    it('draws at most at Maßstab 2.0: ring 640 px, ± 104 px, the set-point 96 px in a very large box', () => {
        expect(thermostatPlan('voll', { width: 2000, height: 2000 }, true)).toMatchObject({
            sizes: { scale: 2, step: 104 },
            dial: { size: 640, font: 96, step: 104 },
        });
    });

    it.each([
        // Mittel: ± bind (40 / 52 = 0.769); its Kartenkopf and hint line are damped above 11 px there.
        ['Mittel', 252, 322, false],
        // Groß and Breit: the readings label (12 px) binds at 11 / 12 = 0.917.
        ['Groß', 360, 603, true],
        ['Breit', 664, 299, true],
    ])(
        'draws %s at its least box with ± of 40 px and no text below 11 px (%i × %i px)',
        (_case, width, height, full) => {
            const { sizes, dial } = thermostatPlan('voll', { width, height }, true);
            // Mittel shows no pills and no readings.
            const texts = [
                sizes.head.name,
                sizes.head.second,
                sizes.head.chipFont,
                sizes.hint.font,
                ...(full ? [sizes.pills.font, sizes.readings.value, sizes.readings.label] : []),
            ];

            expect(Math.min(sizes.step, dial.step)).toBeGreaterThanOrEqual(40);
            expect(Math.min(...texts)).toBeGreaterThanOrEqual(11);
        },
    );

    /*
     * The ring's scale labels (ADR-0122 Nachtrag 2026-11-29 „ring numbers always“). In the ring's
     * 320 units the long ticks end at 143; at the design the labels (12) stand in the band beyond up
     * to the box's edge at 160 — 17 units, the band growing with the labels' size.
     */
    it.each([
        ['Groß at the start box', 396, 636, 'gross'],
        ['Mittel of the finding (330 × 620 px outer)', 282, 572, 'mittel'],
        ['Mittel in the narrowest grid section', 272, 608, 'mittel'],
        ['Mittel at its least box', 252, 297, 'mittel'],
        ['Groß at its least box', 360, 505, 'gross'],
        ['Breit at its least box', 622, 252, 'breit'],
        ['Breit, wide and low', 752, 472, 'breit'],
    ] as const)(
        "shows the ring's scale labels in %s (%i × %i px): at least 11 px, ring and labels inside the dial",
        (_case, width, height, arrangement) => {
            const plan = thermostatPlan('voll', { width, height }, true);
            const { size, ring, labelFont, step } = plan.dial;

            expect(plan.arrangement).toBe(arrangement);
            expect(labelFont).toBeGreaterThanOrEqual(11);
            // The labels follow the ring's factor while that keeps them at 11 px or more.
            expect(labelFont).toBeCloseTo(Math.max(11, (12 * ring) / 320), 6);
            // The ticks' end and the labels' band fit the half of the dial's box.
            expect((143 / 320) * ring + (17 / 12) * labelFont).toBeLessThanOrEqual(size / 2 + 1e-9);
            // The ring yields only the labels' room: ± keep 40 px.
            expect(step).toBeGreaterThanOrEqual(40);
        },
    );

    it('lets the ring yield a few px to the labels at 11 px: 280.6 px of ring in the finding’s 282 px', () => {
        // Before: a ring of 282 px without labels. Now the box stays 282 px, its ring
        // (282 − 2 × 17 / 12 × 11) / 286 × 320 = 280.65 px, the labels at 11 px.
        expect(thermostatPlan('voll', { width: 282, height: 572 }, true).dial).toMatchObject({
            size: 282,
            labelFont: 11,
            ring: expect.closeTo(280.65, 2),
        });
        // The design's ring keeps its labels in its own box: 12 px at Maßstab 1.
        expect(thermostatPlan('voll', { width: 320, height: 900 }, true).dial).toMatchObject({
            size: 320,
            ring: 320,
            labelFont: 12,
        });
    });

    it('damps the Kartenkopf and the hint line: about 1.3 times at Maßstab 2.0', () => {
        const { sizes } = thermostatPlan('voll', { width: 2000, height: 2000 }, true);

        expect(sizes.head.name).toBeCloseTo(19 * 1.3, 6);
        expect(sizes.hint.font).toBeCloseTo(13 * 1.3, 6);
        expect(sizes.pills.height).toBe(88);
    });

    it("keeps Groß's pills, operating modes and readings in a centred column of 392 px × Maßstab", () => {
        const plan = thermostatPlan('voll', { width: 900, height: 800 }, true);

        expect(plan.arrangement).toBe('gross');
        expect(plan).toMatchObject({ column: 392 * plan.sizes.scale });
        expect((plan as { column: number }).column).toBeLessThan(900);
    });

    it('lets the ring take the room beside a narrow column: the instrument follows the ring', () => {
        // 370 px wide: the column holds Groß at 370 / 392 = 0.944, the ring the whole width.
        const plan = thermostatPlan('voll', { width: 370, height: 900 }, true);

        expect(plan.sizes.scale).toBeCloseTo(370 / 392, 2);
        expect(plan).toMatchObject({ arrangement: 'gross', dial: { size: 370, step: 52 * (370 / 320) } });
    });

    it('lays a wide, low Voll box (800 × 520 px outer, 752 × 472 px inside the Inhaltsabstand) out as Breit', () => {
        // Before: Mittel, the pills, operating modes and readings left out.
        expect(thermostatPlan('voll', { width: 752, height: 472 }, true).arrangement).toBe('breit');
    });

    it('holds Groß only from the Maßstab at which its smallest text keeps 11 px, not just ± 40 px', () => {
        // At 302 × 516 px Groß fits at 0.77 (± 40 px), its readings label would fall to 9 px there.
        expect(thermostatPlan('voll', { width: 302, height: 516 }, true).arrangement).toBe('mittel');
    });

    it.each([
        ['a Meldung (the hint line with its padding)', { hint: 'message' }],
        ['the running Urlaub (a second row of the segment)', { holiday: true }],
    ] as const)('counts %s only while it shows (no fixed reserve)', (_case, shown) => {
        // The standard content: the hint line without a Meldung, no Urlaub.
        expect(vollLeastBox('gross').height).toBeLessThan(vollLeastBox('gross', { shown }).height);
        expect(vollLeastBox('breit').height).toBeLessThanOrEqual(vollLeastBox('breit', { shown }).height);
    });

    it('needs no room for parts it does not show: no readings, no hint line', () => {
        expect(vollLeastBox('gross', { shown: { readings: false, hint: 'none' } }).height).toBeLessThan(
            vollLeastBox('gross').height,
        );
    });

    it('does not depend on writability', () => {
        expect(thermostatPlan('voll', { width: 396, height: 636 }, false)).toEqual(
            thermostatPlan('voll', { width: 396, height: 636 }, true),
        );
    });
});

describe('thermostatPlan: Einfach', () => {
    it('shows the operating-mode segment in a flat Quer of 741 × 194 px (the former threshold was 236 px)', () => {
        expect(thermostatPlan('einfach', { width: 741, height: 194 }, true)).toMatchObject({
            arrangement: 'quer',
            modes: true,
        });
    });

    it.each([
        // The segment from the least Maßstab of its pills (0.818): 134.x px of height.
        ['Quer one px below the segment', 741, 134, { arrangement: 'quer', modes: false }],
        ['Quer with the segment from 135 px', 741, 135, { arrangement: 'quer', modes: true }],
        ['Quer without the segment at its least box', 371, 86, { arrangement: 'quer', modes: false }],
    ])('%s (%i × %i px)', (_case, width, height, plan) => {
        expect(thermostatPlan('einfach', { width, height }, true)).toMatchObject(plan);
    });

    it.each([
        // Height-limited: the Kartenkopf, the set-point row and the hint line hold 1.595 in 134 px.
        ['a flat Quer fills its height', 741, 134, 1.595],
        // With the segment the head block and the pills share the height: the Maßstab follows it.
        ['Quer with the segment at its least height', 741, 135, 0.818],
        ['Quer with the segment, 59 px higher', 741, 194, 1.33],
        // The least Maßstab itself, where ± keep 40 px.
        ['Quer at its least box', 371, 86, 40 / 52],
    ])("%s: Quer's Maßstab and its set-point in the theme's h3 (%i × %i px)", (_case, width, height, scale) => {
        expect(thermostatPlan('einfach', { width, height }, true)).toMatchObject({
            arrangement: 'quer',
            sizes: { scale, step: 52 * scale },
            setpointFont: 48 * scale,
        });
    });

    it.each([
        // Quer with the segment holds at its least Maßstab (the pills' 13.5 px keep 11 px: 0.815).
        ['Quer with the segment at its least height', 400, 135, { arrangement: 'quer', modes: true }],
        // One px lower: the larger Maßstab of Quer without the segment and Kompakt.
        ['Kompakt one px below, larger than Quer without the segment', 400, 134, { arrangement: 'kompakt' }],
        ['Quer without the segment one px below, larger than Kompakt', 741, 134, { arrangement: 'quer', modes: false }],
    ])('chooses by the segment first: %s (%i × %i px)', (_case, width, height, plan) => {
        expect(thermostatPlan('einfach', { width, height }, true)).toMatchObject(plan);
    });

    it('keeps Quer with the segment where Kompakt would draw larger (789 × 290 px outer: 741 × 242 px)', () => {
        const box = { width: 741, height: 242 };
        // Without an operating mode to show, Kompakt draws larger than Quer here.
        const withoutModes = thermostatPlan('einfach', box, true, { shown: { modes: 0 } });
        const plan = thermostatPlan('einfach', box, true);

        expect(withoutModes).toMatchObject({ arrangement: 'kompakt' });
        expect(plan).toMatchObject({ arrangement: 'quer', modes: true });
        expect(plan.sizes.scale).toBeLessThan(withoutModes.sizes.scale);
    });

    it("counts with the theme's measures: a larger h3 and spacing unit draw Quer at a smaller Maßstab", () => {
        const box = { width: 741, height: 160 };
        const standard = thermostatPlan('einfach', box, true);
        const themed = thermostatPlan('einfach', box, true, {
            measures: { spacing: 10, text: 16, textLine: 1.5, h3: 56 },
        });

        expect(themed).toMatchObject({ arrangement: 'quer', setpointFont: 56 * themed.sizes.scale });
        expect(standard).toMatchObject({ setpointFont: 48 * standard.sizes.scale });
        expect(themed.sizes.scale).toBeLessThan(standard.sizes.scale);
    });

    it.each([
        ['the standard theme (text 16 px): ± bind', 16, 40 / 52],
        ['a theme with 14 px of text: the actual temperature binds', 14, 11 / 14],
    ])('keeps the actual temperature at 11 px or more at the least Maßstab in %s', (_case, text, least) => {
        // A box too small for Einfach — floored in the dialog — draws at the least Maßstab.
        const plan = thermostatPlan('einfach', { width: 156, height: 66 }, true, {
            measures: { spacing: 8, text, textLine: 1.5, h3: 48 },
        });

        expect(plan.sizes.scale).toBeCloseTo(least, 6);
        expect(plan.sizes.actual).toBeCloseTo(text * least, 6);
        expect(plan.sizes.actual).toBeGreaterThanOrEqual(11 - 1e-9);
    });

    it('caps the Maßstab at 2.0', () => {
        expect(thermostatPlan('einfach', { width: 2000, height: 1000 }, true).sizes.scale).toBe(2);
    });

    it.each([
        // Width-limited: (256 px) / 300.8 px of set-point row → 0.851, the set-point 48 × 0.851.
        ['Kompakt in a narrow box beside ±', 256, 150, true, 0.851, 40.848],
        // Without ± the row is shorter: the height limits at 1.089.
        ['Kompakt without ±', 256, 150, false, 1.089, 52.272],
        // Height-limited: head row, set-point row and line below in 150 px.
        ['Kompakt in a low box too narrow for the segment', 380, 150, true, 1.089, 52.272],
        ['Kompakt in a narrow, tall box', 280, 300, true, 0.93, 44.64],
        // Capped by `ansicht` or floored in the dialog: a tall box too narrow for Quer with the segment.
        ['Kompakt in a tall box', 387, 636, true, 1.286, 61.728],
    ])('%s (%i × %i px)', (_case, width, height, writable, scale, setpointFont) => {
        const plan = thermostatPlan('einfach', { width, height }, writable);

        expect(plan).toMatchObject({ arrangement: 'kompakt', sizes: { scale } });
        expect(plan.arrangement === 'kompakt' && plan.setpointFont).toBeCloseTo(setpointFont, 6);
    });

    it('draws a box too small for Einfach — floored in the dialog — at the least Maßstab', () => {
        expect(thermostatPlan('einfach', { width: 156, height: 66 }, true)).toMatchObject({
            arrangement: 'kompakt',
            sizes: { scale: 40 / 52, step: 40 },
        });
    });
});

describe('thermostatPlan: the operating-mode segment with its symbols (ADR-0124 Nachtrag 2026-11-29 design review)', () => {
    /**
     * The segment's width at a Maßstab, from the design canvas: three parts of 2 × the spacing unit
     * of padding, a 16 px symbol, a 6 px gap and a word of nine characters at 0.6 × 13.5 px each, 3 px
     * between the parts and inside the frame — all at the Maßstab — and the frame's line of 1 px.
     */
    const segmentAt = (scale: number, spacing = 8): number =>
        scale * (3 * (2 * spacing + 16 + 6 + 9 * 0.6 * 13.5) + 2 * 3 + 2 * 3) + 2;
    /** The least Maßstab of Quer with the segment: its 13.5 px keep 11 px. */
    const QUER_SEGMENT_LEAST = 11 / 13.5;
    /** A theme's measures with its own spacing unit, else the standard theme's. */
    const spaced = (
        spacing: number,
    ): { measures: { spacing: number; text: number; textLine: number; h3: number } } => ({
        measures: { spacing, text: 16, textLine: 1.5, h3: 48 },
    });

    it.each([
        ['at its least height', 741, 135],
        ['at its least width', 388, 600],
        ['59 px higher', 741, 194],
    ])(
        'fits the segment into the width of Quer %s (%i × %i px), its text at 11 px or more, ± at 40 px or more',
        (_case, width, height) => {
            const plan = thermostatPlan('einfach', { width, height }, true);

            expect(plan).toMatchObject({ arrangement: 'quer', modes: true });
            expect(segmentAt(plan.sizes.scale)).toBeLessThanOrEqual(width);
            expect(plan.sizes.segment.font).toBeGreaterThanOrEqual(11 - 1e-9);
            expect(plan.sizes.step).toBeGreaterThanOrEqual(40 - 1e-9);
        },
    );

    it.each([
        // Before the segment counted its width: from 287, 290 and 297 px (the head block and the
        // set-point without ±); now from the segment's width at 11 / 13.5: 292.6, 302.4 and 322.0 px.
        [10, 293],
        [12, 303],
        [16, 322],
    ])(
        'moves Quer with the segment for a set-point without ± to the width of its segment in a theme with a %i px spacing unit (now from %i px)',
        (spacing, least) => {
            const at = (width: number): unknown =>
                thermostatPlan('einfach', { width, height: 600 }, false, spaced(spacing));

            expect(segmentAt(QUER_SEGMENT_LEAST, spacing)).toBeLessThanOrEqual(least);
            expect(segmentAt(QUER_SEGMENT_LEAST, spacing)).toBeGreaterThan(least - 1);
            expect(at(least)).toMatchObject({ arrangement: 'quer', modes: true });
            expect(at(least - 1)).not.toMatchObject({ arrangement: 'quer', modes: true });
        },
    );

    it('counts the segment by the parts it shows: two parts fit where three do not', () => {
        const box = { width: 300, height: 600 };

        expect(thermostatPlan('einfach', box, false, { ...spaced(16), shown: { modes: 3 } })).not.toMatchObject({
            modes: true,
        });
        expect(thermostatPlan('einfach', box, false, { ...spaced(16), shown: { modes: 2 } })).toMatchObject({
            arrangement: 'quer',
            modes: true,
        });
    });

    it("widens Groß's column to the segment where the segment is wider than 392 px × Maßstab (a 16 px spacing unit)", () => {
        const plan = thermostatPlan('voll', { width: 900, height: 900 }, true, spaced(16));
        if (plan.arrangement !== 'gross') {
            throw new Error(`expected Groß, got ${plan.arrangement}`);
        }

        // Before: the column 392 × 1.564 = 613.1 px, the segment 616.2 px.
        expect(plan.column).toBeGreaterThanOrEqual(segmentAt(plan.sizes.scale, 16));
        // Groß's least box: the segment at 11 / 12 (the readings label binds) is 362.0 px, the column 359.3 px.
        expect(vollLeastBox('gross', spaced(16)).width).toBeCloseTo(361.97, 2);
    });

    it('moves none of the standard thresholds: the column and Quer stay wider than the segment', () => {
        // Groß 360 px, Quer with the segment 388 px (284 px without ±), as before; Breit 622 px since
        // the ring's scale labels keep 11 px (ADR-0122 Nachtrag 2026-11-29 „ring numbers always“).
        expect(vollLeastBox('gross').width).toBeCloseTo(359.33, 2);
        expect(vollLeastBox('breit').width).toBeCloseTo(621.5, 2);
        expect(thermostatPlan('einfach', { width: 388, height: 600 }, true)).toMatchObject({ modes: true });
        expect(thermostatPlan('einfach', { width: 387, height: 600 }, true)).not.toMatchObject({ modes: true });
        expect(thermostatPlan('einfach', { width: 284, height: 600 }, false)).toMatchObject({ modes: true });
        expect(thermostatPlan('einfach', { width: 283, height: 600 }, false)).not.toMatchObject({ modes: true });
    });
});

describe('thermostatPlan: the tile', () => {
    it('grows ± with the Maßstab of a larger tile', () => {
        expect(thermostatPlan('mini', tileArea({ width: 230, height: 130 }), true)).toMatchObject({
            tile: { buttons: true },
            sizes: { scale: 1.072, step: 44 * 1.072 },
        });
    });

    it.each([
        // ± from 197 × 64 at 40 px (Maßstab 0.909): the set-point beside them as large as the row holds.
        ['± at their least box', 197, 64, true, 0.909, { buttons: true, footer: false, setpointFont: 29 }],
        // Not writable: no ±, the set-point alone fills the area.
        [
            'no ± while the set-point is not writable',
            197,
            64,
            false,
            1.034,
            { buttons: false, footer: false, setpointFont: 33 },
        ],
        ['no ± one px too narrow', 196, 64, true, 1.034, { buttons: false, footer: false, setpointFont: 33 }],
        // Beside ± the footer stands at their least Maßstab (0.909).
        ['± and the footer at their least box', 197, 94, true, 0.91, { buttons: true, footer: true, setpointFont: 29 }],
        ['no footer beside ± one px lower', 197, 93, true, 0.91, { buttons: true, footer: false, setpointFont: 29 }],
        // The footer with the actual temperature at its least Maßstab 0.6875 (16 px keep 11 px); one
        // px lower the set-point takes the whole area.
        ['the footer at its least height', 156, 74, true, 0.696, { buttons: false, footer: true, setpointFont: 22 }],
        ['no footer one px lower', 156, 73, false, 1.233, { buttons: false, footer: false, setpointFont: 39 }],
        ['240 × 110 px outer', 214, 84, true, 0.994, { buttons: true, footer: false, setpointFont: 31 }],
        ['a larger tile', 230, 130, true, 1.072, { buttons: true, footer: true, setpointFont: 34 }],
        // The set-point never below 12 px.
        ['a tiny tile', 100, 40, true, 0.416, { buttons: false, footer: false, setpointFont: 13 }],
    ])('%s (%i × %i px)', (_case, width, height, writable, scale, tile) => {
        const plan = thermostatPlan('mini', tileArea({ width, height }), writable);

        expect(plan).toMatchObject({ arrangement: 'mini', tile });
        expect(plan.sizes.scale).toBeCloseTo(scale, 3);
        expect(plan.sizes.step).toBeCloseTo(44 * scale, 2);
    });

    it.each([
        // The head row damped at the tile's Maßstab, never below the hull's design.
        ['a larger tile', 230, 130, 1.0267],
        ['a tile below the design', 197, 64, 1],
        ['a tall tile without ±', 156, 120, 1.1216],
    ])("draws the hull's head row damped in %s (%i × %i px)", (_case, width, height, headScale) => {
        expect(thermostatPlan('mini', tileArea({ width, height }), true).tile.headScale).toBeCloseTo(headScale, 3);
    });

    it('lets the footer line grow with the Maßstab', () => {
        expect(thermostatPlan('mini', tileArea({ width: 230, height: 130 }), true).sizes.hint).toMatchObject({
            font: 12 * 1.072,
            sign: 14 * 1.072,
        });
    });
});

/** The design's part sizes beside the big set-point and the dial (Maßstab 1). */
const DESIGN_SIZES = {
    scale: 1,
    step: 52,
    stepIcon: 24,
    actual: 16,
    head: {
        name: 19,
        nameLine: 24.7,
        second: 12.5,
        textGapUnits: 0.25,
        rowGapUnits: 1.5,
        stackGapUnits: 1.25,
        symbol: 44,
        icon: 22,
        chipHeight: 30,
        chipFont: 12.5,
        chipGap: 7,
        chipPadUnits: 1.5,
        chipMarkWidth: 9,
        chipMarkHeight: 8,
        chipRowGapUnits: 1,
    },
    hint: { font: 13, sign: 16, gapUnits: 0.75, padXUnits: 1.25, padYUnits: 0.5, radius: 10 },
    pills: { height: 44, font: 13.5, gap: 7, padUnits: 1, radius: 14, rowGapUnits: 1 },
    // The operating-mode segment as on the design canvas: a pill's frame, 3 px inside, 16 px symbols.
    segment: {
        height: 44,
        radius: 14,
        font: 13.5,
        pad: 3,
        gap: 3,
        partRadius: 11,
        icon: 16,
        iconGap: 6,
        partPadUnits: 1,
    },
    readings: {
        value: 16,
        icon: 16,
        label: 12,
        gapUnits: 1,
        topUnits: 1.75,
        itemGapUnits: 0.375,
        valueGapUnits: 0.75,
        markPadUnits: 1,
    },
    gaps: { region: 1.5, step: 1.5, querHead: 2, querText: 1, modes: 1, dial: 0.5, actual: 1 },
};

describe('thermostatPlan: Maßstab and part sizes', () => {
    it.each([
        ['Quer', 457, 101],
        ['Kompakt', 301, 140],
    ])('draws %s at Maßstab 1 with the design sizes where its parts just fit (%i × %i px)', (_case, width, height) => {
        expect(thermostatPlan('einfach', { width, height }, true).sizes).toEqual(DESIGN_SIZES);
    });

    it("draws the tile at Maßstab 1 with its ± of 44 px and its footer's hint line where they just fit", () => {
        // 215.2 px for ± and the set-point; 20 + 4 px of hull, ± 44, 4 px and the actual line 27.6 px.
        expect(thermostatPlan('mini', tileArea({ width: 216, height: 99.6 }), true).sizes).toEqual({
            ...DESIGN_SIZES,
            step: 44,
            hint: { font: 12, sign: 14, gapUnits: 0.75, padXUnits: 0.75, padYUnits: 0.25, radius: 10 },
        });
    });
});
