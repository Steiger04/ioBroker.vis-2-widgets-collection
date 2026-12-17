/**
 * Watering and stopping (ADR-0147), over an ioBroker whose valves answer, keep silent or refuse. Guard rails: no water
 * without a safe end, on no way, and nothing is called off before the valve has said so.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEMO_HOUSE, mountInHouse, settled, type HouseScene, type HouseServer } from '@/testing/houseScene';
import { DEMO_WEATHER } from '@/testing/houseWeather';
import { speak } from '@/testing/hostLanguage';
import type { DeviceList, ListedDevice } from './deviceList';
import type { BedDevice, WateringStart, WateringStop } from './gardenDevices';
import type { BedSituation } from './gardenSituation';
import { useHouse } from './House';
import { useHouseOperation, type HouseOperation } from './HouseOperation';

beforeEach(() => {
    speak('en');
    vi.useFakeTimers();
});
afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

const MINUTE = 60_000;

/** A Beet whose valve takes the duration as its start and has a switch of its own to stop. */
const bed = (id: string, part: Partial<BedDevice> = {}): BedDevice => ({
    id,
    room: 'yard',
    name: id[0].toUpperCase() + id.slice(1),
    kind: 'bed',
    valve: { oid: `demo.0.${id}.valve`, mapping: { open: [true], closed: [false] } },
    start: {
        form: 'duration',
        oid: `demo.0.${id}.run`,
        duration: { unit: 's', written: 'number' },
        ends: 'confirmed',
    },
    stop: { oid: `demo.0.${id}.halt`, value: true },
    minutes: 15,
    tooLongAfter: 60,
    ...part,
});
const separate = (id: string, part: Partial<BedDevice> = {}): BedDevice =>
    bed(id, {
        start: {
            form: 'separate',
            oid: `demo.0.${id}.run`,
            value: true,
            duration: { oid: `demo.0.${id}.minutes`, unit: 'min', written: 'number' },
            ends: 'confirmed',
        },
        stop: { oid: `demo.0.${id}.halt`, value: true, resetsDuration: true },
        ...part,
    });

const listOf = (...devices: readonly ListedDevice[]): DeviceList => ({
    ...DEMO_HOUSE,
    devices: [...DEMO_HOUSE.devices, ...devices],
});

const pass = async (ms: number): Promise<void> => {
    await act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
};
const said = (): string | null | undefined => document.querySelector('[aria-live="polite"]')?.textContent;

interface Operated {
    server: HouseServer;
    unmount: () => void;
    now: () => HouseOperation;
    water: (...ids: string[]) => Promise<void>;
    stop: (...ids: string[]) => Promise<void>;
    /** The valve of a Beet reports. */
    valve: (id: string, value: ioBroker.StateValue) => Promise<void>;
    written: () => string[];
    /** What the valves are told that they have not reported yet. */
    asked: () => Record<string, string>;
    /** Whose valve is in doubt. */
    silent: () => string[];
}

async function operate(beds: readonly BedDevice[], scene: HouseScene & { open?: string[] } = {}): Promise<Operated> {
    let operation: HouseOperation | undefined;
    let shown: readonly BedSituation[] = [];
    const Content = (): null => {
        operation = useHouseOperation();
        const house = useHouse();
        shown = house.kind === 'list' ? house.situation.garden.beds : [];
        return null;
    };
    const { open = [], ...house } = scene;
    const valves = Object.fromEntries(beds.map(({ id }) => [`demo.0.${id}.valve`, open.includes(id)]));
    const { server, unmount } = await mountInHouse(<Content />, {
        list: listOf(...beds),
        ...house,
        values: { ...valves, ...scene.values },
        before: one => {
            for (const { id } of beds) {
                for (const part of ['run', 'halt', 'minutes']) {
                    one.holdObject(`demo.0.${id}.${part}`, { name: part });
                }
            }
            scene.before?.(one);
        },
    });
    const now = (): HouseOperation => operation as HouseOperation;
    const tap = async (does: 'water' | 'stop', ids: string[]): Promise<void> => {
        await act(async () => {
            now().garden(does, ids)?.run();
            await Promise.resolve();
        });
        await settled();
    };
    return {
        server,
        unmount,
        now,
        water: (...ids) => tap('water', ids),
        stop: (...ids) => tap('stop', ids),
        valve: (id, value) => server.report(`demo.0.${id}.valve`, value),
        written: () => server.writes.map(({ id, value }) => `${id.slice(7)} ${String(value)}`),
        asked: () =>
            Object.fromEntries(
                shown.flatMap(({ device: { id }, status: { kind } }) =>
                    kind === 'opening' ? [[id, 'water']] : kind === 'closing' ? [[id, 'stop']] : [],
                ),
            ),
        silent: () => shown.filter(({ status }) => status.kind === 'unclear').map(({ device: { id } }) => id),
    };
}

