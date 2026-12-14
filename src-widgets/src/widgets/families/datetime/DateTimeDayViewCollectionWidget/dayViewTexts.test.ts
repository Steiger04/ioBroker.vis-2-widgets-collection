/**
 * The fixed widths of the texts of the Tagesblick: its start size counts with them, in every language.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/dayViewTexts.test
 * @remarks
 * Counted in JetBrains Mono, the widest of the bundled fonts for nearly every text: 0.6 em a letter, 1 em a
 * Chinese one.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LANGUAGES, speak } from '@/testing/hostLanguage';
import { readDayViewData } from './dayViewFields';
import { dayViewTexts } from './dayViewTexts';

const widthOf = (text: string): number =>
    [...text].reduce((sum, letter) => sum + (/\p{Script=Han}/u.test(letter) ? 1 : 0.6), 0);

/** The width of a text, whole or in parts. */
const widest = (texts: readonly string[] | readonly (readonly string[])[]): number =>
    typeof texts[0] === 'string'
        ? Math.max(...(texts as readonly string[]).map(widthOf))
        : (texts as readonly (readonly string[])[]).reduce((sum, part) => sum + widest(part), 0);

beforeEach(() => void vi.stubGlobal('window', { visRxWidget: {} }));
afterEach(() => vi.unstubAllGlobals());

describe('the fixed widths', () => {
    it.each(LANGUAGES)('are enough for the longest texts in %s', lang => {
        speak(lang);
        const texts = dayViewTexts({
            data: readDayViewData({}),
            lang,
            hasPlace: true,
            hasAppointments: true,
            hasHoliday: true,
        });

        for (const name of ['date', 'dateShort', 'week', 'sunTime', 'polarDay', 'whenDay', 'whenTime'] as const) {
            expect([name, widest(texts[name].texts())]).toEqual([
                name,
                expect.toSatisfy((em: number) => em <= texts[name].fixed + 0.001),
            ]);
        }
    });
});
