/**
 * The widget „Haus“ by its size (ADR-0122): Voll, Einfach and the tile with its Mini-Dialog. What the house itself says
 * is `HouseOverviewCollectionWidget.test`; here that no size hides smoke or makes the house calmer than it is
 * (ADR-0147), and that the tile operates nothing.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { contrastOrThrow } from '@/testing/contrastOracle';
import { installDialogBoxObserver } from '@/testing/dialogBoxObserver';
import {
    DEMO_HOUSE,
    mountHouseWidget,
    settled,
    type HouseScene,
    type HouseServer,
    type MountedHouseWidget,
    withStayingLamp,
    NEWER_VERSION,
} from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import type { DeviceList } from '@/widgets/families/house/shared/deviceList';

import HouseOverviewCollectionWidget from './HouseOverviewCollectionWidget';
import { TILE_PICTURE_OPACITY } from './HouseOverviewContent';
import { HOUSE_OVERVIEW_START } from './houseOverviewPlan';

installDialogBoxObserver({ box: () => HOUSE_OVERVIEW_START.dialogSize });

beforeEach(() => speak('en'));
afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

/** The Content-Box of a widget of this size without header and footer. */
const inside = (width: number, height: number): { width: number; height: number } => ({
    width: width - 24,
    height: height - 24,
});
const TILE = inside(180, 130);
const EINFACH = inside(320, 300);
const NARROW = inside(344, 620);

/** The demo house with its rooms and its front door in the picture. */
const HOUSE: DeviceList = {
    ...DEMO_HOUSE,
    unlockAllowed: true,
    rooms: DEMO_HOUSE.rooms.map((room, index) => ({
        ...room,
        places: { house: ['lowerLeft', 'lowerRight', 'besideDoor'][index] },
    })),
};

const mount = (scene: HouseScene = {}): Promise<MountedHouseWidget> =>
    mountHouseWidget(HouseOverviewCollectionWidget, { box: TILE, list: HOUSE, ...scene });

const stageOf = (container: HTMLElement): string | null | undefined =>
    container.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage');
const textOf = (container: ParentNode, selector: string): string | undefined =>
    container.querySelector(selector)?.textContent ?? undefined;

/** What a tile says: its value and the line below. */
const tileOf = (container: HTMLElement): (string | undefined)[] => [
    textOf(container, '[data-heating-tile-count]'),
    textOf(container, '[data-heating-hint]'),
];

const openerOf = (container: HTMLElement): HTMLElement =>
    container.querySelector<HTMLElement>('button[aria-haspopup="dialog"]')!;
const dialog = (): HTMLElement => document.querySelector<HTMLElement>('[role="dialog"]')!;

const click = async (element: Element): Promise<void> => {
    await act(async () => {
        element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        await settled();
    });
};

const written = (server: HouseServer): unknown[] => server.writes.map(({ id, value }) => [id, value]);

