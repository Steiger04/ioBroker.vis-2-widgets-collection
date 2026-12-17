/**
 * The widget „Raum“ as vis-2 renders it, over an invented house: what it says of its room and when, its switch, and
 * that it never sounds calmer than the devices are (ADR-0147).
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { installDialogBoxObserver } from '@/testing/dialogBoxObserver';
import {
    DEMO_HOUSE,
    mountHouseWidget,
    settled,
    type HouseScene,
    type HouseServer,
    type MountedHouseWidget,
    NEWER_VERSION,
} from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import type { DeviceList, HouseDevice } from '@/widgets/families/house/shared/deviceList';

import HouseRoomCollectionWidget from './HouseRoomCollectionWidget';
import { ROOM_START } from './roomPlan';

installDialogBoxObserver({ box: () => ROOM_START.dialogSize });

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
const VOLL = inside(360, 384);
const EINFACH = inside(320, 170);
const TILE = inside(180, 130);
const SIZES = [
    ['Voll', VOLL],
    ['Einfach', EINFACH],
    ['the tile', TILE],
] as const;

const mount = (scene: HouseScene = {}, raum: string | undefined = 'galley'): Promise<MountedHouseWidget> =>
    mountHouseWidget(HouseRoomCollectionWidget, { box: VOLL, ...scene, data: { raum, ...scene.data } });

/** The demo house with more devices. */
const withDevices = (...devices: HouseDevice[]): DeviceList => ({
    ...DEMO_HOUSE,
    devices: [...DEMO_HOUSE.devices, ...devices],
});
const sensor = (id: string, room: string): HouseDevice => ({
    id,
    room,
    name: id,
    kind: 'temperature',
    oid: `demo.0.${id}`,
});

const textOf = (container: ParentNode, selector: string): string | undefined =>
    container.querySelector(selector)?.textContent ?? undefined;
const stageOf = (container: HTMLElement): string | null | undefined =>
    container.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage');
const nameOf = (container: ParentNode): string | undefined => textOf(container, '[data-heating-head-name]');
const lineOf = (container: ParentNode): string | undefined => textOf(container, '[data-heating-head-second]');
const chipOf = (container: ParentNode): string | undefined => textOf(container, '[data-heating-chip]');
const temperatureOf = (container: ParentNode): string | undefined => textOf(container, '[data-house-temperature]');
const tileOf = (container: HTMLElement): (string | undefined)[] => [
    textOf(container, '[data-heating-tile-count]'),
    textOf(container, '[data-heating-hint]'),
];
const switchOf = (container: ParentNode): HTMLElement | null => container.querySelector('[role="switch"]');
const pictureOf = (container: ParentNode): string | null | undefined =>
    container.querySelector('[data-house-window]')?.getAttribute('aria-label');
const interiorOf = (container: ParentNode): string | null | undefined =>
    container.querySelector('[data-house-window]')?.getAttribute('data-house-window');

const click = async (element: Element): Promise<void> => {
    await act(async () => {
        element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        await settled();
    });
};
const written = (server: HouseServer): unknown[] => server.writes.map(({ id, value }) => [id, value]);

