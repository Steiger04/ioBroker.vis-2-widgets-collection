/**
 * „Haus einrichten“ from the button in the attributes to the stored device list (ADR-0038, ADR-0147): open, change,
 * apply, cancel — over the family's test scene, in the words of the palette's English.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** How often the window's module was loaded, and the data point browser while it is open. */
const { loads, browser } = vi.hoisted(() => ({
    loads: { count: 0, fail: false },
    browser: { onOk: undefined as ((selected: string) => void) | undefined, selected: undefined as string | undefined },
}));
vi.mock('./HouseSetupWindow', importOriginal => {
    loads.count += 1;
    if (loads.fail) {
        throw new Error('chunk not found');
    }
    return importOriginal();
});
vi.mock('@iobroker/gui-components', async importOriginal => ({
    ...(await importOriginal<object>()),
    SelectID: ({ selected, onOk }: { selected: string; onOk: (selected: string) => void }) => {
        Object.assign(browser, { onOk, selected });
        return null;
    },
}));

import {
    DEMO_HOUSE,
    mountHouseField,
    mountHouseWidget,
    settled,
    type HouseServer,
    NEWER_VERSION,
} from '@/testing/houseScene';
import { alerts, button, dialog, open, press, pressable, storedIn, turn, type } from '@/testing/houseSetupScene';
import { speak } from '@/testing/hostLanguage';
import HouseOverviewCollectionWidget from '@/widgets/families/house/HouseOverviewCollectionWidget/HouseOverviewCollectionWidget';
import { HOUSE_STATE_ID, type DeviceList } from '../deviceList';
import { ANSWER_TIMEOUT_MS } from '../houseWatch';
import { houseSetupField } from './houseSetupField';

beforeEach(() => speak('en'));
afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    Object.assign(browser, { onOk: undefined, selected: undefined });
});

/** Picks a data point in the browser the last button opened. */
async function pick(id: string): Promise<void> {
    act(() => browser.onOk?.(id));
    await settled();
}

const monitored = (within: ParentNode): string | undefined =>
    within.querySelector('[data-house-monitored]')?.textContent ?? undefined;
/** A house without a room or a device. */
const BARE: DeviceList = { ...DEMO_HOUSE, rooms: [], devices: [] };

describe('the button in the attributes', () => {
    // First in the file: nothing has loaded the window yet.
    it('loads the window when it is pressed, never with a widget on the canvas', async () => {
        await mountHouseWidget(HouseOverviewCollectionWidget);
        const { container } = await mountHouseField(houseSetupField());
        expect(loads.count).toBe(0);

        loads.fail = true;
        await press('Set up house', container);
        await vi.waitFor(() => expect(container.textContent).toContain('The window could not be loaded'));
        expect(dialog()).toBeNull();

        loads.fail = false;
    });

    it('says how many devices are monitored: those with a data point', async () => {
        const { container, server } = await mountHouseField(houseSetupField(), {
            list: { ...DEMO_HOUSE, devices: DEMO_HOUSE.devices.map((one, n) => (n === 0 ? { ...one, oid: '' } : one)) },
        });

        expect(monitored(container)).toBe('Monitored: 2 lights, 1 window, 1 smoke detector, 1 door, 1 temperature');
        expect(container.textContent).toContain('All house widgets use the same device list.');

        await server.store(BARE);
        expect(monitored(container)).toBe('No device set up yet');
    });
});

