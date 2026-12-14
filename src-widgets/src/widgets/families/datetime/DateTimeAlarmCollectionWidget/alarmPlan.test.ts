/**
 * The plan of the Wecker: its stages, arrangements, ladder and Maßstäbe in boxes from the tile to the wall tablet, with
 * narrow letters (ADR-0122 Nachtrag „the types one operates“, ADR-0136).
 *
 * @module widgets/families/datetime/DateTimeAlarmCollectionWidget/alarmPlan.test
 */
import { describe, expect, it } from 'vitest';

import { fixedTextWidths } from '@/widgets/families/datetime/shared/textWidths';
import { NARROW_ALARM_WIDTHS } from '@/testing/alarmTextWidths';
import type { MeasuredBox, SizeStage } from '@/widgets/families/shared/stageRule';
import { alarmPlan, alarmStage, alarmTexts, type AlarmContent, type AlarmInput, type AlarmPlan } from './alarmPlan';

/** Everything bound and writable, a Bezeichnung, 24 hours. */
const FULL: AlarmContent = { named: true, switched: true, keyed: true, stepped: true, period: false };

const inputOf = (content: Partial<AlarmContent> = {}, widths: Partial<AlarmInput['textWidths']> = {}): AlarmInput => ({
    content: { ...FULL, ...content },
    textWidths: { ...NARROW_ALARM_WIDTHS, ...widths },
});

/** The stage of a box and how the Wecker lies in it. */
const planIn = (box: MeasuredBox, input: AlarmInput = inputOf()): AlarmPlan & { stage: SizeStage } => {
    const stage = alarmStage(box, input);
    return { stage, ...alarmPlan(stage, box, input) };
};

describe('Voll', () => {
    it('reaches the 320-px field with the keys as 4 + 3, upright', () => {
        const plan = planIn({ width: 272, height: 400 });

        expect(plan.stage).toBe('voll');
        expect(plan).toMatchObject({ arrangement: 'hoch', keys: 'split', controls: true });
        // The keys say the days: no short text beside them.
        expect(plan.lines).toEqual(['name', 'next']);
    });

    it('reaches the 320-px field with the fixed widths of the start size too, with AM and PM', () => {
        const fixed: AlarmInput = { content: { ...FULL, period: true }, textWidths: fixedTextWidths(alarmTexts('en')) };

        expect(planIn({ width: 272, height: 600 }, fixed)).toMatchObject({
            stage: 'voll',
            arrangement: 'hoch',
            keys: 'split',
        });
    });

    it('keeps the keys in one row where it fits', () => {
        expect(planIn({ width: 380, height: 320 })).toMatchObject({ stage: 'voll', arrangement: 'hoch', keys: 'row' });
    });

    it('lies side by side in a wide, low box: the wheels on the left, the lines and keys on the right', () => {
        expect(planIn({ width: 620, height: 200 })).toMatchObject({ stage: 'voll', arrangement: 'breit', keys: 'row' });
    });

    it('takes the arrangement with the larger Tageszeit where both hold', () => {
        const box = { width: 900, height: 330 };
        const plan = planIn(box);

        expect(plan.arrangement).toBe('breit');
        expect(plan.sizes.digits).toBeGreaterThan(
            alarmPlan('voll', { width: 380, height: 330 }, inputOf()).sizes.digits,
        );
    });

    it('lets the Tageszeit grow without a bound, everything else up to 2.0', () => {
        const { sizes } = planIn({ width: 2400, height: 2400 });

        expect(sizes.scale).toBe(2);
        expect(sizes.text).toBe(28);
        expect(sizes.key).toBe(88);
        expect(sizes.digits).toBeGreaterThan(2 * 48);
    });

    it.each([
        { width: 272, height: 360 },
        { width: 360, height: 304 },
        { width: 470, height: 152 },
        { width: 600, height: 600 },
    ])('never draws a neighbour or a key below 44 px in %o', box => {
        const plan = planIn(box);

        expect(plan.stage).toBe('voll');
        expect(plan.sizes.key).toBeGreaterThanOrEqual(44);
        expect(plan.sizes.pills.height).toBeGreaterThanOrEqual(44);
    });

    it('is Einfach where only the controls lack room', () => {
        expect(planIn({ width: 190, height: 400 })).toMatchObject({ stage: 'einfach', controls: false });
    });
});