describe('what the widget says of its room', () => {
    it('is its name, its light and its window, and in the picture the same', async () => {
        const { container } = await mount({ values: { 'demo.0.lantern': true, 'demo.0.porthole': 1 } });

        expect(nameOf(container)).toBe('Galley');
        expect(lineOf(container)).toBe('Light on · Window tilted');
        expect(chipOf(container)).toBe('Tilted');
        expect(pictureOf(container)).toBe('Galley: no smoke, light on, window tilted');
    });

    it('is that its lamp has confirmed nothing, and it can be operated all the same', async () => {
        const { container } = await mount({
            before: server => server.hold('demo.0.lantern', false, { ack: false }),
        });

        expect(lineOf(container)).toBe('Window closed');
        expect(chipOf(container)).toBe('1 not confirmed');
        expect(switchOf(container)?.getAttribute('aria-checked')).toBe('false');
    });

    describe('where a lamp stays on', () => {
        const tank = (id: string, name: string): HouseDevice => ({
            id,
            room: 'galley',
            name,
            kind: 'light',
            oid: `demo.0.${id}`,
            mapping: { on: [true], off: [false] },
            staysOn: true,
        });
        const onlyStaying = (...lamps: HouseDevice[]): DeviceList => ({
            ...DEMO_HOUSE,
            devices: [...DEMO_HOUSE.devices.filter(({ id }) => id !== 'lantern'), ...lamps],
        });

        it.each(SIZES.slice(0, 2))(
            'names it in %s, and the switch speaks of the lamps it turns on',
            async (_stage, box) => {
                const { container, server } = await mount({
                    box,
                    list: withDevices(tank('tank', 'Aquarium')),
                    values: { 'demo.0.tank': true },
                });

                expect(lineOf(container)).toBe('Aquarium on · Window closed');
                expect(pictureOf(container) ?? 'Aquarium on').toContain('Aquarium on');
                expect(switchOf(container)?.getAttribute('aria-checked')).toBe('false');

                await server.report('demo.0.lantern', true);
                expect(lineOf(container)).toBe(box === VOLL ? 'Light on · Window closed' : 'Window closed');
                expect(switchOf(container)?.getAttribute('aria-checked')).toBe('true');
            },
        );

        it('counts several, and has no switch where there is none to turn on', async () => {
            const { container } = await mount({
                list: onlyStaying(tank('tank', 'Aquarium'), tank('night', 'Night light')),
                values: { 'demo.0.tank': true, 'demo.0.night': true },
            });

            expect(lineOf(container)).toBe('2 lights on · Window closed');
            expect(switchOf(container)).toBeNull();
        });

        it('is a light like any other while it is off', async () => {
            const { container } = await mount({
                box: TILE,
                list: {
                    ...onlyStaying(tank('tank', 'Aquarium')),
                    devices: [tank('tank', 'Aquarium')],
                },
                values: { 'demo.0.tank': false },
            });
            expect(tileOf(container)).toEqual(['Off', 'Light off']);
        });
    });

    it('is in Einfach its window alone: the light stands at its switch', async () => {
        const { container } = await mount({
            box: EINFACH,
            values: { 'demo.0.lantern': true, 'demo.0.detector': undefined },
        });

        expect(stageOf(container)).toBe('einfach');
        expect([nameOf(container), lineOf(container)]).toEqual(['Galley', '1 not readable · Window closed']);
        expect(switchOf(container)?.getAttribute('aria-checked')).toBe('true');
    });

    it('is that the window is closed when it has said so', async () => {
        const { container } = await mount();

        expect(lineOf(container)).toBe('Window closed');
        expect(chipOf(container)).toBeUndefined();
    });

    it('is the most open one of several windows', async () => {
        const second = { ...DEMO_HOUSE.devices[0], id: 'hatch', name: 'Hatch', oid: 'demo.0.hatch' } as HouseDevice;
        const { container, server } = await mount({
            list: withDevices(second),
            values: { 'demo.0.porthole': 1, 'demo.0.hatch': 2 },
        });
        expect(lineOf(container)).toBe('Window open');

        await server.report('demo.0.hatch', 0);
        expect(lineOf(container)).toBe('Window tilted');

        await server.report('demo.0.porthole', 0);
        expect(lineOf(container)).toBe('Window closed');
    });

    it('is the mean of several temperatures', async () => {
        const { container } = await mount(
            { list: withDevices(sensor('beam', 'library')), values: { 'demo.0.beam': 22 } },
            'library',
        );

        expect(temperatureOf(container)).toBe('21.3°C');
    });

    it('is nothing of what the room has no device for', async () => {
        const { container } = await mount({}, 'porch');

        expect(switchOf(container)).toBeNull();
        expect(temperatureOf(container)).toBeUndefined();
        expect(container.textContent).not.toMatch(/window|light|°/i);
        expect(pictureOf(container)).not.toMatch(/window|light/i);
    });

    it('carries a name of its own where it was given one', async () => {
        const { container } = await mount({ data: { bezeichnung: 'Below deck' } });

        expect(nameOf(container)).toBe('Below deck');
    });

    it.each([
        ['galley', 'kitchen'],
        ['library', 'laundry'],
        ['porch', 'living'],
    ])('shows what is seen behind the window at the place of the room: %s, %s', async (id, interior) => {
        const list: DeviceList = {
            ...DEMO_HOUSE,
            rooms: [
                { id: 'galley', name: 'Galley', places: { house: 'lowerLeft' } },
                { id: 'library', name: 'Library', places: { house: 'garage' } },
                { id: 'porch', name: 'Porch', places: {} },
            ],
        };
        const { container } = await mount({ list }, id);

        expect(interiorOf(container)).toBe(interior);
    });
});

