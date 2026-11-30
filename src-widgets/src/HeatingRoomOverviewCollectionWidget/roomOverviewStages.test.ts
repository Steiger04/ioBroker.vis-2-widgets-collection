/**
 * The Raumübersicht's size-stage rule and arrangement plan at their interface (ADR-0122 Nachtrag
 * „Maßstab und Anordnungswahl“, Nachtrag 2026-11-28 „Haus-Typen“).
 *
 * @module HeatingRoomOverviewCollectionWidget/roomOverviewStages.test
 * @remarks
 * Worked at the design (standard theme: 8 px spacing, 1.5 text line) with the standard content: six
 * entries, each with its status chip, a quiet short line, actual temperature and humidity; the
 * Kartenkopf with its second line and no Meldungs-Chip.
 * - Entry card (Voll) at Maßstab 1: padding 2 × 12, head row 27 (chip at 0.9 of the Kartenkopf's 30),
 *   short line 18.75, actual 33.6, Stepper-Leiste 44 (its keys' hit area: 40 × 1 floored at 44), three
 *   gaps of 6 — 165.35 px high; wide the Stepper-Leiste: 2 × 44 + 2 × 8 + „Soll“ 4.5 em × 12 + 6 +
 *   „21,0 °C“ 3.6 em × 16 = 221.6, with the padding 245.6 px.
 * - Kartenkopf (Voll): max(symbol 44, 24.7 + 2 + 18.75) = 45.45 px; 12 px between it, the raster
 *   and the cards.
 * - Voll's least Maßstab is 1: its ± are 40 px at the design, their hit area floored at 44 px.
 *   Six entries in three columns need 3 × 245.6 + 2 × 12 = 760.8 × 45.45 + 12 + 2 × 165.35 + 12 =
 *   400.15 px there.
 * - Einfach's least Maßstab is 0.9424: the card chip's 11.25 px, damped, keeps 11 px. Its compact
 *   card there is 223.3 × 81.8 px, its Kartenkopf row 24.15 px high, with the gap of 11.3 px —
 *   one row needs 223.3 × 117.3 px.
 * - The chips count from their texts (0.6 em per character): the status chip's text is not known in
 *   the standard content (140 px at the Kartenkopf's design, 126 at the card head's 0.9). „Nicht
 *   erreichbar“ takes 16 × 0.6 × 11.25 + 2 × 1.5 × 0.9 × 8 + 8.1 + 6.3 = 144 px, so the head row
 *   needs 4 em × 17.1 + 10.8 + 144 = 223.2 px and the card 247.2 px; without any chip the head row is
 *   its name line, 22.23 px.
 * The start-size tests read the box of the start size in the standard frame (`ruleBoxOf`).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { SCALE_BOUNDS } from '../lib/heating/scaleRule';
import { tileArea } from '../lib/heating/SizeStages';
import { LARGEST_CORNER_INSET, ruleBoxOf } from '../lib/heating/standardFrame';
import {
    LONGEST_CHIP_CHARS,
    ROOM_OVERVIEW_START,
    roomOverviewLeastBox,
    roomOverviewPlan,
    roomOverviewStage,
    type RoomOverviewShapeInput,
    type RoomOverviewStagePlan,
} from './roomOverviewStages';

/** The standard content with `entries` entries. */
const withEntries = (entries: number): RoomOverviewShapeInput => ({ shown: { entries } });

/** The drawn stage's plan for a box. */
const planOf = (width: number, height: number, input: RoomOverviewShapeInput = {}): RoomOverviewStagePlan => {
    const stage = roomOverviewStage({ width, height }, input);
    if (stage === 'mini') {
        throw new Error('no drawn stage');
    }
    return roomOverviewPlan(stage, { width, height }, input);
};

describe('Startgröße: the standard configuration starts in Voll (ADR-0122 Nachtrag 2026-11-28)', () => {
    // The Start-Anordnung (six entries in three columns, under the largest Eckeneinzug too) and the
    // Mini-Dialog are the roster's (`lib/heating/startArrangementRoster.test`).
    it('falls to Einfach with a seventh entry: three rows no longer fit without scrolling', () => {
        const box = ruleBoxOf(ROOM_OVERVIEW_START.size);

        expect(roomOverviewStage(box, withEntries(7))).toBe('einfach');
    });
});