describe('the window', () => {
    it('opens on the stored house, unchanged and for all house widgets', async () => {
        await open();

        const window = dialog()!;
        expect(document.getElementById(window.getAttribute('aria-labelledby')!)?.textContent).toBe('Set up house');
        expect(window.textContent).toContain('Applies to all house widgets');
        expect(window.textContent).toContain('applies to every project of this ioBroker. Undo in vis-2 does not');
        expect(window.querySelector('[aria-label="Unsaved changes"]')).toBeNull();
        for (const name of ['Undo', 'Redo', 'Reset', 'Apply']) {
            expect(button(name).disabled).toBe(true);
        }
    });

    it('stores nothing before „Apply“, then the whole list as one value, and every house widget follows', async () => {
        const { server } = await open();
        const bedside = DEMO_HOUSE.devices.find(({ id }) => id === 'lantern')!;

        await press('Building');
        type('Emergency number', '144');
        await turn('Allow unlocking');
        await press('Galley');
        await press('Lantern');
        type('Name of the device', 'Bedside lamp');
        await turn('Stays on');
        expect(server.writes).toEqual([]);

        await press('Apply');

        expect(storedIn(server)).toEqual({
            ...DEMO_HOUSE,
            emergencyNumber: '144',
            unlockAllowed: true,
            devices: DEMO_HOUSE.devices.map(device =>
                device.id === 'lantern' ? { ...bedside, name: 'Bedside lamp', staysOn: true } : device,
            ),
        });
        await vi.waitFor(() => expect(dialog()).toBeNull());
    });

    it('lets every step be undone and redone, typing as one, and goes back to the stored house', async () => {
        await open();
        await press('Building');
        type('Emergency number', '14');
        type('Emergency number', '144');
        await turn('Allow unlocking');
        const number = (): string =>
            dialog()!.querySelector<HTMLInputElement>('input[aria-label="Emergency number"]')!.value;
        expect(dialog()!.querySelector('[aria-label="Unsaved changes"]')).not.toBeNull();
        expect(dialog()!.textContent).toContain('Takes effect in all house widgets as soon as you apply');

        await press('Undo');
        expect(number()).toBe('144');
        await press('Undo');
        expect(number()).toBe('112');
        expect(button('Apply').disabled).toBe(true);
        await press('Redo');
        expect(number()).toBe('144');
        await press('Reset');
        expect(number()).toBe('112');
        expect(button('Reset').disabled).toBe(true);

        // The reset is a step itself.
        await act(async () => {
            window.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true }));
            await Promise.resolve();
        });
        expect(number()).toBe('144');
    });

    it('asks before changes are dropped, and stores none of them', async () => {
        const { server } = await open();
        await press('Building');
        await turn('Allow unlocking');

        for (const way of ['Cancel', 'Close']) {
            await press(way);
            expect(document.body.textContent).toContain('The changes have not been saved yet.');
            await press('Cancel');
            await vi.waitFor(() => expect(document.body.textContent).not.toContain('have not been saved yet'));
            expect(button('Apply').disabled).toBe(false);
        }
        await press('Cancel');
        await press('Discard');

        await vi.waitFor(() => expect(dialog()).toBeNull());
        expect(server.writes).toEqual([]);
    });

    it('stands in the theme of the editor, light or dark', async () => {
        const ground = async (themeType: 'light' | 'dark'): Promise<string> => {
            const { unmount } = await open({ themeType });
            const { backgroundColor } = getComputedStyle(dialog()!);
            unmount();
            return backgroundColor;
        };

        expect(await ground('light')).not.toBe(await ground('dark'));
    });

    it('closes without asking while nothing is changed', async () => {
        await open();

        await press('Cancel');

        await vi.waitFor(() => expect(dialog()).toBeNull());
    });
});

describe('a window that is taken away', () => {
    // vis-2 takes the attributes away on its way to the narrow layout, and the window with them.
    const BACK = 'Your unsaved changes are back';
    const emergency = (): string =>
        dialog()!.querySelector<HTMLInputElement>('input[aria-label="Emergency number"]')!.value;
    const changeAndVanish = async (): Promise<void> => {
        const { server, unmount } = await open();
        await press('Building');
        type('Emergency number', '144');
        await settled();
        unmount();
        expect(server.writes).toEqual([]);
    };

    it('has the changes again when it is opened next, on top of what is stored', async () => {
        await changeAndVanish();
        const { server } = await open();
        expect(alerts().join()).toContain(BACK);
        await press('Building');
        expect(emergency()).toBe('144');

        await press('Undo');
        expect(emergency()).toBe('112');
        expect(alerts().join()).not.toContain(BACK);
        await press('Redo');
        await press('Apply');
        expect(storedIn(server)).toEqual({ ...DEMO_HOUSE, emergencyNumber: '144' });
        await vi.waitFor(() => expect(dialog()).toBeNull());

        await press('Set up house');
        await vi.waitFor(() => expect(dialog()).not.toBeNull());
        expect(alerts().join()).not.toContain(BACK);
        expect(button('Apply').disabled).toBe(true);
    });

    it('lets the user choose where somebody else stored another list meanwhile', async () => {
        await changeAndVanish();
        await open({ list: { ...DEMO_HOUSE, emergencyNumber: '999' } });
        expect(button('Overwrite')).toBeDefined();

        await press('Reload');

        await press('Building');
        expect(emergency()).toBe('999');
    });

    it('has nothing left once the changes were discarded', async () => {
        await changeAndVanish();
        const { unmount } = await open();
        await press('Cancel');
        await press('Discard');
        unmount();

        await open();
        expect(alerts().join()).not.toContain(BACK);
        expect(button('Apply').disabled).toBe(true);
    });
});