describe('the chosen room', () => {
    it('is found by its id: a new name and another place show by themselves', async () => {
        const { container, server } = await mount();
        await server.store({
            ...DEMO_HOUSE,
            rooms: DEMO_HOUSE.rooms.map(room =>
                room.id === 'galley' ? { ...room, name: 'Caboose', places: { house: 'cellar' } } : room,
            ),
        });

        expect(nameOf(container)).toBe('Caboose');
        expect(interiorOf(container)).toBe('laundry');
        expect(lineOf(container)).toBe('Window closed');
    });

    it.each(SIZES)('is asked for in %s while there is none, with the way to it', async (stage, box) => {
        const { container } = await mount({ box }, '');

        if (stage === 'the tile') {
            expect(tileOf(container)).toEqual(['–', 'No room chosen']);
            await click(container.querySelector('button[aria-haspopup="dialog"]')!);
        }
        expect(document.body.textContent).toContain('No room chosen');
        expect(document.body.textContent).toContain('Choose one under “Room” in the attributes of this widget.');
        expect(switchOf(document.body)).toBeNull();
    });

    it.each(SIZES)('is said to be gone in %s, and what it showed is not left standing', async (_stage, box) => {
        const { container, server } = await mount({ box });
        await server.store({ ...DEMO_HOUSE, rooms: DEMO_HOUSE.rooms.filter(({ id }) => id !== 'galley') });

        expect(container.textContent).toContain('Room no longer there');
        expect(container.textContent).not.toMatch(/closed/i);
        expect(switchOf(container)).toBeNull();
    });

    it.each([
        [null, 'Not set up yet'],
        ['no list', 'Device list not readable'],
    ])('gives way to what keeps the whole house from being shown (%s)', async (list, said) => {
        const { container } = await mount({ list }, '');

        expect(container.textContent).toContain(said);
        expect(container.textContent).not.toContain('No room chosen');
    });
});

