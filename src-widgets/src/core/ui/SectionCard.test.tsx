/**
 * The head of a section card: a long summary gives way to the title and the arrow.
 */
import { act } from 'react';
import { expect, it } from 'vitest';

import { createTestRoot } from '@/testing/testRoots';
import SectionCard from './SectionCard';

it('lets a long summary be cut off instead of pushing the title and the arrow out of the card', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    act(() =>
        createTestRoot(container).render(
            <SectionCard
                title="Rooms"
                summary={'12 lights, '.repeat(40)}
            >
                body
            </SectionCard>,
        ),
    );

    // Without it a flex item is never narrower than its text, and the head grows beyond the card on both sides.
    const content = container.querySelector('.MuiAccordionSummary-content')!;
    expect(getComputedStyle(content).minWidth).toMatch(/^0(px)?$/);
});