describe('Startgröße in every interface language: the chips the plan counts from their texts', () => {
    const I18N_DIR = resolve(process.cwd(), 'src', 'i18n');
    const LANGUAGES = readdirSync(I18N_DIR).filter(file => file.endsWith('.json'));
    const STATUS_KEYS = [
        'heating_status_unerreichbar',
        'heating_status_fenster',
        'heating_status_aus',
        'heating_status_boost_rest',
        'heating_status_urlaub',
        'heating_status_heizt',
        'heating_status_haelt',
    ];

    it('reads all eleven language files', () => {
        expect(LANGUAGES).toHaveLength(11);
    });

    it('counts the longest status chip and „6 Meldungen“ of all languages in the Start-Anordnung', () => {
        const longest = (texts: string[]): number => Math.max(...texts.map(text => text.length));
        const files = LANGUAGES.map(
            file => JSON.parse(readFileSync(resolve(I18N_DIR, file), 'utf8')) as Record<string, string>,
        );

        expect(LONGEST_CHIP_CHARS).toEqual({
            status: longest(files.flatMap(words => STATUS_KEYS.map(key => words[key].replace('%s', '10:00:00')))),
            messages: longest(files.map(words => words.heating_meldungen.replace('%s', '6'))),
        });
    });

    it.each(LANGUAGES)('%s: reaches Voll in three columns with the longest status chip and „6 Meldungen“', file => {
        const words = JSON.parse(readFileSync(resolve(I18N_DIR, file), 'utf8')) as Record<string, string>;
        // A Boost's remaining time at its longest: hours, minutes and seconds.
        const status = STATUS_KEYS.map(key => words[key].replace('%s', '10:00:00'));
        const longest = status.reduce((a, b) => (b.length > a.length ? b : a));
        const input: RoomOverviewShapeInput = {
            shown: { entries: 6, headChips: [words.heating_meldungen.replace('%s', '6')], card: { chips: [longest] } },
        };

        for (const geometry of [undefined, LARGEST_CORNER_INSET]) {
            const box = ruleBoxOf(ROOM_OVERVIEW_START.size, geometry);
            expect(planOf(box.width, box.height, input)).toMatchObject({ arrangement: 'voll', columns: 3 });
        }
    });
});

describe('Kartenkopf-Bedarf: the card head row counts the widest chip text the entries show', () => {
    it.each<[string, readonly (string | null)[], { width: number; height: number }]>([
        ['a chip not known while planning (the standard)', [null], { width: 760.8, height: 400.15 }],
        ['„Heizt“: the Stepper-Leiste stays wider', ['Heizt'], { width: 760.8, height: 400.15 }],
        [
            '„Nicht erreichbar“ beside „Heizt“: 3 × 247.2 + 2 × 12',
            ['Heizt', 'Nicht erreichbar'],
            { width: 765.6, height: 400.15 },
        ],
        ['no chip: the head row is its name line, 2 × 4.77 px lower', [], { width: 760.8, height: 390.61 }],
    ])('names the least box of six entries in three columns with %s', (_case, chips, box) => {
        expect(roomOverviewLeastBox('voll', 3, { shown: { card: { chips } } })).toEqual({
            width: expect.closeTo(box.width, 2),
            height: expect.closeTo(box.height, 2),
        });
    });

    it('holds Voll from 766 × 401 px with „Nicht erreichbar“, one px narrower Einfach', () => {
        const input: RoomOverviewShapeInput = { shown: { card: { chips: ['Nicht erreichbar'] } } };

        expect(roomOverviewStage({ width: 766, height: 401 }, input)).toBe('voll');
        expect(roomOverviewStage({ width: 765, height: 401 }, input)).toBe('einfach');
    });
});

describe('Größenstufen: Voll while all entries fit without scrolling at the least Maßstab', () => {
    it('names the least box of six entries in three columns: 761 × 401 px', () => {
        expect(roomOverviewLeastBox('voll', 3, withEntries(6))).toEqual({
            width: expect.closeTo(760.8, 2),
            height: expect.closeTo(400.15, 2),
        });
    });

    it.each([
        ['Voll at the least box', 761, 401, 'voll'],
        ['not Voll one px too narrow', 760, 401, 'einfach'],
        ['not Voll one px too low', 761, 400, 'einfach'],
    ])('%s (%i × %i px)', (_case, width, height, stage) => {
        expect(roomOverviewStage({ width, height }, withEntries(6))).toBe(stage);
    });

    it('draws Voll at its least box with the Stepper-Leiste’s keys at a 44 px hit area and no text below 11 px', () => {
        const { sizes } = planOf(761, 401, withEntries(6));
        const texts = [
            sizes.head.name,
            sizes.head.second,
            sizes.cardHead.name,
            sizes.cardHead.chipFont,
            sizes.line.font,
            sizes.card.setpointLabel,
            sizes.card.setpointValue,
            sizes.card.humidity,
            sizes.card.actual,
        ];

        expect(sizes.card.step).toBe(44);
        expect(Math.min(...texts)).toBeGreaterThanOrEqual(SCALE_BOUNDS.minText);
    });

    it('draws at most at Maßstab 2.0: ± 80 px in a very large box', () => {
        expect(planOf(3000, 3000, withEntries(6))).toMatchObject({ sizes: { scale: 2, card: { step: 80 } } });
    });
});

