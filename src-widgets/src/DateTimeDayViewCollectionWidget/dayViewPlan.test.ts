/**
 * The sizes of the Tagesblick from its box, its settings and the widths of its texts.
 *
 * @module DateTimeDayViewCollectionWidget/dayViewPlan.test
 */
import { describe, expect, it } from 'vitest';

import { fixedTextWidths } from '../lib/datetime/textWidths';
import { clockFont } from './clockNeed';
import type { DayViewInput } from './dayViewPart';
import { columnPlan } from './dayViewPlan';
import { dayViewTexts } from './dayViewTexts';

/** A font whose „00:00“ is 2.2 em wide, its digits upright in their places. */
const textWidths = {
    ...fixedTextWidths(dayViewTexts({ data: {}, lang: 'de', hasPlace: false })),
    ...{ digit: 0.5, digitLeft: 0, digitRight: 0, colon: 0.2, period: 1.5 },
};

/** The size of the time in px in a box as wide as given and as high as need be. */
const timeSize = (width: number, changed: Partial<DayViewInput> = {}): number =>
    clockFont(
        columnPlan({ width, height: 10_000 }, { data: {}, lang: 'de', hasPlace: false, textWidths, ...changed }).scale,
    );

describe('the time of day', () => {
    it('fills the width of its box in the font it is drawn in', () => {
        expect(timeSize(440)).toBeCloseTo(200, 0);
        expect(timeSize(440, { textWidths: { ...textWidths, digit: 0.95 } })).toBeCloseTo(110, 0);
    });

    it('leaves room for digits that reach out of their places', () => {
        expect(timeSize(440, { textWidths: { ...textWidths, digitLeft: 0.1, digitRight: 0.45 } })).toBeCloseTo(160, 0);
    });

    it('is smaller beside seconds, AM and PM, which are smaller still', () => {
        const alone = timeSize(440);
        const withSeconds = timeSize(440, { data: { sekundenZeigen: true } });
        const withPeriod = timeSize(440, { data: { stundenformat: 'h12' } });
        const withBoth = timeSize(440, { data: { sekundenZeigen: true, stundenformat: 'h12' } });

        expect(withSeconds).toBeLessThan(alone);
        expect(withPeriod).toBeLessThan(alone);
        expect(withBoth).toBeLessThan(Math.min(withSeconds, withPeriod));
        // All of it as large as the hours: 2.2 + 0.2 + 1 + 1.5 em.
        expect(withBoth).toBeGreaterThan(1.2 * (440 / 4.9));
    });
});
