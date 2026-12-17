/**
 * What every widget of the house family can operate (ADR-0147): the lamps, the front door, „Alles aus“ and its undo,
 * over an ioBroker whose devices answer, keep silent or refuse. Guard rails: the front door never opens unintentionally,
 * and nothing happens while there is smoke.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEMO_HOUSE, mountInHouse, settled, type HouseScene, type HouseServer } from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import type { DeviceList, HouseDevice } from './deviceList';
import { useHouseOperation, type HouseOperation } from './HouseOperation';

beforeEach(() => {
    speak('en');
    vi.useFakeTimers();
});
afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

const PORCH_LAMP: HouseDevice = {
    id: 'porchlamp',
    room: 'porch',
    name: 'Porch lamp',
    kind: 'light',
    oid: 'demo.0.porchlamp',
    mapping: { on: ['ON'], off: ['OFF'] },
};

/** The invented house with a third lamp; unlocking is allowed. */
const HOUSE: DeviceList = { ...DEMO_HOUSE, unlockAllowed: true, devices: [...DEMO_HOUSE.devices, PORCH_LAMP] };

/** Everything that goes out with „Alles aus“ is on, the front door is not locked. */
const ON = {
    'demo.0.lantern': true,
    'demo.0.reading': 35,
    'demo.0.porchlamp': 'ON',
    'demo.0.lock': 'UNLOCKED',
};
const OFF = { 'demo.0.porchlamp': 'OFF' };

const withDevice = (list: DeviceList, id: string, change: Partial<HouseDevice>): DeviceList => ({
    ...list,
    devices: list.devices.map(device => (device.id === id ? ({ ...device, ...change } as HouseDevice) : device)),
});

/** Lets time pass. */
const pass = async (ms: number): Promise<void> => {
    await act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
};

/** What is read aloud. */
const said = (): string | null | undefined => document.querySelector('[aria-live="polite"]')?.textContent;

/** A content that can operate everything. */
interface Operated {
    server: HouseServer;
    unmount: () => void;
    /** What can be operated now. */
    now: () => HouseOperation;
    /** Does something, and lets the devices answer. */
    tap: (action: { run: () => void } | (() => void) | undefined) => Promise<void>;
    /** What was written, as „data point value“. */
    written: () => string[];
    /** The buttons of the question whether to unlock; none while nothing is asked. */
    question: () => { text: string; yes: HTMLElement; no: HTMLElement } | undefined;
}

async function operate(scene: HouseScene = {}): Promise<Operated> {
    let operation: HouseOperation | undefined;
    const Content = (): null => {
        operation = useHouseOperation();
        return null;
    };
    const { server, unmount } = await mountInHouse(<Content />, {
        list: HOUSE,
        ...scene,
        values: { ...OFF, ...scene.values },
    });
    return {
        server,
        unmount,
        now: () => operation as HouseOperation,
        tap: async action => {
            await act(async () => {
                (typeof action === 'function' ? action : action?.run)?.();
                await Promise.resolve();
            });
            await settled();
        },
        written: () => server.writes.map(({ id, value }) => `${id.slice(7)} ${String(value)}`),
        question: () => {
            const dialog = document.querySelector('[data-house-question] [role="dialog"]');
            const [no, yes] = dialog?.querySelectorAll<HTMLElement>('button') ?? [];
            return dialog ? { text: dialog.textContent ?? '', yes, no } : undefined;
        },
    };
}

/** Opens the question whether to unlock; the double tap is over. */
async function asked(scene: HouseScene = {}): Promise<Operated & { yes: HTMLElement; no: HTMLElement }> {
    const operated = await operate(scene);
    await operated.tap(operated.now().door);
    await pass(600);
    const { yes, no } = operated.question()!;
    return { ...operated, yes, no };
}