describe('no water without a safe end', () => {
    it.each<[string, (start: WateringStart) => WateringStart]>([
        ['the duration as the value', start => start],
        ['a duration of its own', () => separate('herbs').start!],
        ['opening alone', () => ({ form: 'open', oid: 'demo.0.herbs.run', value: true })],
    ])('does not start: %s', async (_form, change) => {
        const { ends: _ends, ...start } = change(bed('herbs').start!);
        const { now, water, stop, written } = await operate([bed('herbs', { start: start as WateringStart })]);
        expect(now().garden('water', ['herbs'])).toBeUndefined();
        await water('herbs');
        await pass(MINUTE);
        expect(written()).toEqual([]);

        await stop('herbs');
        expect(written()).toEqual(['herbs.halt true']);
    });

    it('does not start what lost its safe end while the devices were told one after the other', async () => {
        const beds = [bed('herbs'), bed('salad')];
        const { server, water, written } = await operate(beds);
        await water('herbs', 'salad');
        expect(written()).toEqual(['herbs.run 900']);
        const { ends: _ends, ...start } = beds[1].start!;
        await server.store(listOf(beds[0], bed('salad', { start: start as WateringStart })));
        await pass(5_000);
        expect(written()).toEqual(['herbs.run 900']);
        expect(said()).toContain('Not started: Salad');
    });

    it('does not start a valve nobody can read', async () => {
        const { now } = await operate([bed('herbs')], { values: { 'demo.0.herbs.valve': 'stuck' } });
        expect(now().garden('water', ['herbs'])).toBeUndefined();
        expect(now().garden('stop', ['herbs'])).toBeDefined();
    });
});

describe('rain and the winter break', () => {
    const WEATHER = DEMO_WEATHER.condition!.oid;
    const BARRED: [string, Pick<HouseScene, 'list' | 'values'>][] = [
        ['rain', { list: { ...listOf(bed('herbs')), weather: DEMO_WEATHER }, values: { [WEATHER]: 'rain' } }],
        ['the winter break', { list: { ...listOf(bed('herbs')), winterBreak: true } }],
    ];

    it.each(BARRED)('let nothing be watered: %s', async (_what, scene) => {
        const { now, water, written } = await operate([bed('herbs')], scene);
        expect(now().garden('water', ['herbs'])).toBeUndefined();
        await water('herbs');
        await pass(MINUTE);
        expect(written()).toEqual([]);
    });

    it.each(BARRED)('let the water be stopped all the same: %s', async (_what, scene) => {
        const { stop, valve, written } = await operate([bed('herbs')], { ...scene, open: ['herbs'] });
        await stop('herbs');
        expect(written()).toEqual(['herbs.halt true']);
        await valve('herbs', false);
        expect(said()).toBe('Water is off: Herbs');
    });

    it('is asked for once more right before each write', async () => {
        const beds = [bed('herbs'), bed('salad'), bed('roses')];
        const { server, water, written } = await operate(beds, {
            list: { ...listOf(...beds), weather: DEMO_WEATHER },
            values: { [WEATHER]: 'clouds' },
        });
        await water('herbs', 'salad', 'roses');
        expect(written()).toEqual(['herbs.run 900']);
        await server.report(WEATHER, 'rain');
        await pass(5_000);
        expect(written()).toEqual(['herbs.run 900']);
        expect(said()).toContain('Not started: Salad, Roses');
    });

    it('lets it be watered again once the rain is over, and in any other weather', async () => {
        const { server, now } = await operate([bed('herbs')], BARRED[0][1]);
        for (const weather of ['clear', 'clouds', 'snow', 'hail', 'something else', null]) {
            await server.report(WEATHER, weather);
            expect(now().garden('water', ['herbs'])).toBeDefined();
        }
    });

    it('holds nothing up where the weather does not answer', async () => {
        const { now } = await operate([bed('herbs')], {
            ...BARRED[0][1],
            before: server => server.silence(WEATHER),
        });
        expect(now().garden('water', ['herbs'])).toMatchObject({ ids: ['herbs'] });
        expect(now().garden('water', ['herbs'])?.held).toBeUndefined();
    });

    it('never comes from frost or the time of the year', async () => {
        vi.setSystemTime(new Date('2026-01-15T12:00:00Z'));
        const { now } = await operate([bed('herbs')], {
            list: { ...listOf(bed('herbs')), weather: DEMO_WEATHER },
            values: { [WEATHER]: 'snow', [DEMO_WEATHER.outdoorTemperature!]: -12, [DEMO_WEATHER.snowDepth!]: 30 },
        });
        expect(now().garden('water', ['herbs'])).toBeDefined();
    });
});

