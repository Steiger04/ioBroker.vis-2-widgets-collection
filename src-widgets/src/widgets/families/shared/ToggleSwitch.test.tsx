import { createTheme, ThemeProvider } from '@mui/material/styles';
import { act } from 'react';
import { expect, it } from 'vitest';

import { createTestRoot } from '@/testing/testRoots';

import ToggleSwitch from './ToggleSwitch';

it('shows that the keyboard stands on it', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    act(() =>
        createTestRoot(container).render(
            <ThemeProvider theme={createTheme()}>
                <ToggleSwitch
                    on
                    locked={false}
                    name="Aft lamp"
                    onToggle={() => undefined}
                />
            </ThemeProvider>,
        ),
    );
    const toggle = container.querySelector('[role="switch"]')!;
    expect(getComputedStyle(toggle).outlineStyle).not.toBe('solid');

    toggle.classList.add('Mui-focusVisible');
    expect(getComputedStyle(toggle).outlineStyle).toBe('solid');
});
