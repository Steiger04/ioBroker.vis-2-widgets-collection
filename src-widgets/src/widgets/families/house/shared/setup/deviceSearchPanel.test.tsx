/**
 * The Gerätesuche in „Haus einrichten“, from its button to the stored device list: over the family's test scene,
 * invented objects and the real Type-Detector, in the words of the palette's English.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** How often the search with the Type-Detector was loaded. */
const { loads } = vi.hoisted(() => ({ loads: { count: 0 } }));
vi.mock('./deviceSearch', importOriginal => {
    loads.count += 1;
    return importOriginal();
});

import { speak } from '@/testing/hostLanguage';
import { holder, inFunction, room, type Objects } from '@/testing/houseObjects';
import { DEMO_HOUSE, mountHouseWidget, settled, type HouseServer, type MountedHouseWidget } from '@/testing/houseScene';
import { button, choose, dialog, open, press, pressable, storedIn, turn } from '@/testing/houseSetupScene';
import HouseOverviewCollectionWidget from '@/widgets/families/house/HouseOverviewCollectionWidget/HouseOverviewCollectionWidget';
import { pointsOf, type DeviceList } from '../deviceList';
import { SEARCH_TIMEOUT_MS } from './searchObjects';

beforeEach(() => speak('en'));
afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

const lampAt = (id: string, name: string): Objects =>
    holder(id, 'channel', name, { on: ['switch.light', 'boolean', { write: true }] });
/** Two rooms with two lamps and a hatch, and a lamp that is in a function alone. */
const DEVICES: Objects = {
    ...lampAt('glow.0.beam', 'Beam'),
    ...lampAt('glow.0.globe', 'Globe'),
    ...lampAt('glow.0.stray', 'Stray'),
    ...holder('knob.1.hatch', 'channel', 'Hatch', { contact: ['sensor.window', 'boolean'] }),
};
const HOME: Objects = {
    ...DEVICES,
    ...room('attic', 'Attic', 'glow.0.beam', 'glow.0.globe'),
    ...room('cellar', 'Cellar', 'knob.1.hatch'),
    ...inFunction('light', 'Light', 'glow.0.stray'),
};

const rail = (): HTMLElement => dialog()!.querySelector('[data-house-rail]')!;
const status = (): string | null | undefined => rail().querySelector('[role="status"]')?.textContent;

/** Opens the window over these objects and searches. */
async function search(
    objects: Objects,
    list: DeviceList | string = '',
    before?: (server: HouseServer) => void,
): Promise<MountedHouseWidget> {
    const mounted = await open({
        list,
        before: server => {
            server.holdObjects(objects);
            before?.(server);
        },
    });
    await press('Search for devices');
    await vi.waitFor(() => expect(status()).not.toContain('Searching'));
    await settled();
    return mounted;
}

const preview = (): HTMLElement => dialog()!.querySelector('[data-house-preview]')!;
const group = (name: string): HTMLElement => rail().querySelector(`[role="group"][aria-label="${name}"]`)!;
const row = (oid: string): HTMLElement => rail().querySelector(`[data-house-find="${oid}"]`)!;
const box = (within: ParentNode): HTMLInputElement => within.querySelector('input[type="checkbox"]')!;
async function tick(within: ParentNode): Promise<void> {
    act(() => box(within).click());
    await settled();
}
/** Chooses a room for a find that has none. */
const house = (find: string, name: string): Promise<void> => choose(`Room for ${find}`, name);

