/**
 * „Bilder in 3D“ in the card „Gebäude“ of „Haus einrichten“ (ADR-0148): what is stored of the switch, what it does
 * to the preview and to the widgets, and what is said where the device renders none.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { speak } from '@/testing/hostLanguage';
import { DEMO_HOUSE, mountHouseWidget, settled } from '@/testing/houseScene';
import { button, dialog, open, press, pressable, storedIn, turn } from '@/testing/houseSetupScene';
import { browserMemory, pictureBox, picturesLoaded, studioStandIn, type StudioCase } from '@/testing/studioStandIn';
import HouseOverviewCollectionWidget from '@/widgets/families/house/HouseOverviewCollectionWidget/HouseOverviewCollectionWidget';
import type { DeviceList } from '../deviceList';

/** The invented house with two of its rooms in the picture. */
const PLACED: DeviceList = {
    ...DEMO_HOUSE,
    rooms: DEMO_HOUSE.rooms.map(room => ({
        ...room,
        places: room.id === 'galley' ? { house: 'lowerLeft' } : room.id === 'library' ? { house: 'attic' } : {},
    })),
};
const OFF: DeviceList = { ...PLACED, renderedPictures: false };
/** A house nobody has given a device yet. */
const EMPTY: DeviceList = { ...DEMO_HOUSE, rooms: [], devices: [] };
const SWITCH = '3D pictures';

beforeEach(() => {
    speak('en');
    pictureBox({ width: 776, height: 394 });
});
afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

