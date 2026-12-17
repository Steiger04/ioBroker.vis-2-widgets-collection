/**
 * A Regentonne and the Winterpause in „Haus einrichten“, from the open window to the stored device list.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** The data point browser while it is open. */
const { browser } = vi.hoisted(() => ({
    browser: { onOk: undefined as ((selected: string) => void) | undefined },
}));
vi.mock('@iobroker/gui-components', async importOriginal => ({
    ...(await importOriginal<object>()),
    SelectID: ({ onOk }: { onOk: (selected: string) => void }) => {
        browser.onOk = onOk;
        return null;
    },
}));

import { DEMO_HOUSE, settled, type HouseServer, type MountedHouseWidget } from '@/testing/houseScene';
import { dialog, open, press, pressable, storedIn, turn, type } from '@/testing/houseSetupScene';
import { speak } from '@/testing/hostLanguage';
import type { ListedDevice } from '../deviceList';
import type { BarrelDevice, BedDevice } from '../gardenDevices';

beforeEach(() => speak('en'));
afterEach(() => {
    vi.restoreAllMocks();
    browser.onOk = undefined;
});

const LEVEL = 'demo.0.level';
const DISTANCE = 'demo.0.distance';
const OBJECTS: Readonly<Record<string, Record<string, unknown>>> = {
    [LEVEL]: { name: 'Level', type: 'number', unit: '%' },
    [DISTANCE]: { name: 'Distance', type: 'number', unit: 'cm' },
};
const VALUES = { [LEVEL]: 72, [DISTANCE]: 45 };

const openWith = async (devices: readonly ListedDevice[], winterBreak?: true): Promise<MountedHouseWidget> =>
    open({
        list: { ...DEMO_HOUSE, devices: [...DEMO_HOUSE.devices, ...devices], winterBreak },
        before: server => Object.entries(OBJECTS).forEach(([id, common]) => server.holdObject(id, common)),
        values: VALUES,
    });
/** Opens the window over a Regentonne whose details are open. */
async function openBarrel(level?: BarrelDevice['level']): Promise<MountedHouseWidget> {
    const mounted = await openWith([{ id: 'butt', room: 'galley', name: 'Butt', kind: 'barrel', level }]);
    await press('Galley');
    await press('Butt');
    return mounted;
}
async function bind(id: string): Promise<void> {
    await press('Choose data point: Level');
    act(() => browser.onOk?.(id));
    await settled();
}
const butt = (): HTMLElement => dialog()!.querySelector('[data-house-device="butt"]')!;
const reports = (): string | undefined => dialog()!.querySelector('[data-house-reports]')?.textContent ?? undefined;
const barrelOf = (server: HouseServer): BarrelDevice =>
    storedIn(server).devices.find(device => device.kind === 'barrel') as BarrelDevice;

/** What the row of the Regentonne says, its details aside. */
const rowSays = (): string => pressable('Butt')!.textContent ?? '';

describe('a Regentonne in the window', () => {
    it('says in its closed row that the values of empty and full are missing, until both are set', async () => {
        await openBarrel({ oid: DISTANCE });
        await press('Butt');
        expect(rowSays()).toContain('Values for empty and full missing');

        await press('Butt');
        type('Value when empty (cm), not set', '120');
        await settled();
        expect(rowSays()).toContain('Values for empty and full missing');
        type('Value when full (cm), not set', '20');
        await settled();
        expect(rowSays()).toContain(DISTANCE);
    });

    it('says nothing is missing of a level in percent', async () => {
        await openBarrel({ oid: LEVEL });
        expect(rowSays()).toContain(LEVEL);
    });

    it('is added by hand, and needs no more than a level in percent', async () => {
        const { server } = await openWith([]);
        await press('Galley');
        await press('Rain barrel');
        await bind(LEVEL);
        expect(reports()).toBe('Reports right now: 72% full');
        expect(dialog()!.textContent).not.toContain('is not a percentage');
        await press('Apply');

        expect(barrelOf(server)).toMatchObject({ name: 'Rain barrel Galley', room: 'galley', level: { oid: LEVEL } });
        expect(barrelOf(server).level).toEqual({ oid: LEVEL });
    });

    it('asks what a distance is when it is empty and when it is full', async () => {
        const { server } = await openBarrel({ oid: DISTANCE });
        expect(butt().textContent).toContain('is not a percentage');
        expect(reports()).toBe('Reports right now: 45. No level can be read from it.');

        type('Value when empty (cm), not set', '120');
        await settled();
        expect(butt().textContent).toContain('both values');
        type('Value when full (cm), not set', '20');
        await settled();
        expect(butt().textContent).not.toContain('both values');
        expect(butt().textContent).not.toContain('is not a percentage');
        expect(reports()).toBe('Reports right now: 75% full');
        await press('Apply');
        expect(barrelOf(server).level).toEqual({ oid: DISTANCE, empty: 120, full: 20 });
    });

    it('says that two equal values do not tell empty from full', async () => {
        await openBarrel({ oid: DISTANCE, empty: 20, full: 20 });
        expect(butt().textContent).toContain('both values');
    });

    it('says nothing of a unit nobody could read', async () => {
        await openBarrel({ oid: 'demo.0.gone' });
        expect(butt().textContent).toContain('does not exist in ioBroker');
        expect(butt().textContent).not.toContain('is not a percentage');
    });

    it('clears a value again', async () => {
        const { server } = await openBarrel({ oid: LEVEL, empty: 5, full: 95 });
        type('Value when empty (%)', '');
        type('Value when full (%)', '');
        await settled();
        await press('Apply');
        expect(barrelOf(server).level).toEqual({ oid: LEVEL });
    });

    it('forgets what the data point before reported when empty and when full', async () => {
        const { server } = await openBarrel({ oid: DISTANCE, empty: 120, full: 20 });
        await bind(LEVEL);
        await press('Apply');
        expect(barrelOf(server).level).toEqual({ oid: LEVEL });
    });

    it('stays without a level, and says what it is shown as then', async () => {
        const { server } = await openBarrel({ oid: LEVEL });
        await press('Remove data point: Level');
        expect(butt().textContent).toContain('shown without a level');
        await press('Apply');
        expect(barrelOf(server)).not.toHaveProperty('level');
    });
});

describe('the Winterpause in the window', () => {
    const BED: BedDevice = {
        id: 'herbs',
        room: 'galley',
        name: 'Herbs',
        kind: 'bed',
        minutes: 15,
        tooLongAfter: 60,
    };

    /** Opens its card; the preview has a button of the same name. */
    const openCard = (): Promise<void> => press('Garden', dialog()!.querySelector('[data-house-rail]')!);

    it('is turned on by the user, and says that schedules go on', async () => {
        const { server } = await openWith([BED]);
        await openCard();
        expect(dialog()!.textContent).toContain('Schedules');
        await turn('Winter break');
        await press('Apply');
        expect(storedIn(server).winterBreak).toBe(true);
    });

    it('is turned off again without a trace', async () => {
        const { server } = await openWith([BED], true);
        await openCard();
        await turn('Winter break');
        await press('Apply');
        expect(storedIn(server)).not.toHaveProperty('winterBreak');
    });

    it('is not asked for where there is nothing to water', async () => {
        await openWith([]);
        expect(dialog()!.querySelector('[data-house-rail]')!.textContent).not.toContain('Garden');
    });

    it('can be ended without a bed as well', async () => {
        await openWith([], true);
        expect(dialog()!.textContent).toContain('Winter break');
    });
});