describe('the search', () => {
    // First in the file: nothing has loaded it yet.
    it('is loaded when it is started, not with a widget nor with the window', async () => {
        await mountHouseWidget(HouseOverviewCollectionWidget);
        await open({ list: '', before: server => server.holdObjects(HOME) });
        expect(loads.count).toBe(0);

        await press('Search for devices');

        await vi.waitFor(() => expect(loads.count).toBe(1));
        await vi.waitFor(() => expect(status()).not.toContain('Searching'));
    });

    it('shows its finds by room and ticked, those without a room first, and all of it in the preview', async () => {
        const { server } = await search(HOME);

        expect(status()).toBe('4 devices, 1 of them without a room');
        expect([...rail().querySelectorAll('[role="group"]')].map(one => one.getAttribute('aria-label'))).toEqual([
            'Without a room',
            'Attic',
            'Cellar',
        ]);
        expect(group('Attic').textContent).toContain('2 of 2');
        expect(row('glow.0.beam.on').textContent).toContain('Beam');
        expect(row('glow.0.beam.on').textContent).toContain('glow');
        expect(box(row('glow.0.beam.on')).checked).toBe(true);
        expect(button('Take over 3 devices').disabled).toBe(false);
        expect(preview().textContent).toContain('What you select shows in the preview at once.');
        expect(preview().textContent).toContain('Monitored: 2 lights, 1 window');
        expect(preview().querySelector('[data-house-place="cellar"]')?.getAttribute('aria-label')).toMatch(/^Cellar:/);

        await tick(row('glow.0.beam.on'));
        expect(group('Attic').textContent).toContain('1 of 2');
        expect(box(group('Attic')).dataset.indeterminate).toBe('true');
        expect(preview().textContent).toContain('Monitored: 1 light, 1 window');

        await tick(group('Attic'));
        expect(group('Attic').textContent).toContain('2 of 2');
        await tick(group('Attic'));
        expect(group('Attic').textContent).toContain('0 of 2');
        expect(server.writes).toEqual([]);
    });

    it('finds the lamps of an adapter none of whose devices has a room or a function', async () => {
        await search({
            ...HOME,
            ...holder('star.0.lamp', 'channel', 'Star', { on: ['switch.light', 'boolean'] }, {}, { role: 'light' }),
            ...holder('moon.0.lamp', 'channel', 'Moon', {
                on: ['switch.light', 'boolean', { smartName: { en: 'Moon' } }],
            }),
        });

        expect(status()).toBe('6 devices, 3 of them without a room');
        expect(group('Without a room').textContent).toMatch(/Moon.*Star/);
        // Nothing is taken over before it has a room.
        expect(button('Take over 3 devices').disabled).toBe(false);
        await house('Star', 'Attic');
        expect(button('Take over 4 devices').disabled).toBe(false);
    });

    it('takes over what is ticked in one step, with data point and mapping', async () => {
        const { server } = await search(HOME);
        await tick(row('glow.0.globe.on'));
        await house('Stray', 'Cellar');
        // What is seen in the preview is not left behind.
        expect(button('Apply').disabled).toBe(true);
        expect(dialog()!.textContent).toContain('Take over what is selected before you apply');

        await press('Take over 3 devices');

        expect(document.activeElement).toBe(button('Search for devices'));
        await press('Undo');
        expect(button('Apply').disabled).toBe(true);
        await press('Redo');
        await press('Apply');
        const { rooms, devices } = storedIn(server);
        expect(rooms.map(({ name, source }) => [name, source])).toEqual([
            ['Attic', 'enum.rooms.attic'],
            ['Cellar', 'enum.rooms.cellar'],
        ]);
        // Both were seen at their Platz already.
        expect(rooms.map(({ places }) => places)).toEqual([{ house: 'attic' }, { house: 'cellar' }]);
        expect(devices.map(one => [one.name, one.room, ...pointsOf(one)])).toEqual([
            ['Beam', 'enum.rooms.attic', 'glow.0.beam.on'],
            ['Stray', 'enum.rooms.cellar', 'glow.0.stray.on'],
            ['Hatch', 'enum.rooms.cellar', 'knob.1.hatch.contact'],
        ]);
        expect(devices.map(device => 'mapping' in device && device.mapping)).toEqual([
            { on: [true], off: [false] },
            { on: [true], off: [false] },
            { closed: [false], open: [true] },
        ]);
    });

    it('selects none and all of those with a room', async () => {
        await search(HOME);

        await press('Select none');
        expect(button('Take over 0 devices').disabled).toBe(true);
        await press('Select all');
        expect(button('Take over 3 devices').disabled).toBe(false);
    });

    it('waits with storing what else was changed until the finds are taken over or left', async () => {
        await search(HOME);
        await press('Back to the rooms');
        await press('Building');
        await turn('Allow unlocking');
        expect(button('Apply').disabled).toBe(false);

        await press('Search for devices');
        await vi.waitFor(() => expect(pressable('Take over 3 devices')).toBeDefined());
        expect(button('Apply').disabled).toBe(true);

        await press('Select none');
        expect(button('Apply').disabled).toBe(false);
    });

    it('waits with writing over the list of someone else as well: no choice is lost by it', async () => {
        const { server } = await search(HOME);
        await press('Back to the rooms');
        await press('Building');
        await turn('Allow unlocking');
        await press('Search for devices');
        await vi.waitFor(() => expect(pressable('Take over 3 devices')).toBeDefined());

        await server.store({ ...DEMO_HOUSE, emergencyNumber: '999' });
        expect(button('Overwrite').disabled).toBe(true);

        await press('Take over 3 devices');
        expect(button('Overwrite').disabled).toBe(false);
        await press('Overwrite');
        expect(storedIn(server).devices).toHaveLength(3);
    });

    it('goes by the rooms as they are now, not as they were when the window was opened', async () => {
        const { server } = await open({ list: '', before: it => it.holdObjects(DEVICES) });
        server.holdObjects(HOME);

        await press('Search for devices');

        await vi.waitFor(() => expect(status()).toBe('4 devices, 1 of them without a room'));
    });

    it('leaves everything as it was when it is left, and asks before choices are lost with the window', async () => {
        const { server } = await search(HOME, DEMO_HOUSE);

        await press('Back to the rooms');
        expect(preview().textContent).toContain('Monitored: 2 lights, 2 windows');
        expect(button('Apply').disabled).toBe(true);

        await press('Search for devices');
        await vi.waitFor(() => expect(status()).not.toContain('Searching'));
        await tick(row('glow.0.beam.on'));
        await press('Cancel');
        expect(document.body.textContent).toContain('The changes have not been saved yet.');
        await press('Discard');
        await vi.waitFor(() => expect(dialog()).toBeNull());
        expect(server.writes).toEqual([]);
    });

    it('marks what is set up already and changes nothing of it', async () => {
        const own = {
            id: 'own',
            room: 'den',
            name: 'Reading light',
            kind: 'light',
            oid: 'glow.0.beam.on',
            mapping: { on: [false], off: [true] },
            staysOn: true,
        } as const;
        const list: DeviceList = {
            ...DEMO_HOUSE,
            rooms: [{ id: 'den', name: 'Den', places: {} }],
            devices: [own],
        };
        const { server } = await search(HOME, list);

        expect(status()).toBe('4 devices, 1 of them without a room, 1 already set up');
        expect(row(own.oid).textContent).toContain('Reading light');
        expect(row(own.oid).textContent).toContain('already set up');
        expect(box(row(own.oid)).disabled).toBe(true);
        expect(group('Den').contains(row(own.oid))).toBe(true);

        await press('Select all');
        await press('Take over 2 devices');
        await press('Apply');

        const stored = storedIn(server);
        expect(stored.devices).toHaveLength(3);
        expect(stored.devices[0]).toEqual(own);
    });

    it('says of a find whose values the object does not explain that they are not assigned', async () => {
        await search({
            ...holder('knob.1.vent', 'channel', 'Vent', { position: ['value.window', 'number'] }),
            ...room('attic', 'Attic', 'knob.1.vent'),
        });

        expect(row('knob.1.vent.position').textContent).toContain('Values not assigned');
    });
});

