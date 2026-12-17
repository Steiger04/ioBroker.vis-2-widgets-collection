/**
 * The widget „Noch offen“ by its size (ADR-0122): the scrolling list, its first rows with a button for the others, and
 * the tile with its Mini-Dialog — none of them calmer than the house (ADR-0147).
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

import HouseOpenItemsCollectionWidget from './HouseOpenItemsCollectionWidget';
import { HOUSE_OPEN_ITEMS_START } from './openItemsPlan';

installDialogBoxObserver({ box: () => HOUSE_OPEN_ITEMS_START.dialogSize });

beforeEach(() => speak('en'));
afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

const LOW = { width: 360, height: 260 };
const EINFACH = { width: 440, height: 220 };
const TILE = { width: 156, height: 106 };

const ALL_OPEN = {
    'demo.0.porthole': 2,
    'demo.0.skylight': true,
    'demo.0.lock': 'UNLOCKED',
    'demo.0.lantern': true,
    'demo.0.reading': 40,
};

const mount = (scene: HouseScene): Promise<MountedHouseWidget> =>
    mountHouseWidget(HouseOpenItemsCollectionWidget, { values: ALL_OPEN, ...scene });

const titles = (root: ParentNode): (string | null)[] =>
    [...root.querySelectorAll('[data-house-row-title]')].map(one => one.textContent);
const stageOf = (container: HTMLElement): string | null | undefined =>
    container.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage');
const moreOf = (container: ParentNode): HTMLElement | null => container.querySelector<HTMLElement>('[data-house-more]');
const dialog = (): HTMLElement | null => document.querySelector<HTMLElement>('[role="dialog"]');
const listOf = (root: ParentNode): HTMLElement => root.querySelector<HTMLElement>('[data-house-list]')!;

const click = async (element: Element): Promise<void> => {
    await act(async () => {
        element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        await settled();
    });
};

describe('Voll', () => {
    it('has every row and scrolls, with the keys too', async () => {
        const { container } = await mount({ box: LOW });

        expect(stageOf(container)).toBe('voll');
        expect(titles(container)).toHaveLength(5);
        expect(getComputedStyle(listOf(container)).overflowY).toBe('auto');
        expect(listOf(container).tabIndex).toBe(0);
        expect(listOf(container).getAttribute('aria-label')).toBe('Still open');
    });

    it('is no stop for the keys where everything is in view', async () => {
        const { container } = await mount({ box: { width: 440, height: 460 } });

        expect(listOf(container).tabIndex).toBe(-1);
    });
});

describe('Einfach', () => {
    it('shows the first rows and names how many more there are', async () => {
        const { container } = await mount({ box: EINFACH });

        expect(stageOf(container)).toBe('einfach');
        expect(titles(container)).toEqual(['Galley window', 'Library window']);
        expect(moreOf(container)!.textContent).toBe('3 more entries');
    });

    it('opens the whole list in the dialog', async () => {
        const { container } = await mount({ box: EINFACH });
        await click(moreOf(container)!);

        expect(titles(dialog()!)).toHaveLength(5);
        expect(moreOf(dialog()!)).toBeNull();
    });

    it('has no button where every row is there', async () => {
        const { container } = await mount({
            box: EINFACH,
            values: { 'demo.0.porthole': 2, 'demo.0.lantern': true },
        });

        expect(titles(container)).toHaveLength(2);
        expect(moreOf(container)).toBeNull();
    });

    it('says which of the others are not readable', async () => {
        const { container } = await mount({ box: EINFACH, values: { ...ALL_OPEN, 'demo.0.sensor': undefined } });

        expect(moreOf(container)!.textContent).toBe('1 not readable · 4 more entries');
    });

    it('says that the list is not complete', async () => {
        const { container } = await mount({
            box: EINFACH,
            list: { ...DEMO_HOUSE, version: NEWER_VERSION },
            values: { 'demo.0.porthole': 2 },
        });

        expect(moreOf(container)!.textContent).toBe('Incomplete');
        await click(moreOf(container)!);
        expect(dialog()!.querySelector('[data-house-note]')).not.toBeNull();
    });

    it('stays the simple view in a large box where the user wants it so', async () => {
        const { container } = await mount({ box: { width: 600, height: 600 }, data: { ansicht: 'einfach' } });

        expect(stageOf(container)).toBe('einfach');
    });
});

describe('the tile', () => {
    const tileOf = (container: HTMLElement): (string | null | undefined)[] =>
        ['[data-heating-tile-count]', '[data-heating-hint]'].map(one => container.querySelector(one)?.textContent);

    it.each<[string, HouseScene['values'], string[]]>([
        ['what is open', ALL_OPEN, ['5', '2 windows open']],
        ['smoke', { ...ALL_OPEN, 'demo.0.detector': true }, ['Smoke', 'Galley']],
        ['„Ruhe“', {}, ['All quiet', 'All closed']],
        ['what is not readable', { 'demo.0.lock': undefined }, ['–', '1 not readable']],
    ])('says %s', async (_what, values, said) => {
        const { container } = await mount({ box: TILE, values });

        expect(stageOf(container)).toBe('mini');
        expect(tileOf(container)).toEqual(said);
    });

    it('opens the list, and turns nothing off itself', async () => {
        const { container, server } = await mount({ box: TILE });
        await click(container.querySelector('button[aria-haspopup="dialog"]')!);

        expect(titles(dialog()!)).toHaveLength(5);
        expect(server.writes).toEqual([]);
    });
});