describe('the tile', () => {
    it('says how much is open, and what first', async () => {
        const { container } = await mount({
            values: { 'demo.0.porthole': 1, 'demo.0.skylight': true, 'demo.0.lock': 'UNLOCKED' },
        });

        expect(stageOf(container)).toBe('mini');
        expect(tileOf(container)).toEqual(['3 left', '2 windows open']);
    });

    it('says everything in full in a wide and low box', async () => {
        const { container } = await mount({
            box: inside(1200, 420),
            values: { 'demo.0.lock': 'UNLOCKED', 'demo.0.porthole': 2, 'demo.0.lantern': true },
        });

        expect(textOf(container, '[data-heating-head-second]')).toBe('1 window · Front door · 1 light');
        expect(textOf(container, '[data-house-counter="lock"] [data-house-counter-value]')).toBe('unlocked');
        expect(textOf(container, '[data-house-counter="window"] [data-house-counter-label]')).toBe('Windows');
        expect(container.querySelector('[data-house-counter="window"] button')!.getAttribute('aria-label')).toBeNull();
    });

    it.each<[string, HouseScene['values'], string]>([
        ['the front door', { 'demo.0.lock': 'UNLOCKED', 'demo.0.lantern': true }, 'Front door unlocked'],
        ['the light', { 'demo.0.lantern': true }, '1 light on'],
    ])('names %s where nothing before it is open', async (_what, values, said) => {
        const { container } = await mount({ values });

        expect(tileOf(container)[1]).toBe(said);
    });

    it('is at ease when everything is closed and off', async () => {
        const { container } = await mount();

        expect(tileOf(container)).toEqual(['All quiet', 'All closed']);
    });

    it.each<[string, HouseScene, string]>([
        ['a device without a value', { values: { 'demo.0.porthole': undefined } }, '1 not readable'],
        ['a value nobody knows', { values: { 'demo.0.lock': 'JAMMED' } }, '1 not readable'],
        ['a silent smoke detector', { values: { 'demo.0.detector': undefined } }, '1 not readable'],
        ['a device that has not answered yet', { before: one => one.silence('demo.0.lock') }, 'Reading the devices …'],
        ['a list of a newer version', { list: { ...HOUSE, version: NEWER_VERSION } }, 'Incomplete'],
        [
            'a list with an entry that is no device',
            { list: { ...HOUSE, devices: [...HOUSE.devices, { id: 'x' }] } as unknown as DeviceList },
            'Incomplete',
        ],
        ['a list that is none', { list: 'no list' }, 'Device list not readable'],
        ['no device', { list: { ...HOUSE, devices: [] } }, 'Not set up yet'],
        [
            'nothing but a smoke detector',
            { list: { ...HOUSE, devices: HOUSE.devices.filter(({ kind }) => kind === 'smoke') } },
            'No windows, doors or lamps set up',
        ],
    ])('is not at ease with %s', async (_what, scene, said) => {
        const { container } = await mount(scene);

        expect(tileOf(container)).toEqual(['–', said]);
        expect(openerOf(container).getAttribute('aria-label')).toBe(`House, ${said}`);
    });

    it('is not at ease without a connection', async () => {
        const { container, server } = await mount();
        await act(async () => server.disconnect());

        expect(tileOf(container)).toEqual(['–', 'No connection']);
    });

    it('names what is not readable before what is open', async () => {
        const { container } = await mount({
            values: { 'demo.0.porthole': undefined, 'demo.0.skylight': true },
        });

        expect(tileOf(container)).toEqual(['1 left', '1 not readable · 1 window open']);
        expect(container.querySelector('[data-heating-status="triangle"]')).not.toBeNull();
    });

    it('reads on the brightest part of the house behind it', () => {
        // White of the picture over the night of the tile.
        const [r, g, b] = [10, 18, 40].map(night => night + (255 - night) * TILE_PICTURE_OPACITY);

        expect(contrastOrThrow('#ffffff', `rgb(${r}, ${g}, ${b})`)).toBeGreaterThanOrEqual(4.5);
    });

    it('operates nothing: all of it opens the dialog', async () => {
        const { container } = await mount();

        expect(container.querySelectorAll('button, [role="button"], [tabindex="0"]')).toHaveLength(1);
        expect(container.querySelector('[data-house-place="lowerLeft"]')).not.toBeNull();
    });
});

describe('smoke', () => {
    const SMOKE = { 'demo.0.detector': true, 'demo.0.skylight': true };

    it('is all the tile says, and is said aloud', async () => {
        const { container } = await mount({ values: SMOKE });

        expect(tileOf(container)).toEqual(['Smoke', 'Galley']);
        expect(textOf(container, '[role="alert"]')).toBe('Smoke, Galley');
        expect(openerOf(container).getAttribute('aria-label')).toBe('House, Smoke, Galley');
    });

    it('stays in the tile when the connection is lost', async () => {
        const { container, server } = await mount({ values: SMOKE });
        await act(async () => server.disconnect());

        expect(tileOf(container)[0]).toBe('Smoke');
    });

    it.each([
        ['Voll', 'voll', HOUSE_OVERVIEW_START.least],
        ['the narrow Voll', 'voll', NARROW],
        ['Einfach', 'einfach', EINFACH],
    ])('is called out in %s with the room and the number', async (_name, stage, box) => {
        const { container } = await mount({ box: { ...box, height: box.height + 24 }, values: SMOKE });

        expect(stageOf(container)).toBe(stage);
        expect(textOf(container, '[role="alert"]')).toBe('Smoke: GalleyGet out, call 112.');
    });
});

