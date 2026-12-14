import { describe, expect, it } from 'vitest';
import { act } from 'react';
import Box from '@mui/material/Box';
import { createTestRoot } from './testRoots';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** Emotion's `<style>` elements in the document. */
const emotionStyles = (): number => document.querySelectorAll('style[data-emotion]').length;

/** Renders a box Emotion styles, and returns its colour as the browser computes it. */
const renderedColour = (): string => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createTestRoot(container);
    act(() =>
        root.render(
            <Box
                data-probe
                sx={{ color: 'rgb(1, 2, 3)' }}
            />,
        ),
    );
    return getComputedStyle(container.querySelector('[data-probe]')!).color;
};

// The two tests run in this order: the second sees what the first left behind.
describe('the Emotion sheet between tests', () => {
    it('holds the rules of what a test renders', () => {
        expect(renderedColour()).toBe('rgb(1, 2, 3)');
        expect(emotionStyles()).toBeGreaterThan(0);
    });

    it('is empty at the start of the next test, and styles what it renders anew', () => {
        expect(emotionStyles()).toBe(0);
        expect(renderedColour()).toBe('rgb(1, 2, 3)');
    });
});
