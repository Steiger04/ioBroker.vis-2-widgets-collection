/**
 * The garden devices in the picture of the widget „Haus“ (ADR-0147): the water that runs and a mower stand in the garden
 * of the room they belong to, are read aloud with it and change nothing of what a tap on it does.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { speak } from '@/testing/hostLanguage';
import { DEMO_HOUSE, mountHouseWidget, settled, type HouseScene, type MountedHouseWidget } from '@/testing/houseScene';
import { NO_PLACE, type DeviceList, type ListedDevice } from '@/widgets/families/house/shared/deviceList';

import HouseOverviewCollectionWidget from './HouseOverviewCollectionWidget';

beforeEach(() => {
    speak('en');
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-09-04T13:10:00Z') });
});
afterEach(() => void vi.useRealTimers());

const bed = (id: string, room = 'orchard'): ListedDevice => ({
    id,
    room,
    name: id[0].toUpperCase() + id.slice(1),
    kind: 'bed',
    valve: { oid: `demo.0.${id}`, mapping: { open: [true], closed: [false] } },
    stop: { oid: `demo.0.${id}.halt`, value: true },
    minutes: 15,
    tooLongAfter: 60,
});
const mower = (id: string, room = 'orchard'): ListedDevice => ({
    id,
    room,
    name: id[0].toUpperCase() + id.slice(1),
    kind: 'mower',
    state: { oid: `demo.0.${id}`, mapping: { mowing: [1], docked: [2], stuck: [3] } },
});
const lamp: ListedDevice = {
    id: 'lantern-o',
    room: 'orchard',
    name: 'Lantern',
    kind: 'light',
    oid: 'demo.0.lantern-o',
    mapping: { on: [true], off: [false] },
};

/** The invented house with an orchard, at the place of the garden unless it is given another. */
const withOrchard = (devices: readonly ListedDevice[], place = 'garden'): DeviceList => ({
    ...DEMO_HOUSE,
    building: 'house',
    rooms: [
        ...DEMO_HOUSE.rooms,
        { id: 'orchard', name: 'Orchard', places: { house: place } },
        { id: 'deck', name: 'Deck', places: { house: 'terrace' } },
    ],
    devices: [...DEMO_HOUSE.devices, ...devices],
});

interface Shown extends MountedHouseWidget {
    readonly garden: Element | null;
    /** The garden in the picture below. */
    readonly drawn: Element | null;
    readonly says: string | null | undefined;
    readonly label: string | null | undefined;
    /** The water, by where it stands. */
    readonly water: string | null | undefined;
    /** What the drawn mowers do. */
    readonly mowers: readonly (string | null)[];
}

const show = async (list: DeviceList, scene: HouseScene = {}): Promise<Shown> => {
    const { before } = scene;
    const mounted = await mountHouseWidget(HouseOverviewCollectionWidget, {
        ...scene,
        list,
        before: server => {
            list.devices.forEach(device => {
                if (device.kind === 'bed') {
                    server.holdObject(device.valve!.oid, { type: 'boolean', write: false });
                    server.holdObject(device.stop!.oid, { type: 'boolean' });
                }
            });
            before?.(server);
        },
    });
    await act(() => new Promise(resolve => void setTimeout(resolve, 150)));
    const { container } = mounted;
    const garden = container.querySelector('[data-house-place="garden"]');
    return {
        ...mounted,
        garden,
        drawn: container.querySelector('[data-house-drawn="garden"]'),
        says: garden?.getAttribute('aria-label'),
        label: [...container.querySelectorAll('[data-house-label]')].find(({ textContent }) =>
            textContent?.startsWith('Orchard'),
        )?.textContent,
        water: container.querySelector('[data-garden-water]')?.getAttribute('data-garden-water'),
        mowers: [...container.querySelectorAll('[data-garden-mower]')].map(one =>
            one.getAttribute('data-garden-mower'),
        ),
    };
};

