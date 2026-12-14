/**
 * The ± button's keyboard focus.
 *
 * @module widgets/families/heating/shared/StepButton.test
 */
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { collectionScene, testScopedMount } from '@/testing/collectionScene';
import { ruleValue } from '@/testing/cssRules';
import { mockReducedMotion } from '@/testing/reducedMotion';
import { StepButton } from './StepButton';

const mountBody = testScopedMount();

describe('StepButton', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it.each(['round', 'sign'] as const)(
        'shows its keyboard focus without the ripple under prefers-reduced-motion (%s)',
        variant => {
            mockReducedMotion(true);
            const { container } = mountBody(
                () => (
                    <StepButton
                        direction="up"
                        label="Raise"
                        disabled={false}
                        size={40}
                        iconSize={20}
                        variant={variant}
                        onClick={() => {}}
                    />
                ),
                collectionScene('step-button', {}, undefined),
            );
            const button = container.querySelector('button')!;
            act(() => button.focus());

            expect(ruleValue(button, 'outline-style')).toBe('solid');
        },
    );
});