describe('the front door opens only where it is allowed, and only after yes', () => {
    it('asks first, names the lock, and unlocks once', async () => {
        const { now, tap, written, question } = await operate();
        expect(now().door?.does).toBe('unlock');
        await tap(now().door);

        expect(question()?.text).toContain('Unlock the front door?');
        expect(question()?.text).toContain('Lock (Porch)');
        expect(document.activeElement).toBe(question()?.no);
        expect(written()).toEqual([]);

        await pass(600);
        await tap(() => question()?.yes.click());
        await pass(1_000);

        expect(written()).toEqual(['lock UNLOCKED']);
        expect(question()).toBeUndefined();
        expect(said()).toBe('Front door: unlocked');
    });

    it.each<[string, (one: Operated & { no: HTMLElement }) => void]>([
        ['Cancel', ({ no }) => no.click()],
        ['Escape', ({ no }) => void no.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))],
    ])('stays locked on %s', async (_case, refuse) => {
        const operated = await asked();
        await operated.tap(() => refuse(operated));
        await pass(1_000);

        expect(operated.question()).toBeUndefined();
        expect(operated.written()).toEqual([]);
    });

    it('does not take the second tap of a double one for a yes', async () => {
        const { now, tap, written, question } = await operate();
        await tap(now().door);
        await tap(() => question()?.yes.click());

        expect(written()).toEqual([]);
        expect(question()).toBeDefined();
    });

    it('can not be unlocked without the permission, by no way there is', async () => {
        const { now, tap, written, question } = await operate({
            list: { ...HOUSE, unlockAllowed: false },
        });

        expect(now().door).toBeUndefined();
        expect(now().device('lock')).toBeUndefined();
        expect(now().off('house')).toBeUndefined();
        expect(now().undo).toBeUndefined();
        await tap(now().room('porch'));
        expect(question()).toBeUndefined();
        expect(written()).toEqual(['porchlamp ON']);
    });

    it('a single lock asks as the front door does', async () => {
        const { now, tap, written, question } = await operate();
        await tap(now().device('lock'));

        expect(question()).toBeDefined();
        expect(written()).toEqual([]);
    });

    it.each<[string, (server: HouseServer) => Promise<void>]>([
        ['the permission is withdrawn', server => server.store({ ...HOUSE, unlockAllowed: false })],
        [
            'the lock gets another data point',
            server => server.store(withDevice(HOUSE, 'lock', { oid: 'demo.0.other' })),
        ],
        [
            'the lock leaves the list',
            server => server.store({ ...HOUSE, devices: HOUSE.devices.filter(({ id }) => id !== 'lock') }),
        ],
        ['the lock reports that it is unlocked', server => server.report('demo.0.lock', 'UNLOCKED')],
        ['the lock reports something unknown', server => server.report('demo.0.lock', 'JAMMED')],
        ['the data point is deleted', server => server.changeObject('demo.0.lock', null)],
        ['the connection is lost', server => server.disconnect()],
    ])('asks no more once %s, and a yes that still comes does nothing', async (_case, change) => {
        const { server, yes, tap, written, question } = await asked();
        server.holdObject('demo.0.other', { name: 'Other' });
        server.hold('demo.0.other', 'LOCKED');
        await change(server);
        // It is still to be seen while it closes.
        await tap(() => yes.click());
        await pass(1_000);

        expect(question()).toBeUndefined();
        expect(written()).toEqual([]);
        await server.reconnect();
        await pass(1_000);
        expect(written()).toEqual([]);
    });

    it('is told at the command point of its own and believed at its report', async () => {
        const told = withDevice(HOUSE, 'lock', {
            command: { oid: 'demo.0.target', mapping: { locked: [0], unlocked: [1] } },
        });
        const { server, now, tap, written, question } = await operate({
            list: told,
            values: { 'demo.0.lock': 'UNLOCKED', 'demo.0.target': 0 },
            before: it =>
                it.holdObject('demo.0.target', {
                    name: 'Target',
                    type: 'number',
                    states: { 0: 'LOCKED', 1: 'UNLOCKED', 2: 'OPEN' },
                }),
        });
        await tap(now().door);
        expect(written()).toEqual(['target 0']);
        // The command counts for nothing until the lock itself reports.
        expect(now().door?.does).toBe('lock');
        await server.report('demo.0.lock', 'LOCKED');
        expect(now().silent).toEqual([]);
        expect(now().door?.does).toBe('unlock');

        await pass(600);
        await tap(now().door);
        await pass(600);
        await tap(() => question()?.yes.click());
        expect(written()).toEqual(['target 0', 'target 1']);
    });

    it('closes the question by itself once it makes no sense any more', async () => {
        const { server, question } = await asked();
        await server.report('demo.0.lock', 'UNLOCKED');
        await pass(1_000);

        expect(question()).toBeUndefined();
    });

    it('closes the question by itself once nobody vouches for the lock any more', async () => {
        const { server, question } = await asked();
        await server.store(
            withDevice(HOUSE, 'lock', { mapping: { locked: ['LOCKED', 'JAMMED'], unlocked: ['UNLOCKED'] } }),
        );
        await pass(1_000);

        expect(question()).toBeUndefined();
    });

    it('asks no more once the widget has gone', async () => {
        const { server, yes, unmount, written } = await asked();
        unmount();
        act(() => yes.click());
        await pass(1_000);

        expect(written()).toEqual([]);
        expect(server.open).toBe(0);
    });

    it('an action that said „unlock“ does nothing once it is not allowed any more', async () => {
        const { server, now, tap, written, question } = await operate();
        const { door } = now();
        await server.store({ ...HOUSE, unlockAllowed: false });
        await tap(door);

        expect(question()).toBeUndefined();
        expect(written()).toEqual([]);
    });

    it('an action that said „lock“ does not unlock a door that has been locked meanwhile', async () => {
        const { server, now, tap, written, question } = await operate({ values: { 'demo.0.lock': 'UNLOCKED' } });
        const { door } = now();
        expect(door?.does).toBe('lock');
        await server.report('demo.0.lock', 'LOCKED');
        await tap(door);

        expect(question()).toBeUndefined();
        expect(written()).toEqual([]);
    });

    it('a lamp on the data point of the lock switches nothing', async () => {
        const list = withDevice(HOUSE, 'porchlamp', {
            oid: 'demo.0.lock',
            mapping: { on: ['UNLOCKED'], off: ['LOCKED'] },
        });
        const { now, written } = await operate({ list });

        expect(now().room('porch')).toBeUndefined();
        expect(now().device('porchlamp')).toBeUndefined();
        expect(written()).toEqual([]);
    });

    it('unlocks during smoke too: the way out', async () => {
        const { tap, yes, written } = await asked({ values: { 'demo.0.detector': true } });
        await tap(() => yes.click());

        expect(written()).toEqual(['lock UNLOCKED']);
    });

    it('is called locked only when the lock says so, not when it was told', async () => {
        const { server, now, tap, written } = await operate({
            list: { ...HOUSE, unlockAllowed: false },
            values: { 'demo.0.lock': 'UNLOCKED' },
            before: ioBroker => ioBroker.mute('demo.0.lock'),
        });
        await tap(now().door);

        expect(written()).toEqual(['lock LOCKED']);
        expect(now().door).toMatchObject({ does: 'lock', held: 'busy' });

        await server.report('demo.0.lock', 'LOCKED');
        expect(now().door).toBeUndefined();
    });
});