describe('rooms and devices', () => {
    it('come from ioBroker: a lamp added by hand takes the room, the data point and its mapping', async () => {
        const { server } = await open({
            list: '',
            before: it => {
                it.holdRooms({ 'enum.rooms.attic': { en: 'Attic', de: 'Dachboden' } });
                it.holdObject('demo.0.spot', { name: 'Spot', role: 'switch.light', type: 'boolean' });
            },
        });
        expect(dialog()!.textContent).toContain('No device set up yet. The search suggests');

        await press('Attic');
        await press('Light');
        // The new device stands open, with the focus on what it lacks.
        expect(document.activeElement?.getAttribute('aria-label')).toBe('Choose data point: Light Attic');
        expect(button('1 without a data point')).toBeDefined();

        await press('Choose data point: Light Attic');
        await pick('demo.0.spot');
        await press('Apply');

        const stored = storedIn(server);
        expect(stored.rooms).toEqual([
            { id: 'enum.rooms.attic', name: 'Attic', source: 'enum.rooms.attic', places: { house: 'attic' } },
        ]);
        expect(stored.devices).toEqual([
            {
                id: expect.any(String) as string,
                room: 'enum.rooms.attic',
                name: 'Light Attic',
                kind: 'light',
                oid: 'demo.0.spot',
                mapping: { on: [true], off: [false] },
            },
        ]);
    });

    it('are counted in one number on the closed card, however many kinds there are', async () => {
        await open();
        const head = [...dialog()!.querySelectorAll<HTMLElement>('.MuiAccordionSummary-root')].find(one =>
            one.textContent?.startsWith('Rooms and devices'),
        )!;
        act(() => head.click());
        await settled();

        expect(head.textContent).toBe('Rooms and devices7 devices');
    });

    it('can be made here where ioBroker has none', async () => {
        const { server } = await open({ list: '' });
        expect(dialog()!.textContent).toContain('ioBroker has no rooms. Add your own here.');

        await press('Add a room');
        type('Name of the room', 'Boathouse');
        await press('Temperature');
        await press('Apply');

        const { rooms, devices } = storedIn(server);
        expect(rooms.map(({ name, source }) => [name, source])).toEqual([['Boathouse', undefined]]);
        expect(devices.map(({ name, room, kind }) => [name, room, kind])).toEqual([
            ['Temperature Boathouse', rooms[0].id, 'temperature'],
        ]);
    });

    it('can still be made when the rooms of ioBroker cannot be read', async () => {
        await open({ list: '', before: it => it.holdRooms('refused') });

        expect(dialog()!.textContent).toContain('The rooms of ioBroker could not be read');
        expect(button('Add a room').disabled).toBe(false);
    });

    it('are removed, one device or a room with all of its own', async () => {
        const { server } = await open();

        await press('Library');
        await press('Remove: Skylight');
        await press('Galley');
        await press('Remove the room and its devices');
        await press('Apply');

        const { rooms, devices } = storedIn(server);
        expect(rooms.map(({ id }) => id)).toEqual(['library', 'porch']);
        expect(devices.map(({ id }) => id)).toEqual(['reading', 'lock', 'sensor']);
    });

    it('without a data point are counted, and the count leads to the first', async () => {
        await open({
            list: {
                ...DEMO_HOUSE,
                devices: DEMO_HOUSE.devices.map(one =>
                    ['lock', 'sensor'].includes(one.id) ? { ...one, oid: '' } : one,
                ),
            },
        });
        await press('Rooms and devices');

        await press('2 without a data point');

        expect(document.activeElement?.getAttribute('aria-label')).toBe('Choose data point: Lock');
        expect(dialog()!.querySelector('[data-house-device="lock"]')?.textContent).toContain('No data point chosen');
    });
});