describe('the light over the horizon', () => {
    it('keeps its room beside the parts where there is any, and gives it up before anything goes', () => {
        const roomy = planIn({ width: 400, height: 420 });
        expect(roomy.sizes.horizon).toBeGreaterThan(0.05 * 420);

        // The least height of Voll in this width: the parts at their least Maßstab, nothing left for the sky.
        let height = 420;
        while (alarmStage({ width: 400, height: height - 1 }, inputOf()) === 'voll') {
            height -= 1;
        }
        expect(height).toBeLessThan(304);
        expect(planIn({ width: 400, height }).sizes.horizon).toBeLessThan(2);
    });

    it('moves the Nächste-Zeile below the switch where both have no room side by side', () => {
        const wide = inputOf({}, { next: 15 });

        expect(planIn({ width: 440, height: 420 }, wide).nextBeside).toBe(true);
        expect(planIn({ width: 240, height: 420 }, wide)).toMatchObject({ stage: 'voll', nextBeside: false });
    });
});

describe('Einfach', () => {
    it.each<[number, string[]]>([
        [110, ['name', 'days', 'next']],
        [86, ['name', 'days']],
        [65, ['name']],
        [44, []],
    ])('gives up the Nächste-Zeile, then the short text, then the Bezeichnung (height %i)', (height, lines) => {
        const plan = planIn({ width: 134, height });

        expect(plan.stage).toBe('einfach');
        expect(plan.controls).toBe(false);
        expect(plan.lines).toEqual(lines);
    });

    it('stands in one row in a flat box, the lines beside the Tageszeit', () => {
        expect(planIn({ width: 300, height: 70 })).toMatchObject({
            stage: 'einfach',
            arrangement: 'reihe',
            lines: ['name', 'days', 'next'],
        });
    });

    it('keeps every text at 11 px at least', () => {
        for (const height of [44, 65, 86, 110]) {
            const { sizes } = planIn({ width: 134, height });
            expect(sizes.text).toBeGreaterThanOrEqual(11);
        }
    });

    it('counts the longest Stellmeldung in the Bezeichnung where it is the last line', () => {
        const box = { width: 134, height: 65 };

        expect(planIn(box, inputOf({}, { meldung: 4 })).lines).toEqual(['name']);
        expect(planIn(box, inputOf({}, { meldung: 14 })).lines).toEqual([]);
    });

    it('counts the longest Stellmeldung in the lines that carry one', () => {
        const box = { width: 134, height: 110 };

        expect(planIn(box, inputOf({}, { meldung: 14 })).lines).not.toContain('next');
    });
});

describe('the tile', () => {
    /** Digits as wide as in most fonts: the Tageszeit alone needs more than the tile. */
    const WIDE_DIGITS = inputOf({}, { digit: 0.6, colon: 0.3 });

    it.each<[MeasuredBox, string[]]>([
        [{ width: 100, height: 80 }, ['name', 'days']],
        [{ width: 100, height: 60 }, ['name']],
        [{ width: 40, height: 40 }, []],
    ])('shows the Tageszeit, the Bezeichnung above and one line below where they fit (%o)', (box, lines) => {
        const plan = planIn(box, WIDE_DIGITS);

        expect(plan.stage).toBe('mini');
        expect(plan).toMatchObject({ arrangement: 'kachel', controls: false, lines });
    });

    it('keeps the Tageszeit at least twice as large as its lines', () => {
        const { sizes } = planIn({ width: 100, height: 80 }, WIDE_DIGITS);

        expect(sizes.digits).toBeGreaterThanOrEqual(2 * sizes.text);
        expect(sizes.text).toBeGreaterThanOrEqual(11);
    });
});

describe('the size never follows a value', () => {
    it('counts the content by what is bound only', () => {
        const box = { width: 320, height: 360 };

        expect(planIn(box, inputOf({ named: false }))).toMatchObject({ stage: 'voll', lines: ['next'] });
    });

    it('counts a Wecker that only shows by the rule of the types that show: Voll without controls', () => {
        const box = { width: 160, height: 140 };

        expect(planIn(box, inputOf({ switched: false, keyed: false, stepped: false })).stage).toBe('voll');
    });
});

describe('the Wochentag keys', () => {
    /** One spacing unit, as the pill row's gap counts it. */
    const SPACING = 8;

    /** What one key leaves for its short name in a box: the box's width shared by the round keys of a row. */
    const nameRoom = (plan: AlarmPlan, box: MeasuredBox): number => {
        const columns = plan.keys === 'row' ? 7 : 4;
        const { pills } = plan.sizes;
        return (box.width - (columns - 1) * pills.rowGapUnits * SPACING) / columns;
    };

    // „Wed“ in Roboto is 2.05 em wide; at the start size the keys stood at 1.12 and cut it to „W…“.
    it.each([
        { width: 400, height: 380 },
        { width: 380, height: 320 },
        { width: 272, height: 400 },
        { width: 600, height: 600 },
    ])('give each key room for the longest short name of the language in %o', box => {
        const input = inputOf({}, { key: 2.05 });
        const plan = planIn(box, input);

        expect(plan.stage).toBe('voll');
        expect(nameRoom(plan, box)).toBeGreaterThanOrEqual((2.05 + 0.8) * plan.sizes.pills.font);
    });
});
