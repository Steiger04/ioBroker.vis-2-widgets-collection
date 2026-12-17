/**
 * „Platz im Haus“ in „Haus einrichten“ (ADR-0147): the field of a room, the free places of the preview, and what is
 * stored of both — over the family's test scene, in the words of the palette's English.
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { speak } from '@/testing/hostLanguage';
import { DEMO_HOUSE, mountHouseWidget, settled, NEWER_VERSION } from '@/testing/houseScene';
import { button, choices, choose, dialog, open, press, pressable, storedIn, type } from '@/testing/houseSetupScene';
import HouseOverviewCollectionWidget from '@/widgets/families/house/HouseOverviewCollectionWidget/HouseOverviewCollectionWidget';
import type { Building, DeviceList } from '../deviceList';

beforeEach(() => speak('en'));

type Places = Readonly<Partial<Record<Building, string>>>;
/** The demo house with its rooms at places. */
const placed = (places: Readonly<Record<string, Places>>): DeviceList => ({
    ...DEMO_HOUSE,
    rooms: DEMO_HOUSE.rooms.map(room => ({ ...room, places: places[room.id] ?? {} })),
});
const PLACED = placed({ galley: { house: 'lowerLeft' }, library: { house: 'attic' } });

const FIELD = 'Place in the house';
const preview = (): HTMLElement => dialog()!.querySelector('[data-house-preview]')!;
const at = (place: string): Element => preview().querySelector(`[data-house-place="${place}"]`)!;
const says = (place: string): string | null => at(place).getAttribute('aria-label');
const field = (): string | null | undefined =>
    dialog()!.querySelector(`[role="combobox"][aria-label="${FIELD}"]`)?.textContent;
/** Opens a room with a press; the one open before is gone with its field once it is folded. */
async function openRoom(name: string): Promise<void> {
    await press(name);
    await vi.waitFor(() =>
        expect(dialog()!.querySelectorAll(`[role="combobox"][aria-label="${FIELD}"]`)).toHaveLength(1),
    );
}
const head = (room: string): string | null | undefined =>
    dialog()!.querySelector(`[data-house-room="${room}"]`)?.textContent;