describe('what the values of a data point mean', () => {
    const bind = async (object: Record<string, unknown>): Promise<HouseServer> => {
        const { server } = await open({ before: it => it.holdObject('demo.0.new', { name: 'New', ...object }) });
        await press('Galley');
        await press('Porthole');
        await press('Choose data point: Porthole');
        expect(browser.selected).toBe('demo.0.porthole');
        await pick('demo.0.new');
        return server;
    };
    const porthole = (): Element => dialog()!.querySelector('[data-house-device="porthole"]')!;
    const rows = (): (string | null)[] =>
        [...porthole().querySelectorAll('[data-neutral-key]')].map(row => row.getAttribute('data-neutral-key'));

    it('is prefilled where the object says it, and can be turned around', async () => {
        const server = await bind({ role: 'sensor.window', type: 'boolean' });
        expect(porthole().textContent).not.toContain('Values not assigned');

        act(() => porthole().querySelector<HTMLInputElement>('[data-invert-value] input')!.click());
        await press('Apply');

        expect(storedIn(server).devices[0]).toMatchObject({
            oid: 'demo.0.new',
            mapping: { closed: [true], open: [false] },
        });
    });

    it('is asked for where the object does not say it, never guessed', async () => {
        const server = await bind({ role: 'state', type: 'boolean' });

        expect(porthole().textContent).toContain('The data point does not say what its values mean.');
        expect(porthole().textContent).toContain('Values not assigned');
        // No „invert“, which would take a meaning for granted: each state is chosen.
        expect(porthole().querySelector('[data-invert-value]')).toBeNull();
        expect(rows()).toEqual(['closed', 'open']);
        await press('Apply');
        expect(storedIn(server).devices[0]).not.toHaveProperty('mapping');
    });

    it('of a lamp with a number can be „above 0 is on“', async () => {
        const { server } = await open({
            before: it => it.holdObject('demo.0.lantern', { name: 'Lantern', role: 'value', type: 'number' }),
        });
        await press('Galley');
        await press('Lantern');

        await turn('Dimmer: above 0 is on');
        await press('Apply');

        expect(storedIn(server).devices.find(({ id }) => id === 'lantern')).toMatchObject({
            mapping: { dimmer: true },
        });
    });
});