describe('watering', () => {
    it('is on its way until the valve says it is open', async () => {
        const { water, valve, asked, written } = await operate([bed('herbs')]);
        await water('herbs');
        expect(asked()).toEqual({ herbs: 'water' });
        await pass(90_000);
        expect(asked()).toEqual({ herbs: 'water' });
        await valve('herbs', true);
        expect(asked()).toEqual({});
        expect(said()).toBe('Water is running: Herbs');
        expect(written()).toEqual(['herbs.run 900']);
    });

    it('writes a duration of its own before, and does not wait for the device to confirm it', async () => {
        const { water, written } = await operate([separate('herbs')], {
            before: server => server.mute('demo.0.herbs.minutes'),
        });
        await water('herbs');
        expect(written()).toEqual(['herbs.minutes 15']);
        await pass(400);
        expect(written()).toEqual(['herbs.minutes 15', 'herbs.run true']);
    });

    it.each<[string, (server: HouseServer) => void]>([
        ['is refused', server => server.refuseWritesOf('demo.0.herbs.minutes')],
        ['gets no answer', server => server.silenceWrites()],
    ])('does not start when the duration %s', async (_how, before) => {
        const { water, written, asked, silent } = await operate([separate('herbs')], { before });
        await water('herbs');
        await pass(10_000);
        expect(written()).toEqual(['herbs.minutes 15']);
        expect(asked()).toEqual({});
        expect(silent()).toEqual([]);
        expect(said()).toBe('Not started: Herbs');
    });

    it('tells one Beet after the other, and names the one that does not answer', async () => {
        const { water, valve, written, silent } = await operate([bed('herbs'), bed('salad'), bed('roses')]);
        await water('herbs', 'salad', 'roses');
        expect(written()).toEqual(['herbs.run 900']);
        await pass(1_000);
        expect(written()).toEqual(['herbs.run 900', 'salad.run 900', 'roses.run 900']);
        await valve('herbs', true);
        await valve('roses', true);
        await pass(1_000);
        expect(said()).toBe('Water is running: Herbs, Roses');
        await pass(2 * MINUTE);
        expect(silent()).toEqual(['salad']);
        expect(said()).toBe('Salad: valve does not answer. The water may still be running.');
    });

    it('counts a tap once, and the second of a double tap is none', async () => {
        const { now, water, stop, written } = await operate([bed('herbs')]);
        await water('herbs');
        await water('herbs');
        await stop('herbs');
        expect(written()).toEqual(['herbs.run 900']);
        expect(now().garden('water', ['herbs'])?.held).toBe('busy');
        await pass(600);
        await water('herbs');
        expect(written()).toEqual(['herbs.run 900']);
    });

    it('is stopped at once when the user wants it, also what has not been told yet', async () => {
        const { water, stop, written } = await operate(['salad', 'herbs', 'roses'].map(id => separate(id)));
        await water('salad', 'herbs', 'roses');
        await pass(700);
        // The duration of the second is out, it has not been opened.
        expect(written().at(-1)).toBe('herbs.minutes 15');
        await stop('roses');
        await pass(5_000);
        expect(written().filter(one => one.includes('run'))).toEqual(['salad.run true']);
        expect(written().at(-1)).toBe('roses.halt true');
    });

    it('does nothing without a connection', async () => {
        const { now, server, water, stop, written } = await operate([bed('herbs')]);
        await server.disconnect();
        expect(now().garden('water', ['herbs'])?.held).toBe('connection');
        expect(now().garden('stop', ['herbs'])?.held).toBe('connection');
        await water('herbs');
        await stop('herbs');
        expect(written()).toEqual([]);
    });

    it('is no way to a write-protected valve', async () => {
        const { now } = await operate([bed('herbs')], {
            before: server => {
                server.holdObject('demo.0.herbs.run', { write: false });
                server.holdObject('demo.0.herbs.halt', { write: false });
            },
        });
        expect(now().garden('water', ['herbs'])).toBeUndefined();
        expect(now().garden('stop', ['herbs'])).toBeUndefined();
    });

    it('is not held up by what the house does, nor by smoke', async () => {
        const { now, water, stop, written } = await operate([bed('herbs')], { values: { 'demo.0.detector': true } });
        expect(now().garden('water', ['herbs'])).toBeDefined();
        await water('herbs');
        await pass(600);
        await stop('herbs');
        expect(written()).toEqual(['herbs.run 900', 'herbs.halt true']);
    });

    it('is brought to its end when the widget goes', async () => {
        const { server, water, written, unmount } = await operate([separate('herbs'), bed('salad')]);
        await water('herbs', 'salad');
        unmount();
        await pass(5_000);
        expect(written()).toEqual(['herbs.minutes 15', 'herbs.run true', 'salad.run 900']);
        expect(server.open).toBe(0);
        expect(vi.getTimerCount()).toBe(0);
    });
});