const preview = (): HTMLElement => dialog()!.querySelector('[data-house-preview]')!;
const isRendered = (within: HTMLElement): boolean => !!within.querySelector('[data-house-shown]');
const isOn = (): boolean => {
    const name = [...dialog()!.querySelectorAll('label')].find(({ textContent }) => textContent === SWITCH)!;
    return (document.getElementById(name.htmlFor) as HTMLInputElement).checked;
};
/** Why there are no gerechnete Bilder, as the card says it. */
const reason = (): string => dialog()!.querySelector('[data-house-pictures] [role="status"]')?.textContent ?? '';
/** Opens the card, with the pictures that are finished by then on the page. */
async function openCard(...scene: Parameters<typeof open>): ReturnType<typeof open> {
    const mounted = await open(...scene);
    await press('Building');
    picturesLoaded(preview());
    return mounted;
}
const tap = (target: Element): Promise<void> => {
    act(() => void target.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    return settled();
};

describe('the switch', () => {
    it('is on, and only that it is off is stored', async () => {
        const { server } = await openCard({ list: PLACED });
        expect(isOn()).toBe(true);
        await turn(SWITCH);
        expect(isOn()).toBe(false);
        await press('Apply');
        expect(storedIn(server)).toEqual(OFF);
        expect(JSON.parse(server.writes[0].value as string)).toMatchObject({ version: 2, renderedPictures: false });
    });

    it('leaves nothing behind when it is turned on again', async () => {
        const { server } = await openCard({ list: OFF });
        expect(isOn()).toBe(false);
        await turn(SWITCH);
        await press('Apply');
        expect(storedIn(server)).toEqual(PLACED);
        expect(server.writes[0].value).not.toContain('renderedPictures');
    });

    it('is a step like the others: undone, redone, and no change once it is back', async () => {
        await openCard({ list: PLACED });
        await turn(SWITCH);
        await press('Undo');
        expect(isOn()).toBe(true);
        expect(button('Apply').disabled).toBe(true);
        await press('Redo');
        expect(isOn()).toBe(false);
        await turn(SWITCH);
        expect(button('Apply').disabled).toBe(true);
    });

    it('is asked about on „Cancel“, which stores nothing', async () => {
        const { server } = await openCard({ list: PLACED });
        await turn(SWITCH);
        await press('Cancel');
        await press('Discard');
        await vi.waitFor(() => expect(dialog()).toBeNull());
        expect(server.writes).toEqual([]);
    });
});

describe('the pictures', () => {
    it('are drawn in the preview at once and rendered again as soon', async () => {
        await openCard({ list: PLACED, studio: studioStandIn().studio });
        expect(isRendered(preview())).toBe(true);
        await turn(SWITCH);
        expect(isRendered(preview())).toBe(false);
        await turn(SWITCH);
        await vi.waitFor(() => {
            picturesLoaded(preview());
            expect(isRendered(preview())).toBe(true);
        });
    });

    it('of a widget follow what is stored, not the draft, and nothing is asked for any more', async () => {
        const { studio, made } = studioStandIn();
        const { container, server } = await mountHouseWidget(HouseOverviewCollectionWidget, { list: PLACED, studio });
        picturesLoaded(container);
        const window = await openCard({ list: PLACED, studio });
        await turn(SWITCH);
        expect(isRendered(container)).toBe(true);

        await press('Apply');
        await server.store(storedIn(window.server));
        expect(isRendered(container)).toBe(false);
        const before = made.length;
        await server.report('demo.0.lantern', true);
        await new Promise(resolve => setTimeout(resolve, 200));
        await settled();
        expect(made).toHaveLength(before);
        expect(isRendered(container)).toBe(false);

        await server.store(PLACED);
        await vi.waitFor(() => {
            picturesLoaded(container);
            expect(isRendered(container)).toBe(true);
        });
        expect(made).toHaveLength(before + 1);
    });

    it('stay drawn where they are off from the start: what renders them is not even loaded', async () => {
        const { studio, loads } = studioStandIn();
        const { container } = await mountHouseWidget(HouseOverviewCollectionWidget, { list: OFF, studio });
        await openCard({ list: OFF, studio });
        await settled();
        expect(loads()).toBe(0);
        expect(isRendered(container)).toBe(false);
        expect(container.querySelector('[data-house-drawn-picture]')).not.toBeNull();
    });
});

describe('a device that renders none', () => {
    const REASONS: Record<Exclude<StudioCase, 'finished'>, string> = {
        noWebGl: 'cannot display 3D pictures',
        noGpu: 'does not use the graphics chip',
        tooSlow: 'took too long',
        contextLost: 'stopped the 3D display several times',
        notLoaded: 'could not be loaded',
        failed: 'could not be made',
    };
    const RETRY = 'Try again';

    it.each(Object.entries(REASONS) as [keyof typeof REASONS, string][])(
        'says why (%s), and can be tried again unless its browser can not at all',
        async (refusal, words) => {
            const { studio, turn: becomes } = studioStandIn(refusal);
            await openCard({ list: PLACED, studio });
            await vi.waitFor(() => expect(reason()).toContain(words), { timeout: 4000 });
            expect(isOn()).toBe(true);
            expect(isRendered(preview())).toBe(false);
            if (refusal === 'noWebGl') {
                expect(pressable(RETRY)).toBeUndefined();
                return;
            }
            becomes('finished');
            button(RETRY).focus();
            await press(RETRY);
            expect(reason()).toBe('');
            expect(dialog()!.contains(document.activeElement)).toBe(true);
            await vi.waitFor(() => {
                picturesLoaded(preview());
                expect(isRendered(preview())).toBe(true);
            });
        },
    );

    it.each(['noWebGl', 'noGpu'] as const)(
        'says so (%s) as well where the preview has no picture yet, without loading what makes them',
        async refusal => {
            const { studio, loads } = studioStandIn(refusal);
            await openCard({ list: EMPTY, studio });
            await vi.waitFor(() => expect(reason()).toContain(REASONS[refusal]));
            expect(preview().querySelector('.house-rendered')).toBeNull();
            expect(loads()).toBe(0);
        },
    );

    it('says it again where it is tried again and there is still no picture in the preview', async () => {
        const { studio, turn: becomes } = studioStandIn('noGpu');
        await openCard({ list: EMPTY, studio });
        await vi.waitFor(() => expect(reason()).toContain(REASONS.noGpu));
        await press(RETRY);
        await vi.waitFor(() => expect(reason()).toContain(REASONS.noGpu));
        becomes('finished');
        await press(RETRY);
        await settled();
        expect(reason()).toBe('');
    });

    it('is not even looked at while the pictures are off', async () => {
        const memory = browserMemory();
        await openCard({ list: { ...EMPTY, renderedPictures: false }, studio: studioStandIn('noGpu', memory).studio });
        await settled();
        expect(memory.length).toBe(0);
    });

    it('has nothing to say of it while the pictures are off', async () => {
        const { studio } = studioStandIn('noGpu');
        await openCard({ list: PLACED, studio });
        await vi.waitFor(() => expect(reason()).not.toBe(''));
        await turn(SWITCH);
        expect(reason()).toBe('');
        await turn(SWITCH);
        expect(reason()).not.toBe('');
    });
});

describe.each([
    ['drawn', OFF],
    ['rendered', PLACED],
])('the %s picture of the preview', (kind, list) => {
    it('leads to the room that is tapped, gives one a place, and writes to no device', async () => {
        const { server } = await openCard({ list, studio: studioStandIn().studio });
        const at = (place: string): Element => preview().querySelector(`[data-house-place="${place}"]`)!;
        const isOpen = (room: string): string | null => button(room, dialog()!).getAttribute('aria-expanded');
        expect(isRendered(preview())).toBe(kind === 'rendered');

        await tap(at('attic'));
        expect(isOpen('Library')).toBe('true');
        await tap(at('lowerLeft'));
        expect(isOpen('Galley')).toBe('true');

        await press('Porch');
        await vi.waitFor(() => {
            picturesLoaded(preview());
            expect(at('cellar').getAttribute('aria-label')).toBe('Cellar (free). Put Porch here');
        });
        await tap(at('cellar'));
        expect(at('cellar').getAttribute('aria-label')).toMatch(/^Porch:/);
        expect(server.writes).toEqual([]);
        await press('Apply');
        expect(storedIn(server).rooms.find(({ id }) => id === 'porch')?.places).toEqual({ house: 'cellar' });
    });
});