describe('what a device reports right now', () => {
    const CHECKED = 'Checked at the door: what it reports is right';
    const COMMAND_CHECKED = 'Checked at the door: the commands are right';
    /** What a state of a mapping can be given besides what it has. */
    const choicesOf = (mapping: string, state: string): string[] => {
        const input = dialog()!.querySelector<HTMLInputElement>(
            `[data-value-mapping="${mapping}"] [data-neutral-key="${state}"] input`,
        )!;
        act(() => {
            input.focus();
            input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        });
        const offered = [...document.querySelectorAll('[role="option"]')].map(one => one.textContent ?? '');
        act(() => input.blur());
        return offered;
    };
    const row = (id: string): Element => dialog()!.querySelector(`[data-house-device="${id}"]`)!;
    const reports = (id: string): string | null | undefined =>
        row(id).querySelector('[data-house-reports]')?.textContent;

    it('stands with its mapping, for every Geräteart, and follows both', async () => {
        const { server } = await open({ values: { 'demo.0.porthole': 1 } });
        await press('Galley');
        await press('Porthole');
        expect(reports('porthole')).toBe('Reports right now: Tilted');
        await server.report('demo.0.porthole', 7);
        expect(reports('porthole')).toBe('Reports right now: 7. This value is not assigned.');
        await press('Detector');
        expect(reports('detector')).toBe('Reports right now: No smoke');

        await press('Library');
        await press('Sensor');
        expect(reports('sensor')).toBe('Reports right now: 20.5 °C');
        await server.report('demo.0.sensor', undefined);
        expect(reports('sensor')).toBe('Reports nothing readable right now');
    });

    it('is to be checked at the door for a lock, and swapped values are warned of', async () => {
        const { server } = await open({
            before: it => it.holdObject('demo.0.bolt', { name: 'Bolt', role: 'switch.lock', type: 'boolean' }),
            values: { 'demo.0.bolt': false },
        });
        await press('Porch');
        await press('Lock', row('lock'));
        await press('Choose data point: Lock');
        await pick('demo.0.bolt');
        expect(reports('lock')).toBe('Reports right now: Locked');
        expect(row('lock').textContent).toContain('Check at the door whether this is right.');
        expect(row('lock').textContent).not.toContain('is not the one the data point names');

        act(() => row('lock').querySelector<HTMLInputElement>('[data-invert-value] input')!.click());
        await settled();

        expect(reports('lock')).toBe('Reports right now: Unlocked');
        expect(row('lock').textContent).toContain('The assignment is not the one the data point names.');
        expect(server.writes).toEqual([]);
    });

    it('is confirmed for a lock whose data point does not name the assignment: only then it is operated', async () => {
        const { server } = await open({
            before: it => it.holdObject('demo.0.bolt', { name: 'Bolt', role: 'switch.lock', type: 'boolean' }),
            values: { 'demo.0.bolt': false },
        });
        const invert = async (): Promise<void> => {
            act(() => row('lock').querySelector<HTMLInputElement>('[data-invert-value] input')!.click());
            await settled();
        };
        const asks = (): boolean => !!row('lock').textContent?.includes(CHECKED);
        await press('Porch');
        await press('Lock', row('lock'));
        await press('Choose data point: Lock');
        await pick('demo.0.bolt');
        // What the role says needs nobody's word.
        expect(asks()).toBe(false);

        await invert();
        expect(asks()).toBe(true);
        expect(row('lock').textContent).toContain('the house widgets do not operate the lock');
        await turn(CHECKED);
        expect(row('lock').textContent).not.toContain('the house widgets do not operate the lock');

        // Another assignment is another question.
        await invert();
        await invert();
        expect(row('lock').textContent).toContain('the house widgets do not operate the lock');
        await turn(CHECKED);
        await press('Apply');

        expect(storedIn(server).devices.find(({ id }) => id === 'lock')).toMatchObject({
            oid: 'demo.0.bolt',
            mapping: { locked: [true], unlocked: [false] },
            checked: true,
        });
    });

    it('is told at a data point of its own where the lock has one, which never opens the latch', async () => {
        const COMMANDS = 'Data point for commands';
        const { server } = await open({
            before: it => {
                it.holdObject('demo.0.target', {
                    name: 'Target',
                    role: 'state',
                    type: 'number',
                    states: { 0: 'LOCKED', 1: 'UNLOCKED', 2: 'OPEN' },
                });
                it.holdObject('demo.0.lever', { name: 'Lever', role: 'state', type: 'number' });
            },
        });
        await press('Porch');
        await press('Lock', row('lock'));
        expect(row('lock').textContent).toContain('Without it commands go to the data point that reports the lock.');

        await press(`Choose data point: ${COMMANDS}`);
        await pick('demo.0.target');
        expect(row('lock').textContent).toContain('A value that opens the latch is not offered');
        expect(choicesOf('lock-command', 'unlocked')).toEqual(['Not available', 'LOCKED']);
        expect(row('lock').textContent).not.toContain(CHECKED);
        expect(row('lock').textContent).not.toContain(COMMAND_CHECKED);
        await press('Apply');

        expect(storedIn(server).devices.find(({ id }) => id === 'lock')).toMatchObject({
            oid: 'demo.0.lock',
            command: { oid: 'demo.0.target', mapping: { locked: [0], unlocked: [1] } },
        });
    });

    it('is confirmed for its commands too, where their data point does not name them', async () => {
        const list = {
            ...DEMO_HOUSE,
            devices: DEMO_HOUSE.devices.map(one =>
                one.id === 'lock'
                    ? { ...one, command: { oid: 'demo.0.lever', mapping: { locked: [7], unlocked: [8] } } }
                    : one,
            ),
        };
        const { server } = await open({
            list,
            before: it => it.holdObject('demo.0.lever', { name: 'Lever', role: 'state', type: 'number' }),
        });
        await press('Porch');
        await press('Lock', row('lock'));
        expect(row('lock').textContent).toContain('check at the door what they do');

        await turn(COMMAND_CHECKED);
        expect(row('lock').textContent).not.toContain('check at the door what they do');
        await press('Apply');

        expect(storedIn(server).devices.find(({ id }) => id === 'lock')).toMatchObject({
            command: { oid: 'demo.0.lever', mapping: { locked: [7], unlocked: [8] }, checked: true },
        });
    });

    it('is not asked to be checked for a lock without a mapping: it can not be operated', async () => {
        await open({
            list: {
                ...DEMO_HOUSE,
                devices: [{ id: 'lock', room: 'porch', name: 'Bolt', kind: 'lock', oid: 'demo.0.lock' }],
            },
        });
        await press('Porch');
        await press('Bolt');

        expect(reports('lock')).toBe('Reports right now: LOCKED. This value is not assigned.');
        expect(row('lock').textContent).not.toContain('at the door');
    });
});

