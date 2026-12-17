/**
 * The garden in „Haus einrichten“, from the open window to the stored device list: a Beet is added by hand and its
 * moisture bound, read as a number or as dry and not dry.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** The data point browser while it is open. */
const { browser } = vi.hoisted(() => ({
    browser: { onOk: undefined as ((selected: string) => void) | undefined, selected: undefined as string | undefined },
}));
vi.mock('@iobroker/gui-components', async importOriginal => ({
    ...(await importOriginal<object>()),
    SelectID: ({ selected, onOk }: { selected: string; onOk: (selected: string) => void }) => {
        Object.assign(browser, { onOk, selected });
        return null;
    },
}));

import { DEMO_HOUSE, settled, type HouseServer, type MountedHouseWidget } from '@/testing/houseScene';
import { choices, choose, dialog, open, press, pressable, storedIn, type } from '@/testing/houseSetupScene';
import { speak } from '@/testing/hostLanguage';
import type { DeviceList } from '../deviceList';
import type { BedDevice } from '../gardenDevices';

beforeEach(() => speak('en'));
afterEach(() => {
    vi.restoreAllMocks();
    Object.assign(browser, { onOk: undefined, selected: undefined });
});

const MOISTURE = 'demo.0.soil';
const SENSOR = { name: 'Soil', role: 'value.humidity', type: 'number', unit: '%' } as const;
/** The demo house with a Beet in its galley. */
const withBed = (bed: Partial<BedDevice>): DeviceList => ({
    ...DEMO_HOUSE,
    devices: [
        ...DEMO_HOUSE.devices,
        { id: 'herbs', room: 'galley', name: 'Herbs', kind: 'bed', minutes: 15, tooLongAfter: 60, ...bed },
    ],
});

/** Opens the window over a Beet whose details are open. */
async function openBed(
    moisture: BedDevice['moisture'],
    common: Record<string, unknown> = SENSOR,
    value?: ioBroker.StateValue,
): Promise<MountedHouseWidget> {
    const mounted = await open({
        list: withBed(moisture ? { moisture } : {}),
        before: server => server.holdObject(MOISTURE, common),
        values: value === undefined ? {} : { [MOISTURE]: value },
    });
    await press('Galley');
    await press('Herbs');
    return mounted;
}
/** Picks a data point in the browser the last button opened. */
async function pick(id: string): Promise<void> {
    act(() => browser.onOk?.(id));
    await settled();
}
const herbs = (): HTMLElement => dialog()!.querySelector('[data-house-device="herbs"]')!;
const reports = (): string | undefined => herbs().querySelector('[data-house-reports]')?.textContent ?? undefined;
const threshold = (): HTMLInputElement | null => herbs().querySelector('input[type="number"]');
const bedOf = (server: HouseServer): BedDevice =>
    storedIn(server).devices.find(device => device.kind === 'bed') as BedDevice;

