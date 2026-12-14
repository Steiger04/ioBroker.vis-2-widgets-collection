/**
 * Unit tests for the effective state count rule (Zustandsmenge).
 *
 * @module core/state/effectiveStateCount.test
 */
import { describe, expect, it } from 'vitest';

import effectiveStateCount from './effectiveStateCount';

describe('effectiveStateCount', () => {
    it('lets the authored rows govern when ignoreCommonStates is false', () => {
        expect(
            effectiveStateCount({
                valuesCount: 2,
                commonStatesCount: 3,
                ignoreCommonStates: false,
            }),
        ).toBe(2);
    });

    it('prefers the commonStates count when common states are not ignored', () => {
        expect(
            effectiveStateCount({
                valuesCount: 5,
                commonStatesCount: 3,
                ignoreCommonStates: true,
            }),
        ).toBe(3);
    });

    it('treats a missing ignoreCommonStates like true (commonStates govern)', () => {
        expect(
            effectiveStateCount({
                valuesCount: 5,
                commonStatesCount: 2,
            }),
        ).toBe(2);
    });

    it('falls back to the authored rows without commonStates (boolean OIDs)', () => {
        expect(
            effectiveStateCount({
                valuesCount: 2,
                commonStatesCount: 0,
                ignoreCommonStates: true,
            }),
        ).toBe(2);
    });

    it('regression: authored rows of 0 win over commonStates when ignoreCommonStates is false', () => {
        // Editor divergence case: the old hidden closures showed the push-button toggle here
        // while the runtime resolved 0 states. The ONE rule must keep returning 0.
        expect(
            effectiveStateCount({
                valuesCount: 0,
                commonStatesCount: 2,
                ignoreCommonStates: false,
            }),
        ).toBe(0);
    });

    it('handles null / undefined inputs as zero states', () => {
        expect(effectiveStateCount({ valuesCount: undefined, commonStatesCount: undefined })).toBe(0);
        expect(effectiveStateCount({ valuesCount: null, commonStatesCount: null, ignoreCommonStates: null })).toBe(0);
        expect(effectiveStateCount({ valuesCount: undefined, commonStatesCount: 1, ignoreCommonStates: false })).toBe(
            0,
        );
        expect(effectiveStateCount({ valuesCount: null, commonStatesCount: null, ignoreCommonStates: true })).toBe(0);
    });

    it.each([
        ['authored rows', { valuesCount: '2', commonStatesCount: 3, ignoreCommonStates: false }, 2],
        ['the fallback without commonStates', { valuesCount: '0', commonStatesCount: 0 }, 0],
    ])('counts a row number stored as a numeric string as its number (%s)', (_case, inputs, count) => {
        // A usable value for the Rückfall-Regel (core/util/usableWidgetData): the assistant may write it.
        expect(effectiveStateCount(inputs as unknown as Parameters<typeof effectiveStateCount>[0])).toBe(count);
    });
});

describe('effectiveStateCount — a row number the Rückfall-Regel drops', () => {
    // The runtime reads values_count through the rule (core/util/usableWidgetData); the Zustandseditor and the
    // editor's hidden predicates read the raw data. Both must count the same rows: a value the rule
    // reads as unset counts no rows, so the editor neither lists rows the runtime does not show nor
    // builds a list of endless length ('1e400' is Infinity).
    it.each<[string, unknown]>([
        ['true', true],
        ['a list', [3]],
        ['an object', { count: 3 }],
        ['text', 'three'],
        ['a numeric string beyond every number', '1e400'],
    ])('counts no rows for a row number stored as %s', (_case, valuesCount) => {
        expect(
            effectiveStateCount({
                valuesCount: valuesCount as number,
                commonStatesCount: 0,
                ignoreCommonStates: false,
            }),
        ).toBe(0);
    });
});