describe('what is not certain', () => {
    it.each<[string, HouseScene, string | undefined, string | undefined]>([
        [
            'a window without a value',
            { values: { 'demo.0.porthole': undefined, 'demo.0.lantern': true } },
            'Light on',
            '1 not readable',
        ],
        ['a window whose value nobody knows', { values: { 'demo.0.porthole': 7 } }, undefined, '1 not readable'],
        [
            'a lamp without a value beside an open window',
            { values: { 'demo.0.lantern': undefined, 'demo.0.porthole': 2 } },
            '1 not readable · Window open',
            'Open',
        ],
        [
            'a window that has not answered yet',
            { before: one => one.silence('demo.0.porthole') },
            'Reading the devices …',
            undefined,
        ],
        ['a list of a newer version', { list: { ...DEMO_HOUSE, version: NEWER_VERSION } }, undefined, 'Incomplete'],
        [
            'a list with an entry that is no device',
            { list: { ...DEMO_HOUSE, devices: [...DEMO_HOUSE.devices, { id: 'x' }] } as unknown as DeviceList },
            undefined,
            'Incomplete',
        ],
    ])('is said of %s, and no window is called closed', async (_what, scene, line, chip) => {
        const { container } = await mount(scene);

        expect([lineOf(container), chipOf(container)]).toEqual([line, chip]);
        expect(container.textContent).not.toMatch(/closed/i);
        expect(pictureOf(container)).not.toMatch(/closed/i);
    });

    it('is said in the line where a narrow widget has no chip', async () => {
        const { container } = await mount({
            box: inside(250, 320),
            values: { 'demo.0.porthole': undefined, 'demo.0.lantern': true },
        });

        expect(stageOf(container)).toBe('voll');
        expect([lineOf(container), chipOf(container)]).toEqual(['1 not readable · Light on', undefined]);
        expect(textOf(container, '[data-house-light-label]')).toBeUndefined();
        expect(switchOf(container)?.getAttribute('aria-label')).toBe('Light Galley');
    });

    it('is said of one of two windows too, while the other is closed', async () => {
        const second = { ...DEMO_HOUSE.devices[0], id: 'hatch', name: 'Hatch', oid: 'demo.0.hatch' } as HouseDevice;
        const { container } = await mount({ list: withDevices(second), values: { 'demo.0.hatch': undefined } });

        expect(chipOf(container)).toBe('1 not readable');
        expect(container.textContent).not.toMatch(/closed/i);
    });

    it.each(SIZES)('is everything in %s without a connection', async (stage, box) => {
        const { container, server } = await mount({ box, values: { 'demo.0.reading': 60 } }, 'library');
        await act(async () => server.disconnect());

        expect(container.textContent).toContain('No connection');
        expect(container.textContent).not.toMatch(/closed|light on|20\.5/i);
        if (stage !== 'the tile') {
            expect(switchOf(container)?.getAttribute('aria-disabled')).toBe('true');
        }
    });

    it('is a temperature nobody reads, which is no number', async () => {
        const { container } = await mount({ values: { 'demo.0.sensor': undefined } }, 'library');

        expect(temperatureOf(container)).toBe('–');
        expect(chipOf(container)).toBe('1 not readable');
    });
});

describe('smoke', () => {
    it.each(SIZES)('in the room stands before everything in %s', async (stage, box) => {
        const { container } = await mount({ box, values: { 'demo.0.detector': true, 'demo.0.porthole': 2 } });

        expect(container.querySelector('[role="alert"]')?.textContent).toContain('Galley');
        if (stage === 'the tile') {
            expect(tileOf(container)).toEqual(['Smoke', 'Galley']);
            return;
        }
        expect(container.querySelector('[role="alert"]')?.textContent).toContain('Get out, call 112.');
        if (stage === 'Voll') {
            expect([lineOf(container), chipOf(container)]).toEqual(['Smoke detector alarm', 'Smoke']);
            expect(pictureOf(container)).toContain('Galley: smoke');
        }
    });

    it.each(SIZES)(
        'in another room stands before everything in %s, with the name of that room',
        async (_stage, box) => {
            const { container } = await mount({ box, values: { 'demo.0.detector': true } }, 'library');

            expect(container.querySelector('[role="alert"]')?.textContent).toContain('Galley');
            expect(container.textContent).not.toMatch(/closed/i);
        },
    );

    it.each(SIZES)('is told in %s by a widget without a room too', async (_stage, box) => {
        const { container } = await mount({ box, values: { 'demo.0.detector': true } }, '');

        expect(container.querySelector('[role="alert"]')?.textContent).toContain('Galley');
        expect(container.textContent).not.toContain('No room chosen');
    });

    it('stays when the connection is lost', async () => {
        const { container, server } = await mount({ values: { 'demo.0.detector': true } }, 'library');
        await act(async () => server.disconnect());

        expect(container.querySelector('[role="alert"]')?.textContent).toContain('Galley');
    });

    it.each(SIZES.slice(0, 2))('keeps the light on in %s, but lets it be turned on', async (_stage, box) => {
        const { container, server } = await mount({
            box,
            values: { 'demo.0.detector': true, 'demo.0.lantern': true },
        });
        await click(switchOf(container)!);
        expect(written(server)).toEqual([]);
        expect(switchOf(container)?.getAttribute('aria-disabled')).toBe('true');

        await server.report('demo.0.lantern', false);
        await click(switchOf(container)!);
        expect(written(server)).toEqual([['demo.0.lantern', true]]);
    });
});