describe('the preview', () => {
    const preview = (): HTMLElement => dialog()!.querySelector('[data-house-preview]')!;

    it('shows the working copy with what the devices really report, and follows both', async () => {
        const { server } = await open({ values: { 'demo.0.lantern': true } });
        expect(monitored(preview())).toBe('Monitored: 2 lights, 2 windows, 1 smoke detector, 1 door, 1 temperature');
        expect(preview().textContent).toContain('1 on');

        await server.report('demo.0.reading', 40);
        expect(preview().textContent).toContain('2 on');

        await press('Galley');
        await press('Remove: Lantern');
        expect(preview().textContent).toContain('1 on');
        expect(monitored(preview())).toContain('1 light,');
        expect(server.writes).toEqual([]);
    });

    it('leads to the room that is tapped: it opens and comes into view, also a second time', async () => {
        const places: Record<string, string> = { galley: 'lowerLeft', porch: 'besideDoor' };
        await open({
            list: {
                ...DEMO_HOUSE,
                rooms: DEMO_HOUSE.rooms.map(room =>
                    places[room.id] ? { ...room, places: { house: places[room.id] } } : room,
                ),
            },
        });
        await press('Rooms and devices');
        const shown: (string | null | undefined)[] = [];
        vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
            shown.push(this.closest('[data-house-room]')?.getAttribute('data-house-room'));
        });
        const tap = async (place: string): Promise<void> => {
            const at = preview().querySelector(`[data-house-place="${place}"]`)!;
            act(() => void at.dispatchEvent(new MouseEvent('click', { bubbles: true })));
            await act(async () => void (await new Promise(requestAnimationFrame)));
        };

        await tap('besideDoor');
        expect(button('Porch', dialog()!).getAttribute('aria-expanded')).toBe('true');
        await tap('lowerLeft');
        await tap('lowerLeft');

        expect(shown).toEqual(['porch', 'galley', 'galley']);
        expect(button('Galley', dialog()!).getAttribute('aria-expanded')).toBe('true');
    });

    it('leads to a new room, with its name ready to be typed over', async () => {
        await open();
        await press('Rooms and devices');
        const shown: (string | null | undefined)[] = [];
        vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
            shown.push(this.closest('[data-house-room]')?.querySelector('input')?.value);
        });

        await press('Add a room');
        await act(async () => void (await new Promise(requestAnimationFrame)));

        const name = document.activeElement as HTMLInputElement;
        expect(name.getAttribute('aria-label')).toBe('Name of the room');
        expect(name.value).toBe('New room');
        expect([name.selectionStart, name.selectionEnd]).toEqual([0, 'New room'.length]);
        expect(shown).toEqual(['New room']);
    });

    it('is named as a choice of widgets', async () => {
        await open();

        const group = preview().querySelector('[role="group"]')!;
        expect(group.getAttribute('aria-label')).toBe('Preview');
        expect(
            [...group.querySelectorAll('button')].map(one => [one.textContent, one.getAttribute('aria-pressed')]),
        ).toEqual([
            ['House', 'true'],
            ['Room', 'false'],
            ['Still open', 'false'],
            ['Good night', 'false'],
            ['Front door', 'false'],
            ['Garden', 'false'],
        ]);
    });

    it('says that a widget shows nothing while there is no device', async () => {
        await open({ list: BARE });

        expect(preview().textContent).toContain('This widget only shows something after that.');
    });

    it('lets go of its devices with the window', async () => {
        const { server } = await mountHouseField(houseSetupField());
        const before = server.open;
        await press('Set up house');
        await vi.waitFor(() => expect(dialog()).not.toBeNull());
        await settled();
        expect(server.open).toBeGreaterThan(before);

        await press('Cancel');

        await vi.waitFor(() => expect(dialog()).toBeNull());
        expect(server.open).toBe(before);
    });

    it('opens the room that is tapped in the picture, and operates nothing', async () => {
        const list: DeviceList = {
            ...DEMO_HOUSE,
            unlockAllowed: true,
            rooms: DEMO_HOUSE.rooms.map(room =>
                room.id === 'library' ? { ...room, places: { house: 'attic' } } : room,
            ),
        };
        const { server } = await open({ list, values: { 'demo.0.reading': 35, 'demo.0.lock': 'UNLOCKED' } });
        const room = (): HTMLElement => dialog()!.querySelector('[data-house-room="library"] button')!;
        const place = preview().querySelector('[data-house-place="attic"]')!;
        expect(place.getAttribute('aria-label')).toBe('Library: light on, window closed. Edit the room');
        expect(room().getAttribute('aria-expanded')).toBe('false');
        // It is folded, so the tap has to open it too.
        await press('Rooms and devices');

        act(() => void place.dispatchEvent(new MouseEvent('click', { bubbles: true })));
        await settled();
        expect(room().getAttribute('aria-expanded')).toBe('true');

        // Whatever can be tapped there: the front door, the counters, „All off“.
        const all = preview().querySelectorAll('[data-house-door], [data-house-label], [data-house-action], li button');
        expect(all.length).toBeGreaterThan(4);
        all.forEach(one => act(() => void one.dispatchEvent(new MouseEvent('click', { bubbles: true }))));
        await settled();
        expect(preview().querySelector('[data-house-door]')?.getAttribute('role')).toBe('img');
        expect(preview().querySelector('[data-house-action]')?.getAttribute('aria-disabled')).toBe('true');
        expect(document.querySelector('[data-house-question]')).toBeNull();
        expect(server.writes).toEqual([]);
    });
});