const isFree = ({ textContent }: Element): boolean => textContent === 'Free';
const free = (): number => [...preview().querySelectorAll('[data-house-label]')].filter(isFree).length;
async function tap(target: Element): Promise<void> {
    act(() => void target.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    await settled();
}

describe('the field of a room', () => {
    it('offers the places of the Bauform, each free or with the room that is there', async () => {
        await open({ list: PLACED });
        await openRoom('Galley');

        expect(field()).toBe('Lower left');
        expect(choices(FIELD).map(({ textContent }) => textContent)).toEqual([
            'Not in the picture',
            'Top floor (now Library)',
            'Upper left (free)',
            'Upper middle (free)',
            'Upper right (free)',
            'Lower left',
            'Beside the front door (free)',
            'Lower right (free)',
            'Cellar (free)',
            'Garage (free)',
            'Terrace beside the house (free)',
            'Garden beside the house (free)',
        ]);
    });

    it('lets two rooms change places, as one step', async () => {
        const { server } = await open({ list: PLACED });
        await openRoom('Galley');

        await choose(FIELD, 'Top floor (now Library)');
        expect(says('attic')).toMatch(/^Galley:/);
        expect(says('lowerLeft')).toMatch(/^Library:/);

        await press('Undo');
        expect(says('attic')).toMatch(/^Library:/);
        expect(says('lowerLeft')).toMatch(/^Galley:/);
        expect(button('Undo').disabled).toBe(true);

        await press('Redo');
        await press('Apply');
        expect(storedIn(server)).toEqual(placed({ galley: { house: 'attic' }, library: { house: 'lowerLeft' } }));
    });

    it('keeps the places of every Bauform', async () => {
        const list = placed({ galley: { house: 'lowerLeft', flat: 'farRight' }, library: { house: 'attic' } });
        const { server } = await open({ list });
        await press('Building');
        await choose('Type of building', 'Flat');
        await openRoom('Galley');
        expect(field()).toBe('Far right');
        await choose(FIELD, 'Left (free)');

        await choose('Type of building', 'House');
        expect(field()).toBe('Lower left');
        expect(says('attic')).toMatch(/^Library:/);

        await press('Apply');
        expect(storedIn(server)).toEqual(
            placed({ galley: { house: 'lowerLeft', flat: 'left' }, library: { house: 'attic' } }),
        );
    });
});

describe('a room whose name fits', () => {
    const rename = (name: string): void => type('Name of the room', name);

    it('has its place by itself, follows the name as it is typed, and is stored with it', async () => {
        const { server } = await open();
        await openRoom('Galley');
        rename('Bath');
        expect(field()).toBe('Upper left');
        rename('Kitchen');
        expect(field()).toBe('Lower left');
        // Typing is one step, the place none of its own.
        await press('Undo');
        expect(field()).toBe('Not in the picture');
        expect(button('Undo').disabled).toBe(true);
        await press('Redo');

        await press('Apply');
        expect(storedIn(server).rooms[0]).toEqual({ id: 'galley', name: 'Kitchen', places: { house: 'lowerLeft' } });
    });

    it('never takes a place that is taken', async () => {
        await open({ list: PLACED });
        await openRoom('Porch');
        rename('Kitchen');

        expect(field()).toBe('Not in the picture');
        expect(says('lowerLeft')).toMatch(/^Galley:/);
    });

    it('stays where the user put it, also out of the picture', async () => {
        const { server } = await open({ list: PLACED });
        await openRoom('Galley');
        await choose(FIELD, 'Not in the picture');
        rename('Kitchen');
        expect(field()).toBe('Not in the picture');
        expect(says('lowerLeft')).toBe('Lower left (free). Put Kitchen here');

        await press('Apply');
        expect(storedIn(server).rooms[0].places).toEqual({ house: 'none' });
    });
});

describe('a room without a place', () => {
    it('is named, and that it counts all the same', async () => {
        await open({ list: PLACED });

        expect(dialog()!.textContent).toContain('Not in the picture: Porch. They still count in lists and counters.');
        expect(head('porch')).toContain('not in the picture');
        expect(head('galley')).not.toContain('not in the picture');

        await openRoom('Porch');
        await choose(FIELD, 'Garage (free)');
        expect(dialog()!.textContent).not.toContain('Not in the picture');
        expect(head('porch')).not.toContain('not in the picture');
    });

    it('is put at a free place with a tap in the preview, while it is open', async () => {
        const { server } = await open({ list: PLACED });
        expect(free()).toBe(0);
        expect(preview().textContent).toContain('Tap a room in the preview to open it on the left.');
        expect(at('cellar').getAttribute('role')).toBeNull();

        await openRoom('Porch');
        expect(free()).toBe(9);
        expect(says('cellar')).toBe('Cellar (free). Put Porch here');
        expect(preview().textContent).toContain('Tap “Free” in the house to put Porch there.');

        await tap(at('cellar'));
        expect(says('cellar')).toMatch(/^Porch:/);
        expect(field()).toBe('Cellar');
        expect(free()).toBe(0);
        await press('Apply');
        expect(storedIn(server).rooms[2].places).toEqual({ house: 'cellar' });
    });

    it('takes a tap on the word „Free“ too, and a room there opens', async () => {
        await open({ list: PLACED });
        await openRoom('Porch');

        await tap(at('attic'));
        expect(button('Library', dialog()!).getAttribute('aria-expanded')).toBe('true');
        expect(free()).toBe(0);

        await tap(at('lowerLeft'));
        await openRoom('Porch');
        await tap([...preview().querySelectorAll('[data-house-label]')].find(isFree)!);
        expect(free()).toBe(0);
        expect(dialog()!.textContent).not.toContain('Not in the picture:');
    });

    it('is told when no place is free', async () => {
        const list: DeviceList = {
            ...DEMO_HOUSE,
            building: 'flat',
            rooms: [
                ...DEMO_HOUSE.rooms,
                ...['farLeft', 'left', 'middle', 'right', 'farRight', 'balcony'].map(place => ({
                    id: place,
                    name: `Room ${place}`,
                    places: { flat: place },
                })),
            ],
        };
        await open({ list });
        await openRoom('Porch');
        expect(preview().textContent).toContain('There is no free place left in the picture. Porch still counts.');

        await openRoom('Room middle');
        await choose(FIELD, 'Not in the picture');
        expect(free()).toBe(1);
        await openRoom('Porch');
        await tap(at('middle'));
        await openRoom('Room middle');
        expect(free()).toBe(0);
        expect(preview().textContent).toContain(
            'There is no free place left in the picture. Room middle still counts.',
        );
    });

    it('is offered the terrace beside the house only while it is open, and takes it with a tap', async () => {
        const { server } = await open({ list: PLACED });
        expect(at('terrace')).toBeNull();

        await openRoom('Porch');
        expect(says('terrace')).toBe('Terrace beside the house (free). Put Porch here');
        await tap(at('terrace'));
        expect(says('terrace')).toMatch(/^Porch:/);
        expect(field()).toBe('Terrace beside the house');
        expect(free()).toBe(0);

        await openRoom('Galley');
        await choose(FIELD, 'Terrace beside the house (now Porch)');
        expect(says('terrace')).toMatch(/^Galley:/);
        expect(says('lowerLeft')).toMatch(/^Porch:/);
        await choose(FIELD, 'Not in the picture');
        expect(free()).toBe(9);
        await press('Apply');
        expect(storedIn(server).rooms.map(({ places }) => places.house)).toEqual(['none', 'attic', 'lowerLeft']);
    });

    it('finds the terrace by its name; of two such rooms the window names the other', async () => {
        await open({ list: PLACED });
        await openRoom('Porch');
        type('Name of the room', 'Terrace south');
        expect(field()).toBe('Terrace beside the house');

        await openRoom('Galley');
        await choose(FIELD, 'Not in the picture');
        expect(says('terrace')).toMatch(/^Terrace south:/);
        await openRoom('Add a room');
        type('Name of the room', 'Balcony');
        // The name that says nothing else goes first.
        expect(says('terrace')).toMatch(/^Balcony:/);
        expect(dialog()!.textContent).toContain('Not in the picture: Galley, Terrace south.');
    });

    it('a garden finds its place by its name, has none in a flat, and has it again back in the house', async () => {
        const { server } = await open({ list: PLACED });
        await openRoom('Porch');
        type('Name of the room', 'Garden');
        expect(field()).toBe('Garden beside the house');
        expect(says('garden')).toMatch(/^Garden:/);

        await press('Building');
        await choose('Type of building', 'Flat');
        expect(at('garden')).toBeNull();
        expect(dialog()!.textContent).toContain('Not in the picture: Galley, Library, Garden.');
        await choose('Type of building', 'House');
        expect(says('garden')).toMatch(/^Garden:/);

        await press('Apply');
        expect(storedIn(server).rooms[2]).toEqual({ id: 'porch', name: 'Garden', places: { house: 'garden' } });
    });

    it('can be one ioBroker offers: it is in the list with its place', async () => {
        const { server } = await open({
            list: PLACED,
            before: it => it.holdRooms({ 'enum.rooms.mill': { en: 'Mill' } }),
        });
        expect(head('enum.rooms.mill')).not.toContain('not in the picture');
        await openRoom('Mill');
        await tap(at('cellar'));

        await press('Apply');
        expect(storedIn(server).rooms[3]).toEqual({
            id: 'enum.rooms.mill',
            name: 'Mill',
            source: 'enum.rooms.mill',
            places: { house: 'cellar' },
        });
    });
});

it('a widget never says „Free“, and a place without a room is silent there', async () => {
    const { container } = await mountHouseWidget(HouseOverviewCollectionWidget, { list: PLACED });

    expect(container.querySelectorAll('[data-house-place]')).toHaveLength(9);
    expect(container.querySelector('[data-house-place="cellar"]')?.hasAttribute('role')).toBe(false);
    expect(container.textContent).not.toContain('Free');
});

describe('the preview of „Noch offen“', () => {
    const OPEN = { 'demo.0.lantern': true, 'demo.0.porthole': 2 };
    const rows = (): HTMLElement[] => [...preview().querySelectorAll<HTMLElement>('[data-house-row]')];

    it('lists what is open, operates nothing, and a tap on a row opens its room', async () => {
        const { server } = await open({ list: PLACED, values: OPEN });
        await press('Still open', preview());

        expect(rows().map(row => row.querySelector('[data-house-row-title]')!.textContent)).toEqual([
            'Galley window',
            'Galley light',
        ]);
        expect(preview().querySelector('[data-house-row-action]')).toBeNull();
        await tap(rows()[1].querySelector('button')!);
        expect(button('Galley', dialog()!).getAttribute('aria-expanded')).toBe('true');
        expect(server.writes).toEqual([]);
    });

    it('gives way to the house while a room is to get its place there', async () => {
        await open({ list: PLACED, values: OPEN });
        await press('Still open', preview());
        await openRoom('Porch');

        expect(free()).toBe(9);
        await press('Still open', preview());
        expect(rows()).toHaveLength(2);
    });
});

describe('the preview of „Gute Nacht“', () => {
    it('shows the moon over the small house, operates nothing, and a tap on a room opens it', async () => {
        const { server } = await open({
            list: PLACED,
            values: { 'demo.0.lantern': true, 'demo.0.lock': 'UNLOCKED' },
        });
        await press('Good night', preview());
        const moon = preview().querySelector('[data-house-moon]')!;
        const action = preview().querySelector('[data-house-action]')!;
        expect(preview().querySelector('[data-house-word]')!.textContent).toBe('Soon dark');
        expect([moon.getAttribute('role'), action.textContent]).toEqual(['img', 'Good night']);
        await tap(moon);
        await tap(action);
        expect(server.writes).toEqual([]);

        await tap(at('attic'));
        expect(button('Library', dialog()!).getAttribute('aria-expanded')).toBe('true');
    });

    it('gives a room no place: it is too small for that', async () => {
        await open({ list: PLACED });
        await openRoom('Porch');
        await press('Good night', preview());

        expect(at('cellar').hasAttribute('role')).toBe(false);
    });
});

describe('the preview of „Haustür“', () => {
    it('shows the farewell with its next step, which operates nothing', async () => {
        const { server } = await open({
            list: { ...PLACED, unlockAllowed: true },
            values: { 'demo.0.lantern': true, 'demo.0.lock': 'UNLOCKED' },
        });
        await press('Front door', preview());
        const next = preview().querySelector<HTMLElement>('[data-house-action]')!;
        expect(preview().querySelector('[data-house-word]')!.textContent).toBe('One moment');
        expect([next.textContent, next.getAttribute('aria-disabled')]).toEqual(['Turn off 1 light', 'true']);

        await server.report('demo.0.lantern', false);
        expect(next.textContent).toBe('Lock');
        await server.report('demo.0.lock', 'LOCKED');
        expect(next.textContent).toBe('Unlock');
        await tap(next);
        expect(document.querySelector('[data-house-question]')).toBeNull();
        expect(server.writes).toEqual([]);
    });
});

it('a list of a newer version is not changed from the preview', async () => {
    await open({ list: { ...PLACED, version: NEWER_VERSION } });
    await tap(at('attic'));

    expect(pressable('Library')).toBeUndefined();
    expect(free()).toBe(0);
    expect(preview().textContent).not.toContain('to open it on the left');
});