describe('Anordnungen: the column count with the largest Maßstab', () => {
    it.each([
        // Three columns: height-bound at ≈ 1.21; two (three rows) do not fit at the least Maßstab.
        ['three in a wide, low box', 1600, 456, 3],
        // Three columns need 760.8 px at the least; two draw at 600 / 487.2 = 1.231.
        ['two in a medium box', 600, 700, 2],
        // Two columns draw at 520 / 487.2 = 1.067; one at ≈ 1.244 (height-bound, six rows).
        ['one in a tall, narrow box', 520, 1300, 1],
    ])('%s (%i × %i px)', (_case, width, height, columns) => {
        expect(planOf(width, height, withEntries(6))).toMatchObject({ arrangement: 'voll', columns });
    });

    it('never draws more columns than entries', () => {
        expect(planOf(1600, 456, withEntries(2))).toMatchObject({ arrangement: 'voll', columns: 2 });
        expect(planOf(1600, 456, withEntries(1))).toMatchObject({ arrangement: 'voll', columns: 1 });
    });

    it('takes the larger column count on a tie: both at Maßstab 2.0', () => {
        expect(planOf(3000, 3000, withEntries(6))).toMatchObject({ columns: 3 });
    });
});

describe('Einfach: compact cards that scroll, while the Kartenkopf and one row fit', () => {
    it('names the least box of one row: 224 × 118 px', () => {
        expect(roomOverviewLeastBox('einfach', 1, withEntries(9))).toEqual({
            width: expect.closeTo(223.26, 2),
            height: expect.closeTo(117.27, 2),
        });
    });

    it.each([
        ['Einfach at the least box', 224, 118, 'einfach'],
        ['the tile one px too narrow', 223, 118, 'mini'],
        ['the tile one px too low', 224, 117, 'mini'],
    ])('%s (%i × %i px)', (_case, width, height, stage) => {
        expect(roomOverviewStage({ width, height }, withEntries(9))).toBe(stage);
    });

    it.each([
        // Three compact cards need 3 × 223.3 + 2 × 11.3 = 692.4 px at the least Maßstab.
        ['three in 700 px', 700, 3],
        // Two need 2 × 223.3 + 11.3 = 457.8 px.
        ['two in 460 px', 460, 2],
        ['one in 450 px', 450, 1],
    ])('shows as many columns as hold at the least Maßstab: %s', (_case, width, columns) => {
        expect(roomOverviewPlan('einfach', { width, height: 300 }, withEntries(9))).toMatchObject({
            arrangement: 'einfach',
            columns,
        });
    });

    it('draws its compact cards with no text below 11 px at its least box', () => {
        const { sizes } = roomOverviewPlan('einfach', { width: 224, height: 118 }, withEntries(9));
        const texts = [
            sizes.head.name,
            sizes.cardHead.name,
            sizes.cardHead.chipFont,
            sizes.compact.actual,
            sizes.compact.setpointLabel,
            sizes.compact.setpointValue,
        ];

        expect(Math.min(...texts)).toBeGreaterThanOrEqual(SCALE_BOUNDS.minText);
    });

    it('keeps the least Maßstab in a box too small for it (the dialog floors at Einfach)', () => {
        expect(roomOverviewPlan('einfach', { width: 120, height: 80 }, withEntries(9))).toMatchObject({
            columns: 1,
            sizes: { scale: expect.closeTo(0.9424, 3) },
        });
    });
});

describe('Kachel: „k of n“ and its footer line', () => {
    it('hands the tile the count and the footer from the content', () => {
        const plan = roomOverviewPlan('mini', tileArea({ width: 200, height: 120 }), {
            shown: { entries: 6, tile: { main: '2 of 6', line: { text: 'heating zones heating' } } },
        });

        expect(plan).toMatchObject({ arrangement: 'mini', tile: { footer: { font: expect.any(Number) } } });
        expect(plan.tile.scale).toBeGreaterThan(1.5);
    });
});
