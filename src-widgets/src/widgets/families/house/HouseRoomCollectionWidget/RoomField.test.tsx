/**
 * The field that says which room a widget shows: it offers the rooms of the device list by name and stores their id.
 */
import { act, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEMO_HOUSE, mountHouseField, settled, type HouseScene } from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';

import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

import { roomField } from './RoomField';

beforeEach(() => speak('en'));
afterEach(() => vi.restoreAllMocks());

/** The host's part of a custom field. */
type FieldComponent = (
    field: unknown,
    data: Record<string, unknown>,
    onDataChange: (patch: object) => void,
    props: unknown,
) => ReactElement;

/** The field over the data of the selected widgets; `patches`: what it stored. */
async function open(
    stored: readonly (string | undefined)[],
    scene: HouseScene = {},
): Promise<Awaited<ReturnType<typeof mountHouseField>> & { patches: object[] }> {
    const patches: object[] = [];
    const field = roomField() as unknown as { component: FieldComponent };
    const widgets = Object.fromEntries(stored.map((raum, index) => [`w${index}`, { data: raum ? { raum } : {} }]));
    const mounted = await mountHouseField(
        {
            ...field,
            component: ((shown, _data, _change, { context }) =>
                field.component(shown, widgets.w0.data, patch => patches.push(patch), {
                    context: { ...(context as object), views: { view: { widgets } } },
                    selectedView: 'view',
                    selectedWidgets: Object.keys(widgets),
                })) satisfies (...args: [unknown, unknown, unknown, { context: unknown }]) => ReactElement,
        } as unknown as RxWidgetInfoAttributesField,
        scene,
    );
    return { ...mounted, patches };
}

const boxOf = (container: HTMLElement): HTMLElement => container.querySelector<HTMLElement>('[role="combobox"]')!;
const optionsOf = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('[role="option"]')];
const unfold = async (container: HTMLElement): Promise<void> => {
    await act(async () => {
        boxOf(container).dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
        await settled();
    });
};

describe('the field of the room', () => {
    it('offers the rooms by name and stores the id of the chosen one', async () => {
        const { container, patches } = await open(['galley']);
        expect(boxOf(container).textContent).toBe('Galley');

        await unfold(container);
        expect(optionsOf().map(({ textContent }) => textContent)).toEqual(['Galley', 'Library', 'Porch']);

        await act(async () => {
            optionsOf()[1].click();
            await settled();
        });
        expect(patches).toEqual([{ raum: 'library' }]);
    });

    it('asks for a room while there is none', async () => {
        const { container } = await open([undefined]);

        expect(boxOf(container).textContent).toBe('No room chosen');
    });

    it('follows the list: a new name, then a room that is gone, which it says and does not touch', async () => {
        const { container, server, patches } = await open(['galley']);
        await server.store({
            ...DEMO_HOUSE,
            rooms: DEMO_HOUSE.rooms.map(room => (room.id === 'galley' ? { ...room, name: 'Caboose' } : room)),
        });
        expect(boxOf(container).textContent).toBe('Caboose');

        await server.store({ ...DEMO_HOUSE, rooms: DEMO_HOUSE.rooms.slice(1) });
        expect(boxOf(container).textContent).toBe('Room no longer there');
        expect(container.textContent).toContain('Choose another one');
        expect(patches).toEqual([]);
    });

    it('shows that several widgets show different rooms', async () => {
        const { container } = await open(['galley', 'library']);

        expect(boxOf(container).textContent).toBe('Mixed');
        expect(container.textContent).not.toContain('Choose another one');
    });

    it.each<[string, HouseScene, string]>([
        ['there is no list', { list: null }, 'There is no room yet.'],
        ['the list has no room', { list: { ...DEMO_HOUSE, rooms: [], devices: [] } }, 'There is no room yet.'],
        ['the list can not be read', { list: 'no list' }, 'Device list not readable'],
    ])('says what is missing where %s', async (_what, scene, said) => {
        const { container } = await open([undefined], scene);

        expect(container.textContent).toContain(said);
        expect(boxOf(container).getAttribute('aria-disabled')).toBe('true');
    });
});