describe('a start nobody answers', () => {
    it('leaves it open whether water runs, until the valve says something new', async () => {
        const { water, valve, silent } = await operate([bed('herbs')]);
        await water('herbs');
        await pass(2 * MINUTE + 1_000);
        expect(silent()).toEqual(['herbs']);
        await valve('herbs', false);
        expect(silent()).toEqual([]);
    });

    it('is none of it where the valve said meanwhile that it is closed', async () => {
        const { water, valve, silent } = await operate([bed('herbs')]);
        await water('herbs');
        await pass(MINUTE);
        await valve('herbs', false);
        await pass(MINUTE + 1_000);
        expect(silent()).toEqual([]);
        expect(said()).toBe('Not started: Herbs');
    });
});

describe('stopping', () => {
    it('is done once the valve says it is closed, not when it was told', async () => {
        const { stop, valve, asked, silent } = await operate([bed('herbs')], { open: ['herbs'] });
        await stop('herbs');
        await pass(90_000);
        expect(asked()).toEqual({ herbs: 'stop' });
        expect(said()).toBe('');
        await valve('herbs', false);
        expect(asked()).toEqual({});
        expect(silent()).toEqual([]);
        expect(said()).toBe('Water is off: Herbs');
    });

    it('names a valve that does not answer, takes its late report, and can be told again', async () => {
        const { stop, valve, silent, written } = await operate([bed('herbs')], { open: ['herbs'] });
        await stop('herbs');
        await pass(2 * MINUTE + 1_000);
        expect(silent()).toEqual(['herbs']);
        expect(said()).toBe('Herbs: valve does not answer. The water may still be running.');

        // That it is open still is no answer.
        await valve('herbs', true);
        expect(silent()).toEqual(['herbs']);

        await stop('herbs');
        expect(written()).toEqual(['herbs.halt true', 'herbs.halt true']);
        await pass(2 * MINUTE + 1_000);
        await valve('herbs', false);
        expect(silent()).toEqual([]);
    });

    it('is not answered by what ioBroker still holds once the connection is back', async () => {
        const { server, water, stop, valve, asked } = await operate([bed('herbs')]);
        await water('herbs');
        await pass(1_000);
        await stop('herbs');
        await server.disconnect();
        await server.reconnect();
        expect(asked()).toEqual({ herbs: 'stop' });
        await valve('herbs', false);
        expect(asked()).toEqual({});
    });

    it('waits for the valve where ioBroker itself does not answer', async () => {
        const { stop, asked, silent } = await operate([bed('herbs')], {
            open: ['herbs'],
            before: server => server.silenceWrites(),
        });
        await stop('herbs');
        await pass(MINUTE);
        expect(asked()).toEqual({ herbs: 'stop' });
        await pass(MINUTE + 1_000);
        expect(silent()).toEqual(['herbs']);
    });

    it('keeps naming it when another Beet is operated', async () => {
        const { stop, water, silent } = await operate([bed('herbs'), bed('salad')], { open: ['herbs'] });
        await stop('herbs');
        await pass(2 * MINUTE + 1_000);
        await water('salad');
        expect(silent()).toEqual(['herbs']);
    });

    it.each<[string, (server: HouseServer) => void]>([
        ['refuses', server => server.refuseWritesOf('demo.0.herbs.halt')],
        ['refuses the duration before', server => server.refuseWritesOf('demo.0.herbs.minutes')],
    ])('is in doubt when ioBroker %s', async (_how, before) => {
        const { stop, silent } = await operate([separate('herbs')], { open: ['herbs'], before });
        await stop('herbs');
        await pass(1_000);
        expect(silent()).toEqual(['herbs']);
    });

    it('sets a duration that would stay to 0 before', async () => {
        const { stop, written } = await operate([separate('herbs')], { open: ['herbs'] });
        await stop('herbs');
        await pass(1_000);
        expect(written()).toEqual(['herbs.minutes 0', 'herbs.halt true']);
    });

    it('does not stop what would open again after its duration', async () => {
        const { stop, written } = await operate([separate('herbs')], {
            open: ['herbs'],
            before: server => server.refuseWritesOf('demo.0.herbs.minutes'),
        });
        await stop('herbs');
        await pass(1_000);
        expect(written()).toEqual(['herbs.minutes 0']);
    });

    describe('where the duration that would stay has not answered yet', () => {
        const MINUTES = 'demo.0.herbs.minutes';
        const late = { open: ['herbs'], before: (server: HouseServer) => server.silence(MINUTES) };

        it('waits for it and then sends both', async () => {
            const { server, stop, written, asked } = await operate([separate('herbs')], late);
            await stop('herbs');
            await pass(3_000);
            expect(written()).toEqual([]);
            expect(asked()).toEqual({ herbs: 'stop' });
            await server.changeObject(MINUTES, { type: 'number' });
            await server.report(MINUTES, 15);
            await pass(1_000);
            expect(written()).toEqual(['herbs.minutes 0', 'herbs.halt true']);
        });

        it('stops the others meanwhile', async () => {
            const { stop, written } = await operate([separate('herbs'), bed('salad')], {
                ...late,
                open: ['herbs', 'salad'],
            });
            await stop('herbs', 'salad');
            await pass(1_000);
            expect(written()).toEqual(['salad.halt true']);
        });

        it('sends nothing and is in doubt when it never answers', async () => {
            const { now, stop, written, silent } = await operate([separate('herbs')], late);
            await stop('herbs');
            await pass(13_000);
            expect(written()).toEqual([]);
            expect(silent()).toEqual(['herbs']);
            expect(said()).toBe('Herbs: valve does not answer. The water may still be running.');
            expect(now().garden('stop', ['herbs'])).toBeUndefined();
        });
    });

    it('does not offer to stop what would open again after its duration', async () => {
        const { now, stop, written } = await operate([separate('herbs')], {
            open: ['herbs'],
            before: server => server.holdObject('demo.0.herbs.minutes', { write: false }),
        });
        expect(now().garden('stop', ['herbs'])).toBeUndefined();
        await stop('herbs');
        await pass(MINUTE);
        expect(written()).toEqual([]);
    });

    it('is also there for water a schedule has started', async () => {
        const { valve, stop, written } = await operate([bed('herbs')]);
        await valve('herbs', true);
        await stop('herbs');
        expect(written()).toEqual(['herbs.halt true']);
    });

    describe('every Beet of a device with one command', () => {
        const all: WateringStop = { oid: 'demo.0.device.halt', value: true, stopsAll: true };
        const before = (server: HouseServer): void => server.holdObject(all.oid, {});
        const beds = ['herbs', 'salad', 'roses'].map(id => bed(id, { stop: all }));

        it('writes it once and waits for all of them', async () => {
            const { stop, valve, written, asked, silent } = await operate(beds, { open: ['herbs', 'salad'], before });
            await stop('herbs');
            await pass(1_000);
            expect(written()).toEqual(['device.halt true']);
            expect(asked()).toEqual({ herbs: 'stop', salad: 'stop' });
            await valve('herbs', false);
            await valve('salad', false);
            expect(asked()).toEqual({});
            expect(silent()).toEqual([]);
            expect(said()).toBe('Water is off: Herbs, Salad');
        });
    });
});