describe('nothing is written that nobody asked for', () => {
    it('not when the house is read, its list changes, or the connection comes back', async () => {
        const { server, unmount, written } = await operate({ values: ON });
        await server.store({ ...HOUSE, unlockAllowed: false });
        await server.disconnect();
        await server.reconnect();
        await server.report('demo.0.detector', true);
        await server.report('demo.0.detector', false);
        await pass(60_000);
        unmount();

        expect(written()).toEqual([]);
        expect(server.open).toBe(0);
    });

    it.each<[string, Partial<HouseScene>]>([
        ['write-protected', { before: server => server.holdObject('demo.0.lantern', { name: 'x', write: false }) }],
        ['without an object', { before: server => server.holdObject('demo.0.lantern', null) }],
        ['set to stay on', { list: withDevice(HOUSE, 'lantern', { staysOn: true }) }],
    ])('a lamp that is %s can not be operated', async (_case, scene) => {
        const { now, tap, written } = await operate({ ...scene, values: { 'demo.0.lantern': true } });

        expect(now().room('galley')).toBeUndefined();
        expect(now().device('lantern')).toBeUndefined();
        expect(now().off('house')).toBeUndefined();
        await tap(now().off('house'));
        expect(written()).toEqual([]);
    });

    it('a lock that is write-protected can not be operated', async () => {
        const { now } = await operate({
            values: { 'demo.0.lock': 'UNLOCKED' },
            before: server => server.holdObject('demo.0.lock', { name: 'x', write: false }),
        });

        expect(now().door).toBeUndefined();
        expect(now().device('lock')).toBeUndefined();
        expect(now().off('house')).toBeUndefined();
    });

    it('a double tap switches once; a later one switches back', async () => {
        const { now, tap, written } = await operate();
        await tap(now().room('galley'));
        await tap(now().room('galley'));
        expect(written()).toEqual(['lantern true']);

        await pass(600);
        await tap(now().room('galley'));
        expect(written()).toEqual(['lantern true', 'lantern false']);
    });

    it('a lamp that has not answered yet is not told again', async () => {
        const { now, tap, written } = await operate({ before: server => server.mute('demo.0.lantern') });
        await tap(now().room('galley'));
        await pass(1_000);

        expect(now().room('galley')?.held).toBe('busy');
        await tap(now().room('galley'));
        expect(written()).toEqual(['lantern true']);
    });

    it('during smoke nothing is switched off or locked; the light can be turned on', async () => {
        const { now, tap, written } = await operate({
            values: { ...ON, 'demo.0.lantern': false, 'demo.0.detector': true },
        });

        expect(now().off('house')?.held).toBe('smoke');
        expect(now().off('lights')?.held).toBe('smoke');
        expect(now().room('library')?.held).toBe('smoke');
        expect(now().door?.held).toBe('smoke');
        for (const action of [now().off('house'), now().off('lights'), now().room('library'), now().door]) {
            await tap(action);
        }
        expect(written()).toEqual([]);

        await tap(now().room('galley'));
        expect(written()).toEqual(['lantern true']);
    });

    it('without a connection nothing is held back for later', async () => {
        const { server, now, tap, written } = await operate({ values: ON });
        await server.disconnect();

        expect(now().off('house')?.held).toBe('connection');
        await tap(now().off('house'));
        await server.reconnect();
        await pass(60_000);
        expect(written()).toEqual([]);
    });
});

