/**
 * Running digits in Ziffernplätze: the clock stands still in any font, also without a time.
 *
 * @module lib/datetime/Digits.test
 */
import { describe, expect, it } from 'vitest';

import { renderComponent } from '../testing/testHarness';
import Digits from './Digits';

const WIDTHS = { digit: 0.6, digitLeft: 0.05, digitRight: 0.1 };

/** Each Ziffernplatz with what stands in it and its width. */
const placesIn = (container: HTMLElement): string[] =>
    Array.from(
        container.querySelectorAll<HTMLElement>('[data-datetime-digit]'),
        ({ textContent, style }) => `${textContent} ${style.width}`,
    );

describe('digits', () => {
    it('stand each in a Ziffernplatz as wide as the widest digit, what is between them in none', () => {
        const { container } = renderComponent(Digits, { text: '14:05', font: 64, line: 1.08, textWidths: WIDTHS });

        expect(container.textContent).toBe('14:05');
        expect(placesIn(container)).toEqual(['1 0.6em', '4 0.6em', '0 0.6em', '5 0.6em']);
    });

    it('are drawn in the size and line they are given', () => {
        const { container } = renderComponent(Digits, { text: '14:05', font: 64, line: 1.08, textWidths: WIDTHS });
        const style = getComputedStyle(container.firstElementChild as HTMLElement);

        expect([style.fontSize, style.lineHeight]).toEqual(['64px', '1.08']);
    });

    it('are dashes in the same places without a time: „––:––“', () => {
        const { container } = renderComponent(Digits, {
            text: '14:05',
            font: 64,
            line: 1.08,
            textWidths: WIDTHS,
            blank: true,
        });

        expect(container.textContent).toBe('––:––');
        expect(placesIn(container)).toEqual(['– 0.6em', '– 0.6em', '– 0.6em', '– 0.6em']);
    });
});