describe('a list stored elsewhere while the window is open', () => {
    const other: DeviceList = { ...DEMO_HOUSE, emergencyNumber: '999' };
    const CHANGED = 'The device list was changed elsewhere in the meantime.';
    const changedHere = async (): Promise<HouseServer> => {
        const { server } = await open();
        await press('Building');
        await turn('Allow unlocking');
        await server.store(other);
        expect(alerts().join()).toContain(CHANGED);
        expect(button('Apply').disabled).toBe(true);
        return server;
    };

    it('is taken over while nothing is changed here', async () => {
        const { server } = await open();
        await press('Building');

        await server.store(other);

        expect(dialog()!.querySelector<HTMLInputElement>('input[aria-label="Emergency number"]')!.value).toBe('999');
        expect(alerts()).toEqual([]);
    });

    it('is reloaded on request', async () => {
        const server = await changedHere();

        await press('Reload');
        expect(alerts()).toEqual([]);
        await turn('Allow unlocking');
        await press('Apply');

        expect(storedIn(server)).toEqual({ ...other, unlockAllowed: true });
    });

    it('is written over on request', async () => {
        const server = await changedHere();

        await press('Overwrite');

        expect(storedIn(server)).toEqual({ ...DEMO_HOUSE, unlockAllowed: true });
        await vi.waitFor(() => expect(dialog()).toBeNull());
    });

    it('is no matter when it is the very one of the window', async () => {
        const { server } = await open();
        await press('Building');
        await turn('Allow unlocking');

        await server.store({ ...DEMO_HOUSE, unlockAllowed: true });

        expect(alerts()).toEqual([]);
        expect(button('Apply').disabled).toBe(true);
    });

    it('by a newer version is never written over', async () => {
        const { server } = await open();
        await press('Building');
        await turn('Allow unlocking');

        await server.store({ ...DEMO_HOUSE, version: NEWER_VERSION });

        expect(alerts().join()).toContain('comes from a newer version of the adapter');
        expect(pressable('Overwrite')).toBeUndefined();
        expect(button('Apply').disabled).toBe(true);
        expect(server.writes).toEqual([]);
    });
});