describe('a room', () => {
    it('goes out as a whole when one lamp is on, and comes on as a whole', async () => {
        const list: DeviceList = {
            ...HOUSE,
            devices: HOUSE.devices.map(device => (device.kind === 'light' ? { ...device, room: 'library' } : device)),
        };
        const { now, tap, written } = await operate({ list, values: { 'demo.0.reading': 35 } });
        expect(now().room('library')?.does).toBe('off');
        await tap(now().room('library'));
        expect(written()).toEqual(['reading 0']);

        await pass(1_000);
        expect(now().room('library')?.does).toBe('on');
        await tap(now().room('library'));
        // The dimmer comes back to where it was.
        expect(written().slice(1)).toEqual(['lantern true', 'reading 35', 'porchlamp ON']);
        expect(now().undo).toBeUndefined();
    });
});

describe('„Alles aus“', () => {
    it('switches off the lamps that are on, one after the other, and then locks the door', async () => {
        const { now, tap, written } = await operate({ values: { ...ON, 'demo.0.lantern': false } });
        await tap(now().off('house'));

        expect(written()).toEqual(['reading 0', 'porchlamp OFF', 'lock LOCKED']);
        expect(now().off('house')).toBeUndefined();
        expect(now().running).toBe(false);
    });

    it('leaves the door alone when only the lamps are meant', async () => {
        const { now, tap, written } = await operate({ values: ON });
        await tap(now().off('lights'));

        expect(written()).toEqual(['lantern false', 'reading 0', 'porchlamp OFF']);
    });

    it('tells a device that says nothing readable too', async () => {
        const { now, tap, written } = await operate({
            values: { 'demo.0.lantern': undefined, 'demo.0.lock': 'JAMMED' },
        });
        await tap(now().off('house'));

        expect(written()).toEqual(['lantern false', 'lock LOCKED']);
    });

    it('names a device that has not answered by its turn, instead of passing it over', async () => {
        const { now, tap, written } = await operate({
            values: ON,
            before: one => {
                one.silence('demo.0.reading');
                one.silence('demo.0.lock');
            },
        });
        // What has answered is shown without waiting for the others.
        await pass(200);
        await tap(now().off('house'));
        await pass(1_000);

        expect(written()).toEqual(['lantern false', 'porchlamp OFF']);
        expect(now().silent.map(({ device }) => device.id)).toEqual(['reading', 'lock']);
        expect(said()).toBe('2 lights: off. No response: Reading lamp (Library), Lock (Porch)');
    });

    it('does not start on devices alone that have not answered', async () => {
        const { now } = await operate({ before: server => server.silence('demo.0.reading') });
        await pass(200);

        expect(now().off('house')).toBeUndefined();
    });

    it.each<[string, (server: HouseServer) => void]>([
        ['does not react', server => server.mute('demo.0.reading')],
        ['is refused', server => server.refuseWritesOf('demo.0.reading')],
    ])('a lamp that %s is named and holds up nobody', async (_case, before) => {
        const { server, now, tap, written } = await operate({ values: ON, before });
        await tap(now().off('house'));
        await pass(1_000);
        expect(written()).toEqual(['lantern false', 'reading 0', 'porchlamp OFF', 'lock LOCKED']);

        await pass(5_000);
        expect(now().silent.map(({ device }) => device.id)).toEqual(['reading']);
        expect(said()).toBe('2 lights: off. Front door: locked. No response: Reading lamp (Library)');
        // Nobody tries again by himself, but the user can.
        await pass(60_000);
        expect(written()).toHaveLength(4);
        expect(now().off('house')?.held).toBeUndefined();

        await server.report('demo.0.reading', 0);
        expect(now().silent).toEqual([]);
    });

    it('gives a lock the time its motor takes', async () => {
        const { now, tap } = await operate({ values: ON, before: server => server.mute('demo.0.lock') });
        await tap(now().off('house'));
        await pass(15_000);
        expect(now().silent).toEqual([]);

        await pass(6_000);
        expect(now().silent.map(({ device }) => device.id)).toEqual(['lock']);
    });

    it('holds everything else while it runs, also what it does not tell anything', async () => {
        const { now, tap, written } = await operate({
            values: { ...ON, 'demo.0.porchlamp': 'OFF' },
            before: server => server.mute('demo.0.lantern'),
        });
        await tap(now().off('house'));

        expect(written()).toEqual(['lantern false']);
        expect(now().running).toBe(true);
        for (const action of [now().off('house'), now().room('library'), now().room('porch'), now().door]) {
            expect(action?.held).toBe('busy');
            await tap(action);
        }
        expect(written()).toEqual(['lantern false']);
    });
});

