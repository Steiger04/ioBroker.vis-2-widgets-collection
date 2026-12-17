/**
 * The widget „Haustür“ by its size (ADR-0122): the whole farewell, the words beside the picture, and the tile with its
 * Mini-Dialog — none of them calmer than the house (ADR-0147).
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { installDialogBoxObserver } from '@/testing/dialogBoxObserver';
import {
    DEMO_HOUSE,
    mountHouseWidget,
    settled,
    type HouseScene,
    type MountedHouseWidget,
    NEWER_VERSION,
} from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';

import HouseFrontDoorCollectionWidget from './HouseFrontDoorCollectionWidget';
import { HOUSE_FRONT_DOOR_START } from './frontDoorPlan';

installDialogBoxObserver({ box: () => HOUSE_FRONT_DOOR_START.dialogSize });

beforeEach(() => speak('en'));
afterEach(() => void vi.restoreAllMocks());

const EINFACH = { width: 336, height: 176 };
const TILE = { width: 156, height: 106 };
const LEAVING = { 'demo.0.porthole': 2, 'demo.0.lantern': true, 'demo.0.lock': 'UNLOCKED' };

const mount = (scene: HouseScene): Promise<MountedHouseWidget> =>
    mountHouseWidget(HouseFrontDoorCollectionWidget, { values: LEAVING, ...scene });
const stageOf = (container: HTMLElement): string | null | undefined =>
    container.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage');
const textOf = (root: ParentNode, selector: string): string | undefined =>
    root.querySelector(selector)?.textContent ?? undefined;
const dialog = (): HTMLElement | null => document.querySelector<HTMLElement>('[role="dialog"]');
const click = async (element: Element): Promise<void> => {
    await act(async () => {
        element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        await settled();
    });
};

describe('Einfach', () => {
    it('has the word and one line beside the picture, and no button of the farewell', async () => {
        const { container } = await mount({ box: EINFACH });

        expect(stageOf(container)).toBe('einfach');
        expect(textOf(container, '[data-house-word]')).toBe('One moment');
        expect(textOf(container, '[data-house-farewell-text]')).toBe('1 window · Front door · 1 light');
        expect(container.querySelector('[data-house-action]')).toBeNull();
    });

    it('says that something is not known', async () => {
        const { container } = await mount({ box: EINFACH, list: { ...DEMO_HOUSE, version: NEWER_VERSION } });

        expect(textOf(container, '[data-house-farewell-text]')).toBe('1 window · Front door · 1 light · Incomplete');
    });

    it('names the emergency number before the rooms, which may be many', async () => {
        const { container } = await mount({ box: EINFACH, values: { ...LEAVING, 'demo.0.detector': true } });

        expect(textOf(container, '[data-house-word]')).toBe('Get out');
        expect(textOf(container, '[data-house-farewell-text]')).toBe('Call 112 once you are outside. Smoke: Galley');
    });

    it('opens the whole widget from its picture', async () => {
        const { container, server } = await mount({ box: EINFACH });
        const picture = container.querySelector<HTMLElement>('button[data-house-picture]')!;
        expect(picture.getAttribute('aria-label')).toBe('One moment. 1 window · Front door · 1 light');
        await click(picture);

        expect(textOf(dialog()!, '[data-house-action]')).toBe('Turn off 1 light');
        expect(dialog()!.querySelector('button[data-house-picture]')).toBeNull();
        expect(server.writes).toEqual([]);
    });

    it('stays the simple view in a large box where the user wants it so', async () => {
        const { container } = await mount({ box: { width: 600, height: 600 }, data: { ansicht: 'einfach' } });

        expect(stageOf(container)).toBe('einfach');
    });
});

describe('the tile', () => {
    const tileOf = (container: HTMLElement): (string | null | undefined)[] =>
        ['[data-heating-tile-count]', '[data-heating-hint]'].map(one => container.querySelector(one)?.textContent);

    it.each<[string, HouseScene, string[]]>([
        ['what is open', {}, ['One moment', '1 window open']],
        ['smoke', { values: { ...LEAVING, 'demo.0.detector': true } }, ['Smoke', 'Galley']],
        ['„Geh ruhig“', { values: {} }, ['You can go', 'All closed']],
        ['what is not readable', { values: { 'demo.0.lock': undefined } }, ['–', '1 not readable']],
        [
            'nothing of a door there is none of',
            { values: {}, list: { ...DEMO_HOUSE, devices: DEMO_HOUSE.devices.filter(({ kind }) => kind !== 'lock') } },
            ['You can go', 'No window open. No light on'],
        ],
    ])('says %s', async (_what, scene, said) => {
        const { container } = await mount({ box: TILE, ...scene });

        expect(stageOf(container)).toBe('mini');
        expect(tileOf(container)).toEqual(said);
    });

    it('opens the farewell, and does nothing itself', async () => {
        const { container, server } = await mount({ box: TILE });
        await click(container.querySelector('button[aria-haspopup="dialog"]')!);

        expect(textOf(dialog()!, '[data-house-action]')).toBe('Turn off 1 light');
        expect(server.writes).toEqual([]);
    });
});