describe('water', () => {
    it('is seen while it runs, with the sprinkler', async () => {
        const { drawn, water, says, label } = await show(withOrchard([bed('herbs')]), {
            values: { 'demo.0.herbs': true },
        });
        expect(water).toBe('running');
        expect(drawn!.querySelector('[data-garden-water]')).not.toBeNull();
        expect(says).toBe('Orchard: water running');
        expect(label).toBe('Orchard');
    });

    it('is not there while it is off, and said to be so only once every valve has reported it', async () => {
        const off = await show(withOrchard([bed('herbs'), bed('roses')]), {
            values: { 'demo.0.herbs': false, 'demo.0.roses': false },
        });
        expect(off.water).toBeUndefined();
        expect(off.says).toBe('Orchard: water off');

        const half = await show(withOrchard([bed('herbs'), bed('roses')]), {
            values: { 'demo.0.herbs': false, 'demo.0.roses': 'stuck' },
        });
        expect(half.water).toBeUndefined();
        expect(half.says).toBe('Orchard: valve not readable');
        expect(half.label).toBe('Orchard?');
    });

    it('is pale and in doubt while its valve does not answer', async () => {
        const { water, says, label } = await show(withOrchard([bed('herbs')]), {
            before: server => {
                const at = Date.now() - 10 * 60_000;
                server.hold('demo.0.herbs', true, { ts: at, lc: at });
                // Told to stop by a widget that is gone since.
                server.hold('demo.0.herbs.halt', true, { ts: at + 1_000, lc: at + 1_000, ack: false });
            },
        });
        expect([water, says, label]).toEqual([
            'unclear',
            'Orchard: valve does not answer, the water may still be running',
            'Orchard?',
        ]);
    });

    it('is said to run too long', async () => {
        const { water, says } = await show(withOrchard([bed('herbs')]), {
            before: server => {
                const at = Date.now() - 61 * 60_000;
                server.hold('demo.0.herbs', true, { ts: at, lc: at });
            },
        });
        expect(water).toBe('running');
        expect(says).toBe('Orchard: water running too long');
    });
});

describe('a mower', () => {
    it.each([
        [1, 'mowing', 'mowing'],
        [2, 'docked', 'in its station'],
        [3, 'stuck', 'stuck and needs help'],
    ])('%s: is there as %s', async (value, look, said) => {
        const { drawn, mowers, says } = await show(withOrchard([mower('robbi')]), {
            values: { 'demo.0.robbi': value },
        });
        expect(mowers).toEqual([look]);
        expect(drawn!.querySelector('[data-garden-station]')).not.toBeNull();
        expect(says).toBe(`Orchard. Robbi: ${said}`);
    });

    it('is the one that is stuck where there are several, and all are read aloud', async () => {
        const { mowers, says } = await show(withOrchard([mower('robbi'), mower('molly')]), {
            values: { 'demo.0.robbi': 2, 'demo.0.molly': 3 },
        });
        expect(mowers).toEqual(['stuck']);
        expect(says).toBe('Orchard. Robbi: in its station. Molly: stuck and needs help');
    });

    it('is in no state where nobody knows it', async () => {
        const { mowers, says } = await show(withOrchard([mower('robbi')]), { values: { 'demo.0.robbi': 'odd' } });
        expect(mowers).toEqual(['unknown']);
        expect(says).toBe('Orchard. Robbi: state not readable');
    });
});

describe('the garden with its devices', () => {
    const FULL = [lamp, bed('herbs'), mower('robbi')];
    const VALUES = { 'demo.0.lantern-o': false, 'demo.0.herbs': true, 'demo.0.robbi': 1 };

    it.each(['water', 'mower'])('still switches its light with a tap, also on the %s', async part => {
        const { garden, drawn, server } = await show(withOrchard(FULL), { values: VALUES });
        expect(garden!.getAttribute('aria-label')).toContain('Orchard: light off, water running. Robbi: mowing');
        const at = drawn!.querySelector(`[data-garden-${part}]`)!;
        // Only shown: it takes no tap of its own, the garden over it does.
        expect(at.closest('svg')!.style.pointerEvents).toBe('none');
        act(() => void garden!.dispatchEvent(new MouseEvent('click', { bubbles: true })));
        await settled();
        expect(server.writes).toEqual([{ id: 'demo.0.lantern-o', value: true }]);
    });

    it('can not be tapped where there is no lamp', async () => {
        const { garden, server } = await show(withOrchard([bed('herbs'), mower('robbi')]), { values: VALUES });
        act(() => void garden!.dispatchEvent(new MouseEvent('click', { bubbles: true })));
        await settled();
        expect(server.writes).toEqual([]);
        expect(garden!.getAttribute('role')).toBe('img');
    });

    it.each([
        ['without a room at the place of the garden', withOrchard(FULL, NO_PLACE)],
        ['of another room', withOrchard([bed('herbs', 'deck'), mower('robbi', 'deck')])],
    ])('shows nothing %s', async (_what, list) => {
        const { container } = await show(list, { values: VALUES });
        expect(container.querySelector('[data-garden-water], [data-garden-mower], [data-garden-station]')).toBeNull();
        expect(container.querySelector('[data-house-picture]')!.outerHTML).not.toMatch(/water running|mowing/);
    });

    it('says nothing of now without a connection', async () => {
        const { container, server } = await show(withOrchard(FULL), { values: VALUES });
        await server.disconnect();
        const garden = container.querySelector('[data-house-place="garden"]')!;
        const drawn = container.querySelector('[data-house-drawn="garden"]')!;
        expect(drawn.querySelector('[data-garden-water]')).toBeNull();
        expect(drawn.querySelector('[data-garden-mower]')!.getAttribute('data-garden-mower')).toBe('unknown');
        expect(garden.getAttribute('aria-label')).toMatch(/^Orchard: state unknown/);
    });
});