describe('a list that cannot be stored or read', () => {
    const changeAndApply = async (): Promise<void> => {
        await press('Building');
        await turn('Allow unlocking');
        await press('Apply');
    };

    it('keeps the working copy when the user may not write, and can be tried again', async () => {
        const { server } = await open({ before: it => it.refuseWrites('permissionError') });

        await changeAndApply();

        expect(alerts().join()).toContain(`this user may not write the data point ${HOUSE_STATE_ID}`);
        expect(button('Apply').disabled).toBe(false);

        server.takeWrites();
        server.writes.splice(0);
        await press('Apply');
        expect(storedIn(server).unlockAllowed).toBe(true);
    });

    it('says that there is no connection', async () => {
        const { server } = await open();
        await server.disconnect();

        await changeAndApply();

        expect(alerts().join()).toContain('Not saved: no connection to ioBroker.');
        expect(button('Apply').disabled).toBe(false);
    });

    it('says when ioBroker does not answer, and does not close meanwhile', async () => {
        await open({ before: it => it.silenceWrites() });
        vi.useFakeTimers();
        await press('Building');
        await turn('Allow unlocking');
        act(() => button('Apply').click());

        await act(async () => void (await vi.advanceTimersByTimeAsync(ANSWER_TIMEOUT_MS - 1)));
        expect(button('Cancel').disabled).toBe(true);
        await act(async () => void (await vi.advanceTimersByTimeAsync(1)));

        expect(alerts().join()).toContain('Whether the list was saved is open');
        expect(button('Apply').disabled).toBe(false);
    });

    it('of a newer version is shown, not changed', async () => {
        await open({ list: { ...DEMO_HOUSE, version: NEWER_VERSION } });

        expect(alerts().join()).toContain('comes from a newer version of the adapter');
        expect(pressable('Rooms and devices')).toBeUndefined();
        expect(dialog()!.querySelector('[data-house-preview]')).not.toBeNull();
        expect(button('Apply').disabled).toBe(true);
    });

    it('is named when the data point holds something else, or entries that are unusable', async () => {
        const { unmount } = await open({ list: 'no list' });
        expect(dialog()!.textContent).toContain(
            `The data point ${HOUSE_STATE_ID} holds no device list. Applying replaces what it holds.`,
        );
        unmount();

        await open({ list: JSON.stringify({ ...DEMO_HOUSE, devices: [...DEMO_HOUSE.devices, { name: 'Broken' }] }) });
        expect(dialog()!.textContent).toContain('1 entry of the device list is unusable. Applying removes it.');
    });

    it('stays with its changes when it cannot be read again after a lost connection', async () => {
        const { server } = await open();
        await press('Building');
        await turn('Allow unlocking');
        await server.disconnect();
        server.refuse(HOUSE_STATE_ID);
        await server.reconnect();

        expect(alerts()).toEqual([]);
        expect(pressable('Rooms and devices')).toBeDefined();
        expect(button('Apply').disabled).toBe(false);
    });

    it('is not set up anew when it could not be read', async () => {
        await open({ before: it => it.refuse(HOUSE_STATE_ID) });

        expect(alerts().join()).toContain('Device list not readable');
        expect(pressable('Rooms and devices')).toBeUndefined();
        expect(button('Apply').disabled).toBe(true);
    });
});