describe('while „Alles aus“ runs', () => {
    /** It waits for the first lamp; three devices are still to be told. */
    const started = async (): Promise<Operated> => {
        const operated = await operate({ values: ON, before: server => server.mute('demo.0.lantern') });
        await operated.tap(operated.now().off('house'));
        expect(operated.written()).toEqual(['lantern false']);
        return operated;
    };

    it('smoke ends it: the light stays on and the door stays open', async () => {
        const { server, now, written } = await started();
        await server.report('demo.0.detector', true);
        await pass(60_000);

        expect(written()).toEqual(['lantern false']);
        expect(now().undo).toBeUndefined();
        // Also when it has cleared: nothing goes on by itself.
        await server.report('demo.0.detector', false);
        await pass(60_000);
        expect(written()).toEqual(['lantern false']);
    });

    it('a lost connection ends it, and names who was not told', async () => {
        const { server, now, written } = await started();
        await server.disconnect();
        await pass(1_000);
        await server.reconnect();
        await pass(60_000);

        expect(written()).toEqual(['lantern false']);
        // What was read anew of the lantern is the value it was told.
        expect(now().silent.map(({ device }) => device.id)).toEqual(['reading', 'lock', 'porchlamp']);
    });

    it('a changed list counts at once', async () => {
        const { server, written } = await started();
        await server.store(
            withDevice({ ...HOUSE, devices: HOUSE.devices.filter(({ id }) => id !== 'reading') }, 'porchlamp', {
                staysOn: true,
            }),
        );
        await pass(1_000);

        expect(written()).toEqual(['lantern false', 'lock LOCKED']);
    });

    it('a door locked by hand meanwhile is not told again', async () => {
        const { server, written } = await started();
        await server.report('demo.0.lock', 'LOCKED');
        await pass(1_000);

        expect(written()).toEqual(['lantern false', 'reading 0', 'porchlamp OFF']);
    });

    it('a door unlocked by hand meanwhile is locked in the end', async () => {
        const { server, now, tap, written } = await operate({
            values: { ...ON, 'demo.0.lock': undefined },
            before: ioBroker => ioBroker.mute('demo.0.lantern'),
        });
        await tap(now().off('house'));
        await server.report('demo.0.lock', 'UNLOCKED');
        await pass(1_000);

        expect(written().at(-1)).toBe('lock LOCKED');
    });

    it('it is brought to its end when the widget goes, and then nothing is followed any more', async () => {
        const { server, unmount, written } = await started();
        unmount();
        await pass(5_000);

        expect(written()).toEqual(['lantern false', 'reading 0', 'porchlamp OFF', 'lock LOCKED']);
        expect(server.open).toBe(0);
    });

    it('smoke ends it after the widget has gone too', async () => {
        const { server, unmount, written } = await started();
        unmount();
        await server.report('demo.0.detector', true);
        await pass(5_000);

        expect(written()).toEqual(['lantern false']);
        expect(server.open).toBe(0);
    });
});