describe('the rest of the house', () => {
    it('touches no valve with „all off“, a tap on the room or on a lamp that is none', async () => {
        const valveLamp: ListedDevice = {
            id: 'socket',
            room: 'library',
            name: 'Socket',
            kind: 'light',
            oid: 'demo.0.herbs.switch',
            mapping: { on: [true], off: [false] },
        };
        const onSwitch = bed('herbs', {
            valve: { oid: 'demo.0.herbs.switch', mapping: { open: [true], closed: [false] } },
            start: { form: 'open', oid: 'demo.0.herbs.switch', value: true, ends: 'confirmed' },
            stop: { oid: 'demo.0.herbs.switch', value: false },
        });
        const { now, written } = await operate([onSwitch], {
            list: listOf(onSwitch, valveLamp),
            values: { 'demo.0.herbs.switch': true, 'demo.0.lantern': true },
        });
        expect(now().device('socket')).toBeUndefined();
        expect(now().room('library')?.does).toBe('on');
        await act(async () => {
            now().off('house')?.run();
            await Promise.resolve();
        });
        await pass(10_000);
        expect(written()).toEqual(['lantern false']);
    });
});

describe('a device that waters one Beet after the other', () => {
    /** A Beet of which its adapter says that it is in the queue, and that takes both commands at one data point. */
    const queued = (id: string): BedDevice =>
        bed(id, {
            start: {
                form: 'duration',
                oid: `demo.0.${id}.run`,
                duration: { unit: 'min', written: 'text' },
                ends: 'adapter',
            },
            stop: { oid: `demo.0.${id}.run`, value: '0' },
            queue: { oid: `demo.0.${id}.queue`, mapping: { waiting: ['wait'] } },
        });
    const NOT_QUEUED = { 'demo.0.herbs.queue': 'off', 'demo.0.salad.queue': 'off' };

    it('raises no alarm for the one that waits, and says so', async () => {
        const { server, water, valve, asked, silent } = await operate([queued('herbs'), queued('salad')], {
            values: NOT_QUEUED,
        });
        await water('herbs', 'salad');
        await server.report('demo.0.herbs.queue', 'wait');
        await valve('herbs', true);
        await pass(5_000);
        await server.report('demo.0.salad.queue', 'wait');
        expect(silent()).toEqual([]);
        await pass(2 * MINUTE);
        expect([asked(), silent()]).toEqual([{}, []]);
        expect(said()).toBe('Waiting for water: Salad');
    });

    it('says that the water runs where its turn comes soon', async () => {
        const { server, water, valve } = await operate([queued('herbs')], { values: NOT_QUEUED });
        await water('herbs');
        await server.report('demo.0.herbs.queue', 'wait');
        await pass(MINUTE);
        await valve('herbs', true);
        expect(said()).toBe('Water is running: Herbs');
    });

    it('still raises the alarm where nothing answers', async () => {
        const { water, silent } = await operate([queued('herbs')], { values: NOT_QUEUED });
        await water('herbs');
        await pass(2 * MINUTE);
        expect(silent()).toEqual(['herbs']);
    });

    it('takes the doubt back once it says that it waits', async () => {
        const { server, water, silent } = await operate([queued('herbs')], { values: NOT_QUEUED });
        await water('herbs');
        await pass(2 * MINUTE);
        await server.report('demo.0.herbs.queue', 'wait');
        expect(silent()).toEqual([]);
    });

    it('is not told to water again, but can be stopped, and is not called off as long as it waits', async () => {
        const { server, now, stop, silent, written } = await operate([queued('herbs')], {
            values: { 'demo.0.herbs.queue': 'wait' },
        });
        expect(now().garden('water', ['herbs'])).toBeUndefined();
        await stop('herbs');
        expect(written()).toEqual(['herbs.run 0']);
        await server.report('demo.0.herbs.run', '00:00');
        await pass(MINUTE);
        expect(said()).not.toContain('off');
        await pass(MINUTE);
        expect(silent()).toEqual([]);
        expect(said()).toBe('Still in the queue: Herbs');
    });

    it('is off once it has left the queue without its valve having opened', async () => {
        const { server, stop } = await operate([queued('herbs')], { values: { 'demo.0.herbs.queue': 'wait' } });
        await stop('herbs');
        await server.report('demo.0.herbs.queue', 'off');
        expect(said()).toBe('Water is off: Herbs');
    });
});