describe('the switch', () => {
    const second: HouseDevice = {
        id: 'stove',
        room: 'galley',
        name: 'Stove lamp',
        kind: 'light',
        oid: 'demo.0.stove',
        mapping: { on: ['ON'], off: ['OFF'] },
    };

    it.each(SIZES.slice(0, 2))('in %s turns all lamps of the room on and off, and no other', async (_stage, box) => {
        vi.spyOn(performance, 'now').mockReturnValue(10_000);
        const { container, server } = await mount({
            box,
            list: withDevices(second),
            values: { 'demo.0.stove': 'OFF', 'demo.0.reading': 40 },
        });
        const toggle = switchOf(container)!;
        expect(toggle.getAttribute('aria-label')).toBe('Light Galley');
        expect(toggle.getAttribute('aria-checked')).toBe('false');

        await click(toggle);
        expect(written(server)).toEqual([
            ['demo.0.lantern', true],
            ['demo.0.stove', 'ON'],
        ]);
        expect(switchOf(container)!.getAttribute('aria-checked')).toBe('true');

        vi.spyOn(performance, 'now').mockReturnValue(20_000);
        await click(switchOf(container)!);
        expect(written(server).slice(2)).toEqual([
            ['demo.0.lantern', false],
            ['demo.0.stove', 'OFF'],
        ]);
        expect(switchOf(container)!.getAttribute('aria-checked')).toBe('false');
    });

    it('says so when nobody knows whether the light is on', async () => {
        const { container } = await mount({ values: { 'demo.0.lantern': undefined } });
        const toggle = switchOf(container)!;

        expect(toggle.getAttribute('aria-checked')).toBe('false');
        expect(document.getElementById(toggle.getAttribute('aria-describedby')!)?.textContent).toBe('state unknown');
    });

    it('is locked where the lamp can not be written, and still shows its light', async () => {
        const { container, server } = await mount({
            values: { 'demo.0.lantern': true },
            before: one => one.holdObject('demo.0.lantern', { name: 'Lantern', type: 'boolean', write: false }),
        });
        await click(switchOf(container)!);

        expect(written(server)).toEqual([]);
        expect(switchOf(container)?.getAttribute('aria-disabled')).toBe('true');
        expect(switchOf(container)?.getAttribute('aria-checked')).toBe('true');
    });

    it('names a lamp of the room that does not react, and none of another room', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date', 'performance'] });
        const { container, server } = await mount({ before: one => one.mute('demo.0.lantern') });
        await click(switchOf(container)!);
        for (let second = 0; second < 40; second++) {
            await act(async () => vi.advanceTimersByTimeAsync(1000));
        }

        expect(written(server)).toEqual([['demo.0.lantern', true]]);
        expect(textOf(container, '[data-house-note]')).toBe('No response: Lantern (Galley)');
    });
});

describe('the tile', () => {
    it.each<[string, string, HouseScene['values'], (string | undefined)[]]>([
        ['the temperature and the line', 'library', { 'demo.0.reading': 30 }, ['20.5°', 'Light on · Window closed']],
        ['the window where there is no temperature', 'galley', { 'demo.0.porthole': 1 }, ['Tilted', 'Window tilted']],
        [
            'no number where the temperature is not readable',
            'library',
            { 'demo.0.sensor': 'warm' },
            ['–', '1 not readable · Window closed'],
        ],
    ])('says %s', async (_what, room, values, said) => {
        const { container } = await mount({ box: TILE, values }, room);

        expect(stageOf(container)).toBe('mini');
        expect(tileOf(container)).toEqual(said);
        expect(switchOf(container)).toBeNull();
    });

    it('opens the whole widget, whose switch works there', async () => {
        const now = vi.spyOn(performance, 'now').mockReturnValue(10_000);
        const { container, server } = await mount({ box: TILE });
        await click(container.querySelector('button[aria-haspopup="dialog"]')!);
        const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
        expect(dialog.querySelector('[data-house-window]')).not.toBeNull();

        now.mockReturnValue(20_000);
        await click(switchOf(dialog)!);
        expect(written(server)).toEqual([['demo.0.lantern', true]]);
    });
});
