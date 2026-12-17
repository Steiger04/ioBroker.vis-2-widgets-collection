/**
 * The garden devices in the widget „Raum“ (ADR-0147): of a room at the place of the garden its picture shows the water
 * that runs and the mower, and its line says them. A room anywhere else says nothing of them.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { speak } from '@/testing/hostLanguage';
import { DEMO_HOUSE, mountHouseWidget, type HouseScene } from '@/testing/houseScene';
import type { DeviceList, ListedDevice } from '@/widgets/families/house/shared/deviceList';

import HouseRoomCollectionWidget from './HouseRoomCollectionWidget';

const NOW = Date.parse('2026-09-04T13:10:00Z');
const MINUTE = 60_000;

beforeEach(() => {
    speak('en');
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
});
afterEach(() => void vi.useRealTimers());

const HERBS: ListedDevice = {
    id: 'herbs',
    room: 'orchard',
    name: 'Herbs',
    kind: 'bed',
    valve: { oid: 'demo.0.herbs', mapping: { open: [true], closed: [false] } },
    minutes: 15,
    tooLongAfter: 60,
};
const ROBBI: ListedDevice = {
    id: 'robbi',
    room: 'orchard',
    name: 'Robbi',
    kind: 'mower',
    state: { oid: 'demo.0.robbi', mapping: { mowing: [1], docked: [2], stuck: [3] } },
};
const SOIL: ListedDevice = {
    id: 'roses',
    room: 'orchard',
    name: 'Roses',
    kind: 'bed',
    moisture: { oid: 'demo.0.soil', mapping: { dry: [true], moist: [false] } },
    minutes: 15,
    tooLongAfter: 60,
};
const LAMP: ListedDevice = {
    id: 'lantern-o',
    room: 'orchard',
    name: 'Lantern',
    kind: 'light',
    oid: 'demo.0.lantern-o',
    mapping: { on: [true], off: [false] },
};

const listOf = (devices: readonly ListedDevice[], place: string): DeviceList => ({
    ...DEMO_HOUSE,
    building: 'house',
    rooms: [...DEMO_HOUSE.rooms, { id: 'orchard', name: 'Orchard', places: { house: place } }],
    devices: [...DEMO_HOUSE.devices, ...devices],
});

interface Said {
    readonly container: HTMLElement;
    readonly picture: string | null;
    readonly line: string | undefined;
    readonly chip: string | undefined;
}

const show = async (devices: readonly ListedDevice[], scene: HouseScene = {}, place = 'garden'): Promise<Said> => {
    const { container } = await mountHouseWidget(HouseRoomCollectionWidget, {
        box: { width: 336, height: 360 },
        data: { raum: 'orchard' },
        list: listOf(devices, place),
        ...scene,
    });
    await act(() => new Promise(resolve => void setTimeout(resolve, 150)));
    const textAt = (selector: string): string | undefined =>
        container.querySelector(selector)?.textContent ?? undefined;
    return {
        container,
        picture: container.querySelector('[data-house-picture] [role="img"]')!.getAttribute('aria-label'),
        line: textAt('[data-heating-head-second]'),
        chip: textAt('[data-heating-chip]'),
    };
};

describe('a room at the place of the garden', () => {
    it('shows and says the water that runs and the mower', async () => {
        const { container, picture, line } = await show([LAMP, HERBS, ROBBI], {
            values: { 'demo.0.lantern-o': true, 'demo.0.herbs': true, 'demo.0.robbi': 1 },
        });
        expect(container.querySelector('[data-garden-water]')?.getAttribute('data-garden-water')).toBe('running');
        expect(container.querySelector('[data-garden-mower]')?.getAttribute('data-garden-mower')).toBe('mowing');
        expect(picture).toMatch(/^Orchard: light on, water running\. Robbi: mowing\. /);
        expect(line).toBe('Light on · Watering: Herbs · Robbi: mowing');
    });

    it.each<[string, readonly ListedDevice[], NonNullable<HouseScene['values']>, string]>([
        ['its water that is off', [HERBS], { 'demo.0.herbs': false }, 'Water off'],
        ['its mower', [ROBBI], { 'demo.0.robbi': 2 }, 'Robbi: in its station'],
        ['how many beds it has where nothing else is to say', [SOIL], { 'demo.0.soil': true }, '1 bed'],
    ])('without a device of the house says %s', async (_what, devices, values, said) => {
        const { line } = await show(devices, { values });
        expect(line).toBe(said);
    });

    it('says first where water runs too long, or may be running, and in short in its chip', async () => {
        const late = await show([LAMP, HERBS], {
            values: { 'demo.0.lantern-o': true },
            before: server => {
                server.hold('demo.0.herbs', true, { ts: NOW - 61 * MINUTE, lc: NOW - 61 * MINUTE });
                server.holdObject('demo.0.herbs', { type: 'boolean', write: false });
            },
        });
        expect([late.line, late.chip]).toEqual(['Water running too long: Herbs · Light on', 'Running too long']);

        const broken = await show([LAMP, HERBS], { values: { 'demo.0.lantern-o': false, 'demo.0.herbs': 'odd' } });
        expect([broken.line, broken.chip]).toEqual(['Valve not readable: Herbs · Light off', '1 not readable']);
    });

    it('says nothing of now without a connection', async () => {
        const { server, container } = await mountHouseWidget(HouseRoomCollectionWidget, {
            data: { raum: 'orchard' },
            list: listOf([HERBS, ROBBI], 'garden'),
            values: { 'demo.0.herbs': true, 'demo.0.robbi': 1 },
        });
        await server.disconnect();
        expect(container.querySelector('[data-garden-water]')).toBeNull();
        expect(container.textContent).not.toMatch(/Watering|mowing/);
    });
});

it.each(['terrace', 'lowerLeft'])('a room at the place %s shows and says nothing of them', async place => {
    const values = { 'demo.0.lantern-o': true, 'demo.0.herbs': true, 'demo.0.robbi': 1 };
    const { container, picture, line, chip } = await show([LAMP, HERBS, ROBBI], { values }, place);
    expect(container.querySelector('[data-garden-water], [data-garden-mower], [data-garden-station]')).toBeNull();
    expect(picture).toMatch(/^Orchard: light on(\.|$)/);
    expect([line, chip]).toEqual(['Light on', undefined]);
});