describe('a Beet in the window', () => {
    it('is added by hand, bound to its moisture and stored with the moisture below which it is dry', async () => {
        const { server } = await open({ before: it => it.holdObject(MOISTURE, SENSOR), values: { [MOISTURE]: 24 } });
        await press('Galley');
        await press('Bed');
        // The focus goes to the new row: it has no data point of its own to choose.
        expect(document.activeElement?.textContent).toContain('Bed');
        expect(document.activeElement?.textContent).toContain('No data point chosen');

        await press('Choose data point: Soil moisture');
        await pick(MOISTURE);
        expect(dialog()!.textContent).toContain('Reports right now: 24%, moist enough');
        type('Dry below (%), 20 as long as nothing is set', '30');
        await settled();
        expect(dialog()!.textContent).toContain('Reports right now: 24%, dry');
        await press('Apply');

        expect(bedOf(server)).toMatchObject({
            name: 'Bed Galley',
            room: 'galley',
            moisture: { oid: MOISTURE, dryBelow: 30 },
            minutes: 15,
            tooLongAfter: 60,
        });
        expect(bedOf(server)).not.toHaveProperty('oid');
    });

    it('is dry below 20 % while nothing else is said', async () => {
        await openBed({ oid: MOISTURE }, SENSOR, 19.6);
        expect(threshold()!.placeholder).toBe('20');
        // Never „20 %, dry“.
        expect(reports()).toBe('Reports right now: 19%, dry');
    });

    it('is asked below which number it is dry where that is not a percentage', async () => {
        const { server } = await openBed({ oid: MOISTURE }, { ...SENSOR, unit: 'mV' }, 431);
        expect(pressable('Herbs')!.textContent).toContain('Details missing');
        expect(threshold()!.placeholder).toBe('');
        expect(herbs().textContent).toContain('is not a percentage');
        expect(reports()).toBe('Reports right now: 431 mV');

        type('Dry below (mV), not set', '450');
        await settled();
        expect(herbs().textContent).not.toContain('is not a percentage');
        expect(reports()).toBe('Reports right now: 431 mV, dry');
        await press('Apply');
        expect(bedOf(server).moisture).toEqual({ oid: MOISTURE, dryBelow: 450 });
    });

    it('takes a data point that only says dry or not, and asks which value is which', async () => {
        const { server } = await openBed(undefined, { name: 'Dry', role: 'indicator', type: 'boolean' }, true);
        await press('Choose data point: Soil moisture');
        await pick(MOISTURE);

        // No number, no threshold and no percentage.
        expect(threshold()).toBeNull();
        expect(herbs().textContent).toContain('Values not assigned');
        expect(herbs().textContent).not.toContain('%');
        expect(reports()).toBe('Reports right now: true. This value is not assigned.');
        expect(
            [...herbs().querySelectorAll('[data-neutral-key]')].map(one => one.getAttribute('data-neutral-key')),
        ).toEqual(['dry', 'moist']);
        await press('Apply');
        // Stored as what it is: a later opening does not take it for a number.
        expect(bedOf(server).moisture).toEqual({ oid: MOISTURE, mapping: {} });
    });

    it('can read a number as dry and not dry', async () => {
        const { server } = await openBed({ oid: MOISTURE, dryBelow: 30 }, { ...SENSOR, unit: undefined }, 2);
        await choose('The data point reports', 'Only whether the soil is dry');
        expect(threshold()).toBeNull();
        await press('Apply');
        expect(bedOf(server).moisture).toEqual({ oid: MOISTURE, mapping: {} });
    });

    it('never keeps the threshold or the meaning of the data point before', async () => {
        const { server } = await openBed({ oid: 'demo.0.before', mapping: { dry: [1], moist: [2] }, dryBelow: 30 });
        await press('Choose data point: Soil moisture');
        expect(browser.selected).toBe('demo.0.before');
        await pick(MOISTURE);
        await press('Apply');
        expect(bedOf(server).moisture).toEqual({ oid: MOISTURE });
    });

    it('stays without a moisture, and says what it is shown as then', async () => {
        const { server } = await openBed({ oid: MOISTURE });
        await press('Remove data point: Soil moisture');
        expect(herbs().textContent).toContain('is shown without a value');
        await press('Apply');
        expect(bedOf(server)).not.toHaveProperty('moisture');
    });

    it('reports nothing readable rather than a state', async () => {
        await openBed({ oid: MOISTURE });
        expect(reports()).toBe('Reports nothing readable right now');
    });
});

describe('a garden device in its room', () => {
    it('stands there by name, can be moved and stays whole', async () => {
        const barrel = {
            id: 'barrel',
            room: 'galley',
            name: 'Butt',
            kind: 'barrel',
            level: { oid: 'demo.0.level', empty: 80, full: 5 },
        } as const;
        const { server } = await open({ list: { ...DEMO_HOUSE, devices: [...DEMO_HOUSE.devices, barrel] } });
        await press('Galley');
        expect(pressable('Butt')!.textContent).toContain('demo.0.level');
        await press('Butt');
        expect(choices('Room').length).toBeGreaterThan(1);
        act(() => [...document.querySelectorAll<HTMLElement>('[role="option"]')].at(-1)!.click());
        await settled();
        await press('Apply');

        const { room: _room, ...rest } = storedIn(server).devices.find(({ id }) => id === 'barrel')!;
        const { room: _before, ...kept } = barrel;
        expect(rest).toEqual(kept);
    });
});