describe('the dialog of the tile', () => {
    /** The dialog after the tap that opened it. */
    const openDialog = async (container: HTMLElement): Promise<HTMLElement> => {
        await click(openerOf(container));
        return dialog();
    };

    it('shows the whole widget, also for a widget held in Einfach', async () => {
        const { container } = await mount({ data: { ansicht: 'einfach' } });
        const shown = await openDialog(container);

        expect(shown.querySelectorAll('[data-house-counter]')).toHaveLength(3);
        expect(textOf(shown, '[data-house-action]')).toBe('All is off');
    });

    it('takes no tap with the tap that opened it, then operates the house and says so', async () => {
        vi.useFakeTimers({ toFake: ['performance'] });
        const { container, server } = await mount({ values: { 'demo.0.lock': 'UNLOCKED' } });
        const shown = await openDialog(container);
        const door = shown.querySelector('[data-house-door]')!;
        const room = shown.querySelector('[data-house-place="lowerLeft"]')!;

        await click(door);
        await click(room);
        expect(written(server)).toEqual([]);

        vi.advanceTimersByTime(600);
        await click(room);
        expect(written(server)).toEqual([['demo.0.lantern', true]]);
        expect(shown.querySelector('[aria-live]')?.textContent).not.toBe('');
    });

    it('does not ask to unlock the front door with the tap that opened it', async () => {
        const { container } = await mount();
        const shown = await openDialog(container);
        await click(shown.querySelector('[data-house-door]')!);

        expect(document.querySelectorAll('[role="dialog"], [role="alertdialog"]')).toHaveLength(1);
    });
});

describe('Einfach', () => {
    it('is the name with the chip over the house that can be operated', async () => {
        const { container, server } = await mount({ box: EINFACH, values: { 'demo.0.skylight': true } });

        expect(stageOf(container)).toBe('einfach');
        expect(textOf(container, '[data-heating-head]')).toBe('House1 left');
        expect(container.querySelector('[data-house-counter]')).toBeNull();
        await click(container.querySelector('[data-house-place="lowerLeft"]')!);
        expect(written(server)).toEqual([['demo.0.lantern', true]]);
    });

    it('says below the picture what is not readable while the chip counts what is open', async () => {
        const { container } = await mount({
            box: EINFACH,
            values: { 'demo.0.skylight': true, 'demo.0.porthole': undefined },
        });

        expect(textOf(container, '[data-house-note]')).toBe('1 not readable');
    });

    it('says that the devices are still being read', async () => {
        const { container } = await mount({ box: EINFACH, before: one => one.silence('demo.0.lock') });

        expect(textOf(container, '[data-house-note]')).toBe('Reading the devices …');
    });

    it('is the most a widget with „ansicht“ einfach shows', async () => {
        const { container } = await mount({ box: inside(800, 700), data: { ansicht: 'einfach' } });

        expect(stageOf(container)).toBe('einfach');
    });
});

describe('the narrow Voll', () => {
    const counters = (container: HTMLElement): string[] =>
        [...container.querySelectorAll('[data-house-counter]')].map(one => one.textContent ?? '');

    it.each<[string, HouseScene, string[]]>([
        ['closed', {}, ['Windowsclosed', 'Front doorlocked', 'Lightall off']],
        [
            'closed, with a lamp that stays on',
            withStayingLamp(HOUSE),
            ['Windowsclosed', 'Front doorlocked', 'Lightrest off'],
        ],
        [
            'open',
            { values: { 'demo.0.skylight': true, 'demo.0.lock': 'UNLOCKED', 'demo.0.lantern': true } },
            ['Windows1 open', 'Front doorunlocked', 'Light1 on'],
        ],
        [
            'not readable',
            { values: { 'demo.0.skylight': undefined, 'demo.0.porthole': 2, 'demo.0.lock': undefined } },
            ['Windows?1 open', 'Front door?–', 'Lightall off'],
        ],
    ])('counts in few letters what is %s', async (_what, scene, said) => {
        const { container } = await mount({ box: NARROW, ...scene });

        expect(stageOf(container)).toBe('voll');
        expect(counters(container)).toEqual(said);
    });

    it('says the whole of it to who hears it', async () => {
        const { container } = await mount({ box: NARROW, values: { 'demo.0.lock': undefined } });

        expect(container.querySelector('[data-house-counter="lock"] button')?.getAttribute('aria-label')).toBe(
            'Front door: 1 not readable',
        );
    });
});
