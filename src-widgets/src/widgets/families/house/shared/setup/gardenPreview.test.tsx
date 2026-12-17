/**
 * The widget „Garten“ in the preview of „Haus einrichten“: it shows the beds of the working copy, and operates nothing.
 */
import { act } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';

import { DEMO_HOUSE, settled } from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import { dialog, open, press, pressable } from '@/testing/houseSetupScene';
import type { DeviceList } from '../deviceList';

beforeEach(() => speak('en'));

const GARDEN: DeviceList = {
    ...DEMO_HOUSE,
    rooms: [
        { id: 'patio', name: 'Patio', places: { house: 'terrace' } },
        { id: 'yard', name: 'Yard', places: { house: 'garden', bungalow: 'garden' } },
    ],
    devices: [
        ...DEMO_HOUSE.devices,
        {
            id: 'lamp',
            room: 'yard',
            name: 'Lamp',
            kind: 'light',
            oid: 'demo.0.yardlamp',
            mapping: { on: [true], off: [false] },
        },
        {
            id: 'herbs',
            room: 'yard',
            name: 'Herbs',
            kind: 'bed',
            minutes: 15,
            tooLongAfter: 60,
            moisture: { oid: 'demo.0.soil' },
        },
    ],
};

it('has its toggle, and a tap on the light outside or a bed opens the room and writes to no device', async () => {
    const { server } = await open({
        list: GARDEN,
        before: server => server.holdObject('demo.0.soil', { type: 'number', unit: '%' }),
        values: { 'demo.0.yardlamp': false, 'demo.0.soil': 14 },
    });
    const preview = (): HTMLElement => dialog()!.querySelector('[data-house-preview]')!;
    await press('Garden', preview());
    expect(pressable('Garden', preview())?.getAttribute('aria-pressed')).toBe('true');
    expect(preview().textContent).toContain('Too dry: Herbs');

    for (const name of ['Yard: light off', 'Herbs: soil moisture 14%, dry']) {
        await press('Patio');
        const part = preview().querySelector(`[aria-label^="${name}"]`)!;
        act(() => void part.dispatchEvent(new MouseEvent('click', { bubbles: true })));
        await settled();
        // The room that was open closes at its own pace.
        await vi.waitFor(() =>
            expect(
                [...dialog()!.querySelectorAll<HTMLInputElement>('input[aria-label="Name of the room"]')].map(
                    input => input.value,
                ),
            ).toEqual(['Yard']),
        );
    }
    expect(server.writes).toEqual([]);
});