describe('undo', () => {
    /** „Alles aus“ is through. */
    const done = async (scene: HouseScene = {}): Promise<Operated> => {
        const operated = await operate({ values: ON, ...scene });
        await operated.tap(operated.now().off('house'));
        await pass(1_000);
        operated.server.writes.splice(0);
        return operated;
    };

    it('brings the lamps back to what they were, and leaves the door locked', async () => {
        const { now, tap, written } = await done();
        await tap(now().undo);
        await pass(60_000);

        expect(written()).toEqual(['lantern true', 'reading 35', 'porchlamp ON']);
        expect(now().undo).toBeUndefined();
        expect(said()).toBe('3 lights: on');
    });

    it('does not turn on a lamp that was off', async () => {
        const { now, tap, written } = await done({ values: { ...ON, 'demo.0.lantern': false } });
        await tap(now().undo);

        expect(written()).toEqual(['reading 35', 'porchlamp ON']);
    });

    it('is not there when no lamp went out: „Alles aus“ can be tapped again', async () => {
        const { now } = await done({
            before: server => ['lantern', 'reading', 'porchlamp'].forEach(one => server.mute(`demo.0.${one}`)),
        });
        await pass(1_000);
        expect(now().undo).toBeDefined();
        await pass(6_000);

        expect(now().undo).toBeUndefined();
        expect(now().off('house')?.held).toBeUndefined();
    });

    it('leaves a lamp alone that did not go out', async () => {
        const { now, tap, written } = await done({ before: server => server.mute('demo.0.reading') });
        await pass(6_000);
        await tap(now().undo);

        expect(written()).toEqual(['lantern true', 'porchlamp ON']);
    });

    it('is not there when only the door was locked', async () => {
        const { now } = await done({ values: { 'demo.0.lock': 'UNLOCKED' } });

        expect(now().undo).toBeUndefined();
    });

    it.each<[string, (server: HouseServer) => Promise<void>]>([
        ['a window opens', server => server.report('demo.0.porthole', 2)],
        ['a lamp comes on', server => server.report('demo.0.lantern', true)],
        ['the door is unlocked', server => server.report('demo.0.lock', 'UNLOCKED')],
        ['there is smoke', server => server.report('demo.0.detector', true)],
        ['the list changes', server => server.store({ ...HOUSE, emergencyNumber: '999' })],
    ])('is gone once %s; one that still comes does nothing', async (_case, change) => {
        const { server, now, tap, written } = await done();
        const { undo } = now();
        expect(undo).toBeDefined();
        await change(server);

        expect(now().undo).toBeUndefined();
        await tap(undo);
        expect(written()).toEqual([]);
    });

    it('outlasts a temperature, the same report again and a lost connection', async () => {
        const { server, now } = await done();
        await server.report('demo.0.sensor', 21.5);
        await server.report('demo.0.lantern', false);
        await server.disconnect();
        expect(now().undo).toBeUndefined();

        await server.reconnect();
        expect(now().undo).toBeDefined();
    });

    it('outlasts a dimmer on its way out and a lock that takes its time', async () => {
        const { server, now } = await done({
            before: ioBroker => {
                ioBroker.mute('demo.0.reading');
                ioBroker.mute('demo.0.lock');
            },
        });
        await server.report('demo.0.reading', 20);
        await server.report('demo.0.reading', 0);
        await server.report('demo.0.lock', 'LOCKED');

        expect(now().undo).toBeDefined();
    });

    it('is not hit by an impatient tap on „Alles aus“, where it stands now', async () => {
        const { now, tap, written } = await operate({
            values: ON,
            before: server => ['lantern', 'reading', 'lock'].forEach(one => server.mute(`demo.0.${one}`)),
        });
        await tap(now().off('house'));
        while (now().running) {
            await pass(100);
        }
        await tap(now().undo);
        expect(written()).not.toContain('lantern true');

        await pass(600);
        await tap(now().undo);
        expect(written()).toContain('lantern true');
    });
});
