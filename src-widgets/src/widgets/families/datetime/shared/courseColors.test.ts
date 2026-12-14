/**
 * The colours of the Tageskurve, measured with the Kontrastprüfung on every card it may lie on.
 *
 * @module widgets/families/datetime/shared/courseColors.test
 */
import { describe, expect, it } from 'vitest';

import { CARD_THEMES } from './cardThemes';
import { graphicGrounds, shortOf } from '@/testing/contrastGrounds';
import { courseColors } from './courseColors';

/** Every height the sun may stand at, also between two colours of the line. */
const HEIGHTS = Array.from({ length: 181 }, (_height, index) => index - 90 + 0.25);

describe('the line of the Tageskurve', () => {
    it.each(CARD_THEMES)('holds 3:1 at every height in %s', (_name, theme) => {
        const { lineAt, ahead } = courseColors(theme);
        const grounds = graphicGrounds(theme);
        const short = [...new Set(HEIGHTS.map(lineAt))].flatMap(line => [
            ...shortOf('passed', line, grounds),
            ...shortOf('ahead', line.replace(/1\)$/, `${ahead})`), grounds),
        ]);

        expect(short).toEqual([]);
    });
});
