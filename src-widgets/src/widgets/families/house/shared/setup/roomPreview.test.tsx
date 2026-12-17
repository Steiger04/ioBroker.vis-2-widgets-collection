/**
 * The widget „Raum“ in the preview of „Haus einrichten“: it shows the room that is open on the left, from the working
 * copy, and operates nothing.
 */
import { act } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';

import { speak } from '@/testing/hostLanguage';
import { settled } from '@/testing/houseScene';
import { dialog, open, press, type } from '@/testing/houseSetupScene';

beforeEach(() => speak('en'));

const preview = (): HTMLElement => dialog()!.querySelector('[data-house-preview]')!;
const shown = (): string | undefined => preview().querySelector('[data-heating-head-name]')?.textContent ?? undefined;
const line = (): string | undefined => preview().querySelector('[data-heating-head-second]')?.textContent ?? undefined;

it('shows the open room, as it is renamed and with what its devices report', async () => {
    const { server } = await open({ values: { 'demo.0.reading': 40 } });
    await press('Room', preview());
    // Before one is open: the first of the list.
    expect(shown()).toBe('Galley');

    await press('Library');
    expect(shown()).toBe('Library');
    expect(line()).toBe('Light on · Window closed');

    await vi.waitFor(() => expect(dialog()!.querySelectorAll('input[aria-label="Name of the room"]')).toHaveLength(1));
    type('Name of the room', 'Reading room');
    expect(shown()).toBe('Reading room');
    expect(server.writes).toEqual([]);
});

it('switches no lamp there', async () => {
    const { server } = await open();
    await press('Room', preview());
    const toggle = preview().querySelector<HTMLElement>('[role="switch"]')!;
    await act(async () => {
        toggle.click();
        await settled();
    });

    expect(toggle.getAttribute('aria-disabled')).toBe('true');
    expect(server.writes).toEqual([]);
});

it('shows another room where the open one is removed', async () => {
    await open();
    await press('Room', preview());
    await press('Library');
    await press('Remove the room and its devices');

    expect(shown()).toBe('Galley');
});