describe('a search that finds nothing', () => {
    const NOTHING = 'Nothing found: the search knows no lamp, window';
    const NO_ROOMS = 'ioBroker has no rooms, and nothing was found without one either.';
    const FAILED = 'The search failed: ioBroker did not give its rooms and objects.';
    const said = (): string[] => [NOTHING, NO_ROOMS, FAILED].filter(text => rail().textContent?.includes(text));

    it('says so, and names the way by hand', async () => {
        await search(room('attic', 'Attic'));

        expect(said()).toEqual([NOTHING]);
        expect(rail().textContent).toContain(
            'by the function “Windows”. You can always add devices to a room by hand.',
        );
        expect(pressable('Take over')).toBeUndefined();
    });

    it('says when ioBroker has no rooms', async () => {
        await search(DEVICES);

        expect(said()).toEqual([NO_ROOMS]);
    });

    it('says when finds without a room have none to go to', async () => {
        await search({ ...DEVICES, ...inFunction('light', 'Light', 'glow.0.stray') });

        expect(said()).toEqual([]);
        expect(group('Without a room').textContent).toContain('there is none to choose. Go back, add a room');
    });

    it('says when the rooms could not be read, and can be started again', async () => {
        const { server } = await search(HOME, '', it => it.holdRooms('refused'));
        expect(said()).toEqual([FAILED]);

        server.holdRooms({});
        await press('Search again');

        await vi.waitFor(() => expect(status()).toBe('4 devices, 1 of them without a room'));
        expect(said()).toEqual([]);
    });

    it('says when the objects could not be read', async () => {
        await search(HOME, '', server => server.refuse('view:state'));

        expect(said()).toEqual([FAILED]);
    });

    it('does not wait for ever', async () => {
        await open({
            list: '',
            before: server => {
                server.holdObjects(HOME);
                server.silence('view:state');
            },
        });
        vi.useFakeTimers();
        await press('Search for devices');
        await act(async () => void (await vi.advanceTimersByTimeAsync(SEARCH_TIMEOUT_MS - 1)));
        expect(status()).toContain('Searching');

        await act(async () => void (await vi.advanceTimersByTimeAsync(1)));
        await settled();

        expect(said()).toEqual([FAILED]);
    });

    it('that was left does not come back', async () => {
        await open({
            list: '',
            before: server => {
                server.holdObjects(HOME);
                server.silence('view:state');
            },
        });
        vi.useFakeTimers();
        await press('Search for devices');
        await press('Back to the rooms');
        await act(async () => void (await vi.advanceTimersByTimeAsync(SEARCH_TIMEOUT_MS)));
        await settled();

        expect(status()).toBeUndefined();
        expect(button('Search for devices')).toBeDefined();
    });
});
