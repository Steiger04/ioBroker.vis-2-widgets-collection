/**
 * The water in the widget „Garten“ as a visitor sees, hears and operates it. Guard rails: nothing starts water without a
 * safe end, on no way; „off“ stands there only once the valve has said so; how long it runs only where the device does.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
    DEMO_HOUSE,
    DEMO_SINCE,
    mountHouseWidget,
    settled,
    type HouseServer,
    type MountedHouseWidget,
} from '@/testing/houseScene';
import { DEMO_WEATHER } from '@/testing/houseWeather';
import { speak } from '@/testing/hostLanguage';
import type { DeviceList } from '@/widgets/families/house/shared/deviceList';
import type { BedDevice } from '@/widgets/families/house/shared/gardenDevices';

import HouseGardenCollectionWidget from './HouseGardenCollectionWidget';

const MINUTE = 60_000;
const VOLL = { width: 632, height: 552 };
const TILE = { width: 168, height: 168 };
/** The clock of the scene: an hour after everything changed last. */
const NOW = DEMO_SINCE + 60 * MINUTE;

beforeEach(() => {
    speak('en');
    vi.useFakeTimers({ now: NOW });
});
afterEach(() => vi.useRealTimers());

/** A bed that can be watered and stopped. */
const bed = (id: string, part: Partial<BedDevice> = {}): BedDevice => ({
    id,
    room: 'yard',
    name: id[0].toUpperCase() + id.slice(1),
    kind: 'bed',
    moisture: { oid: `demo.0.${id}.soil` },
    valve: { oid: `demo.0.${id}.valve`, mapping: { open: [true], closed: [false] } },
    start: {
        form: 'duration',
        oid: `demo.0.${id}.run`,
        duration: { unit: 'min', written: 'number' },
        ends: 'confirmed',
    },
    stop: { oid: `demo.0.${id}.halt`, value: true },
    remaining: { oid: `demo.0.${id}.left`, form: 'min' },
    minutes: 15,
    tooLongAfter: 90,
    ...part,
});
const { ends: _ends, ...ENDLESS } = bed('herbs').start!;
const unsafe = (id: string): BedDevice => ({
    ...bed(id),
    start: { ...ENDLESS, oid: `demo.0.${id}.run` },
});

/** What a bed reports: the moisture of its soil, its valve and how long it still runs. */
interface Reported {
    readonly soil?: number;
    readonly valve?: ioBroker.StateValue;
    readonly left?: ioBroker.StateValue;
}

interface Shown extends MountedHouseWidget {
    heard: () => (string | null)[];
    plates: () => string[];
    text: () => string;
    /** The tile as it is read aloud: what it says in full. */
    tileLabel: () => string | null | undefined;
    /** The button of the widget; none where there is nothing to operate. */
    main: () => HTMLElement | null;
    tap: (one: Element | null) => Promise<void>;
    bedOf: (id: string) => HTMLElement;
    pass: (ms: number) => Promise<void>;
    written: () => string[];
}

async function show(
    beds: readonly (readonly [BedDevice, Reported?])[],
    {
        box = VOLL,
        before,
        winterBreak,
        weather = 'clear',
        location,
    }: {
        box?: typeof VOLL;
        before?: (server: HouseServer) => void;
        winterBreak?: DeviceList['winterBreak'];
        weather?: string;
        /** Without one there is no season. */
        location?: { readonly latitude: number; readonly longitude: number };
    } = {},
): Promise<Shown> {
    const mounted = await mountHouseWidget(HouseGardenCollectionWidget, {
        box,
        location,
        list: { ...DEMO_HOUSE, devices: beds.map(([device]) => device), weather: DEMO_WEATHER, winterBreak },
        values: {
            [DEMO_WEATHER.condition!.oid]: weather,
            ...Object.fromEntries(
                beds.flatMap(([{ id }, { soil = 42, valve = false, left = 0 } = {}]) => [
                    [`demo.0.${id}.soil`, soil],
                    [`demo.0.${id}.valve`, valve],
                    [`demo.0.${id}.left`, left],
                ]),
            ),
        },
        before: server => {
            for (const [{ id }] of beds) {
                server.holdObject(`demo.0.${id}.soil`, { type: 'number', unit: '%' });
                server.holdObject(`demo.0.${id}.run`, { type: 'number' });
                server.holdObject(`demo.0.${id}.halt`, { type: 'boolean' });
            }
            before?.(server);
        },
    });
    const { container, server } = mounted;
    // Right after what it does has changed nothing takes a tap.
    await act(async () => void (await vi.advanceTimersByTimeAsync(600)));
    return {
        ...mounted,
        heard: () => [...container.querySelectorAll('[data-garden-bed]')].map(one => one.getAttribute('aria-label')),
        plates: () => [...container.querySelectorAll('[data-garden-plate]')].map(one => one.textContent ?? ''),
        text: () => container.textContent ?? '',
        tileLabel: () => container.querySelector('button[aria-haspopup="dialog"]')?.getAttribute('aria-label'),
        main: () => container.querySelector('[data-house-action]'),
        tap: async one => {
            act(() => void one?.dispatchEvent(new MouseEvent('click', { bubbles: true })));
            await settled();
        },
        bedOf: id => container.querySelector<HTMLElement>(`[data-garden-bed="${id}"]`)!,
        pass: async ms => {
            await act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
        },
        written: () => server.writes.map(({ id, value }) => `${id.slice(7)} ${String(value)}`),
    };
}
const counter = (container: HTMLElement, topic: string): HTMLElement =>
    container.querySelector<HTMLElement>(`[data-house-counter="${topic}"] button`)!;

describe('the water of the beds', () => {
    it('runs as long as the device says, whoever started it, and is off when the valve says so', async () => {
        const { heard, text, plates, tap, container } = await show([
            [bed('tomatoes'), { valve: true, left: 12 }],
            [bed('herbs'), { valve: false }],
        ]);
        expect(heard()[0]).toContain('Tomatoes: soil moisture 42%, moist enough, water running, 12 min left');
        expect(heard()[1]).toContain('Herbs: soil moisture 42%, moist enough, water off');
        expect(text()).toContain('Watering: Tomatoes');
        expect(text()).toContain('12 min left');
        expect(container.querySelectorAll('[data-garden-water="running"]')).toHaveLength(1);

        await tap(counter(container, 'water'));
        expect(plates()).toEqual(['12 min left', 'off']);
    });

    it.each([['-'], [''], ['null'], [0]])('says since when it runs where the device reports %j', async left => {
        const { text, heard } = await show([[bed('tomatoes'), { valve: true, left }]]);
        const at = new Date(DEMO_SINCE).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' });
        expect(heard()[0]).toContain(`water running since ${at}`);
        expect(text()).toContain(`Running since ${at}`);
        expect(text()).not.toContain('min left');
    });

    it('says no moment that is still to come', async () => {
        const { text } = await show([[bed('tomatoes'), { valve: true }]], {
            before: server => server.hold('demo.0.tomatoes.valve', true, { lc: NOW + 60 * MINUTE }),
        });
        expect(text()).toContain('Water running');
        expect(text()).not.toContain('Running since');
    });

    it('says „off“ beside soil that is moist enough only when every valve is closed', async () => {
        const off = await show([[bed('tomatoes')], [bed('herbs')]]);
        expect(off.text()).toContain('Soil moist enough · Water off');
        expect(off.text()).toContain('All is well');

        const silent = await show([[bed('tomatoes')], [bed('herbs'), { valve: 'stuck' }]]);
        expect(silent.text()).not.toContain('Water off');
        expect(silent.text()).not.toContain('All is well');
        expect(silent.text()).toContain('Valve not readable: Herbs');
    });

    it('leaves a dry bed dry while it is watered', async () => {
        const { heard, text } = await show([[bed('herbs'), { soil: 9, valve: true, left: 5 }]]);
        expect(heard()[0]).toContain('soil moisture 9%, dry, water running, 5 min left');
        expect(text()).toContain('1 dry');
    });

    describe('in the queue of their adapter', () => {
        const queued = (id: string): BedDevice =>
            bed(id, { queue: { oid: `demo.0.${id}.queue`, mapping: { waiting: ['wait'] } } });
        const waits = (server: HouseServer): void => {
            server.holdObject('demo.0.herbs.queue', { type: 'string' });
            server.hold('demo.0.herbs.queue', 'wait');
        };

        it('wait, neither off nor in trouble, and no water is drawn', async () => {
            const { heard, text, plates, main, tap, container } = await show([[queued('herbs')], [bed('salad')]], {
                before: waits,
            });
            expect(heard()[0]).toContain('Herbs: soil moisture 42%, moist enough, waiting for water');
            expect(text()).toContain('Waiting for water: Herbs');
            expect(text()).not.toContain('Water off');
            expect(text()).not.toContain('unclear');
            expect(
                container.querySelector('[data-garden-water="waiting"] path + path, [data-garden-water="waiting"] g'),
            ).toBeNull();
            expect(main()?.textContent).toBe('Stop the water');
            await tap(counter(container, 'water'));
            expect(plates()).toEqual(['waiting', 'off']);
        });

        it('are stopped by a tap', async () => {
            const { bedOf, tap, written } = await show([[queued('herbs')]], { before: waits });
            await tap(bedOf('herbs'));
            expect(written()).toEqual(['herbs.halt true']);
        });

        it('say so in the tile', async () => {
            const { text } = await show([[queued('herbs')]], { box: TILE, before: waits });
            expect(text()).toContain('Waiting');
        });
    });

    it('says in the tile how long it runs', async () => {
        const { text } = await show([[bed('herbs'), { valve: true, left: 5 }]], { box: TILE });
        expect(text()).toContain('5 min');
        expect(text()).toContain('Watering: Herbs');
    });
});

describe('a tap on a bed', () => {
    it('waters it, and stops the water', async () => {
        const { tap, bedOf, written, server, heard, pass } = await show([[bed('herbs')]]);
        expect(heard()[0]).toMatch(/water off\. Water for 15 min$/);
        await tap(bedOf('herbs'));
        expect(written()).toEqual(['herbs.run 15']);
        expect(heard()[0]).toContain('valve opening');

        await server.report('demo.0.herbs.valve', true);
        await pass(1_000);
        expect(heard()[0]).toMatch(/water running.*\. Stop the water$/);
        await tap(bedOf('herbs'));
        expect(written()).toEqual(['herbs.run 15', 'herbs.halt true']);
        expect(heard()[0]).toContain('valve closing');
        expect(heard()[0]).not.toContain('off');
        await server.report('demo.0.herbs.valve', false);
        expect(heard()[0]).toContain('water off');
    });

    it('is a button of the keyboard', async () => {
        const { bedOf, written } = await show([[bed('herbs')]]);
        const one = bedOf('herbs');
        expect(one.getAttribute('role')).toBe('button');
        expect(one.tabIndex).toBe(0);
        act(() => void one.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
        await settled();
        expect(written()).toEqual(['herbs.run 15']);
    });

    it('waters nothing without a safe end, and still stops', async () => {
        const { tap, bedOf, written, server, pass } = await show([[unsafe('herbs')]]);
        expect(bedOf('herbs').getAttribute('role')).toBe('img');
        await tap(bedOf('herbs'));
        expect(written()).toEqual([]);

        await server.report('demo.0.herbs.valve', true);
        await pass(1_000);
        await tap(bedOf('herbs'));
        expect(written()).toEqual(['herbs.halt true']);
    });

    it('says before that it stops every bed of the device', async () => {
        const stop = { oid: 'demo.0.device.halt', value: true, stopsAll: true } as const;
        const { heard, text, tap, bedOf, server, written } = await show(
            [
                [bed('herbs', { stop }), { valve: true }],
                [bed('roses', { stop }), { valve: true }],
            ],
            { before: one => one.holdObject(stop.oid, {}) },
        );
        expect(heard()[0]).toMatch(/Stop the water in all beds of the device$/);
        expect(text()).toContain('Stopping closes all beds of the device: Herbs, Roses');
        await tap(bedOf('herbs'));
        await server.report('demo.0.herbs.valve', false);
        await server.report('demo.0.roses.valve', false);
        expect(written()).toEqual(['device.halt true']);
        expect(text()).toContain('Water off');
        expect(text()).not.toContain('Valve unclear');
    });

    it('stops nothing that would open again, and says what is left to do', async () => {
        const herbs = bed('herbs', {
            start: {
                form: 'separate',
                oid: 'demo.0.herbs.run',
                value: 1,
                duration: { oid: 'demo.0.herbs.minutes', unit: 'min', written: 'number' },
                ends: 'confirmed',
            },
            stop: { oid: 'demo.0.herbs.halt', value: true, resetsDuration: true },
        });
        const NOTE = 'No way to stop this from here: Herbs. Close the valve at the device or in its app.';
        const { main, bedOf, text, server, tap, pass, written } = await show([[herbs, { valve: true }]], {
            before: one => one.holdObject('demo.0.herbs.minutes', { type: 'number', write: false }),
        });
        expect(main()).toBeNull();
        expect(text()).toContain(NOTE);
        await tap(bedOf('herbs'));
        await pass(MINUTE);
        expect(written()).toEqual([]);
        await server.report('demo.0.herbs.valve', false);
        expect(text()).not.toContain(NOTE);
    });

    it('only shows a valve that is write-protected', async () => {
        const { bedOf } = await show([[bed('herbs'), { valve: true }]], {
            before: server => server.holdObject('demo.0.herbs.halt', { type: 'boolean', write: false }),
        });
        expect(bedOf('herbs').getAttribute('role')).toBe('img');
    });

    it('does nothing without a connection', async () => {
        const { tap, bedOf, server, written, main } = await show([[bed('herbs')]]);
        await server.disconnect();
        await tap(bedOf('herbs'));
        await tap(main());
        expect(written()).toEqual([]);
    });

    it('stops the water after a lost connection as soon as its valve has answered, whatever the soil does', async () => {
        const { main, tap, server, written, pass } = await show([[bed('herbs'), { valve: true }]]);
        server.silence('demo.0.herbs.soil');
        await server.disconnect();
        await server.reconnect();
        await pass(1_000);
        await tap(main());
        expect(written()).toEqual(['herbs.halt true']);
    });

    it.each([
        ['winter', Date.UTC(2026, 0, 15, 12)],
        ['spring', Date.UTC(2026, 3, 10, 12)],
        ['summer', Date.UTC(2026, 6, 15, 12)],
        ['autumn', Date.UTC(2026, 9, 10, 12)],
    ])('shows water that runs in %s, whatever grows in the bed', async (season, now) => {
        vi.setSystemTime(now);
        const { container } = await show([[bed('herbs'), { valve: true, left: 5 }]], {
            location: { latitude: 51, longitude: 10 },
        });
        expect(container.querySelector('[data-house-season]')?.getAttribute('data-house-season')).toBe(season);
        expect(container.querySelector('[data-garden-water="running"]')).not.toBeNull();
    });

    it('shows no water without a connection: nobody knows whether it still runs', async () => {
        const { container, server, heard } = await show([[bed('herbs'), { valve: true, left: 5 }]]);
        expect(container.querySelector('[data-garden-water="running"]')).not.toBeNull();
        await server.disconnect();
        expect(container.querySelector('[data-garden-water="running"]')).toBeNull();
        expect(heard()[0]).not.toContain('water');
    });
});

describe('a valve that does not answer', () => {
    it('is closing for two minutes, then unclear, never off, and can be closed again', async () => {
        const { tap, bedOf, pass, text, plates, heard, main, written, server, container } = await show([
            [bed('tomatoes'), { valve: true, left: 12 }],
        ]);
        await tap(main());
        await pass(115_000);
        expect(text()).toContain('closing …');
        expect(text()).not.toMatch(/Water off|off/);
        expect(container.querySelector('[data-garden-water="closing"]')).not.toBeNull();

        await pass(10_000);
        expect(text()).toContain('Tomatoes: valve does not answer. The water may still be running.');
        expect(text()).toContain('Check valve');
        // Whatever the plates speak of.
        expect(plates()).toEqual(['Valve unclear']);
        expect(heard()[0]).toContain('valve does not answer, the water may still be running');
        expect(main()?.textContent).toBe('Close again');

        await pass(1_000);
        await tap(main());
        expect(written()).toEqual(['tomatoes.halt true', 'tomatoes.halt true']);
        expect(text()).toContain('closing …');
        await server.report('demo.0.tomatoes.valve', false);
        expect(text()).not.toContain('Check valve');
        expect(heard()[0]).toContain('water off');
        expect(bedOf('tomatoes')).not.toBeNull();
    });

    it('is known to who opens the view later', async () => {
        const { text, main } = await show([[bed('herbs'), { valve: true }]], {
            before: server => server.hold('demo.0.herbs.halt', true, { ack: false, ts: NOW - 3 * MINUTE }),
        });
        expect(text()).toContain('Herbs: valve does not answer.');
        expect(main()?.textContent).toBe('Close again');

        const tile = await show([[bed('herbs'), { valve: true }]], {
            box: TILE,
            before: server => server.hold('demo.0.herbs.halt', true, { ack: false, ts: NOW - 3 * MINUTE }),
        });
        expect(tile.text()).toContain('Valve ?');
        expect(tile.tileLabel()).toContain('Valve unclear: Herbs');
    });
});

/** A valve that was told to close three minutes ago and has not answered. */
const unanswered = (id: string) => (server: HouseServer) =>
    server.hold(`demo.0.${id}.halt`, true, { ack: false, ts: NOW - 3 * MINUTE });

describe('water that runs too long', () => {
    it('says so from the time on that the bed sets, also where a schedule has opened the valve', async () => {
        const { text, heard, plates, pass, main, tap, written, container } = await show([
            [bed('roses', { tooLongAfter: 240 }), { valve: true }],
            [bed('herbs', { tooLongAfter: 61 }), { valve: true }],
        ]);
        expect(text()).toContain('Watering: Roses, Herbs');
        expect(text()).not.toContain('too long');

        await pass(MINUTE);
        expect(text()).toContain('Water running too long: Herbs · Watering: Roses');
        expect(text()).toContain('Runs too long');
        // It stands in front, and says so whatever the plates speak of.
        expect(heard()[0]).toMatch(/^Herbs: .*water running since .*, too long\. Stop the water$/);
        expect(plates()).toEqual(['running too long', '42%']);
        await tap(counter(container, 'soil'));
        expect(plates()).toEqual(['running too long', 'Roses']);

        await tap(main());
        expect(written()).toEqual(expect.arrayContaining(['herbs.halt true']));
        // It closes, as any other does.
        expect(heard()[0]).toContain('valve closing');
    });

    it('is what the tile says', async () => {
        const { text, tileLabel } = await show([[bed('herbs', { tooLongAfter: 60 }), { valve: true, left: 5 }]], {
            box: TILE,
        });
        expect(text()).toContain('Runs too long');
        expect(tileLabel()).toContain('Water running too long: Herbs');
    });

    it('comes after a valve that does not answer', async () => {
        const { text } = await show(
            [
                [bed('roses', { tooLongAfter: 60 }), { valve: true }],
                [bed('herbs'), { valve: true }],
            ],
            {
                before: server =>
                    server.hold('demo.0.herbs.halt', true, { ack: false, ts: NOW - 3 * MINUTE, lc: NOW - 3 * MINUTE }),
            },
        );
        expect(text()).toContain(
            'Herbs: valve does not answer. The water may still be running. · Water running too long: Roses',
        );
        expect(text()).toContain('Check valve');
    });
});

describe('what the button does, the first thing that is to be done', () => {
    const DRY = { soil: 9 };
    const RUNS = { valve: true };
    const rest = { winterBreak: true, weather: 'rain' } as const;
    const rain = { weather: 'rain' } as const;

    it.each<[string, Parameters<typeof show>, string, string[]]>([
        [
            'a valve that does not answer',
            [
                [
                    [bed('herbs'), DRY],
                    [bed('roses'), RUNS],
                    [bed('tomatoes'), RUNS],
                ],
                { ...rest, before: unanswered('tomatoes') },
            ],
            'Close again',
            ['tomatoes.halt true'],
        ],
        [
            'water that runs',
            [
                [
                    [bed('herbs'), DRY],
                    [bed('roses'), RUNS],
                ],
                rest,
            ],
            'Stop the water',
            ['roses.halt true'],
        ],
        ['the winter break', [[[bed('herbs'), DRY], [bed('roses')]], rest], 'The water is turned off', []],
        ['rain', [[[bed('herbs'), DRY], [bed('roses')]], rain], 'The rain is watering', []],
        ['one dry bed', [[[bed('herbs'), DRY], [bed('roses')]]], 'Water Herbs', ['herbs.run 15']],
        [
            'several dry beds',
            [[[bed('herbs'), DRY], [bed('roses'), DRY], [bed('tomatoes')]]],
            'Water the dry beds',
            ['herbs.run 15', 'roses.run 15'],
        ],
        ['none of that', [[[bed('herbs')], [bed('roses')]]], 'Water all beds', ['herbs.run 15', 'roses.run 15']],
    ])('%s', async (_what, scene, label, written) => {
        const shown = await show(...scene);
        expect(shown.main()?.textContent).toBe(label);
        await shown.tap(shown.main());
        await shown.pass(1_000);
        expect(shown.written()).toEqual(written);
    });

    it.each([['winter', rest] as const, ['rain', rain] as const])(
        'is not there in %s where nothing could be watered anyway',
        async (_what, scene) => {
            const { main } = await show([[unsafe('herbs'), DRY]], scene);
            expect(main()).toBeNull();
        },
    );
});

describe('rain', () => {
    it('is said, and asks nobody to water: not the chip, not the button, not the bed', async () => {
        const { text, tap, bedOf, written, heard } = await show([[bed('herbs'), { soil: 9 }], [bed('roses')]], {
            weather: 'rain',
        });
        expect(text()).toContain('It is raining · Too dry: Herbs');
        expect(text()).toContain('1 dry');
        expect(heard()[0]).toBe('Herbs: soil moisture 9%, dry, water off');
        await tap(bedOf('herbs'));
        expect(written()).toEqual([]);

        const good = await show([[bed('herbs')]], { weather: 'rain' });
        expect(good.text()).toContain('It is raining · Soil moist enough · Water off');
        expect(good.text()).not.toContain('All is well');
    });

    it('never hides water that runs, a valve or a sensor nobody can read', async () => {
        const runs = await show([[bed('herbs'), { valve: true, left: 5 }]], { weather: 'rain' });
        expect(runs.text()).toContain('Watering: Herbs · It is raining');
        expect(runs.container.querySelector('[data-garden-water="running"]')).not.toBeNull();

        const silent = await show([[bed('herbs'), { valve: 'stuck' }]], { weather: 'rain' });
        expect(silent.text()).toContain('It is raining · Valve not readable: Herbs');
        expect(silent.text()).toContain('Not readable');
    });

    it('comes and goes with the weather', async () => {
        const { text, main, server, pass } = await show([[bed('herbs')]]);
        expect(text()).not.toContain('raining');
        await server.report(DEMO_WEATHER.condition!.oid, 'rain');
        expect(main()?.textContent).toBe('The rain is watering');
        await server.report(DEMO_WEATHER.condition!.oid, 'clouds');
        await pass(1_000);
        expect(main()?.textContent).toBe('Water all beds');
    });

    it('stands in the tile instead of a call to water', async () => {
        const { text, tileLabel } = await show([[bed('herbs'), { soil: 9 }]], { weather: 'rain', box: TILE });
        expect(text()).toContain('Rain');
        expect(tileLabel()).toContain('Too dry: Herbs');
    });
});

describe('the winter break', () => {
    const winter = { winterBreak: true } as const;

    it('is said in place of what the soil wants, and nothing starts water', async () => {
        const { text, plates, tap, bedOf, written, container } = await show(
            [
                [bed('herbs'), { soil: 9 }],
                [bed('roses'), { soil: -1 }],
            ],
            winter,
        );
        expect(text()).toContain('Winter break · Water turned off');
        expect(text()).not.toMatch(/dry|All is well|Soil moisture not readable/);
        expect(counter(container, 'soil').textContent).toContain('resting');
        // What the sensors say stays to be seen.
        expect(plates()).toEqual(['9%', 'Not readable']);
        await tap(bedOf('herbs'));
        expect(written()).toEqual([]);
    });

    it('shows water that runs all the same, and stops it', async () => {
        const { text, tap, main, written } = await show([[bed('herbs'), { valve: true, left: 5 }]], winter);
        expect(text()).toContain('Watering: Herbs · Winter break');
        expect(text()).not.toContain('turned off');
        await tap(main());
        expect(written()).toEqual(['herbs.halt true']);
    });

    it('says nothing of the water where a valve does not', async () => {
        const unread = await show([[bed('herbs')], [bed('roses'), { valve: 'stuck' }]], winter);
        expect(unread.text()).toContain('Winter break · Valve not readable: Roses');
        expect(unread.text()).not.toContain('Water turned off');

        const unclear = await show([[bed('herbs'), { valve: true }]], { ...winter, before: unanswered('herbs') });
        expect(unclear.text()).toContain('valve does not answer');
        expect(unclear.main()?.textContent).toBe('Close again');
    });

    it('stands in the tile', async () => {
        const { text } = await show([[bed('herbs'), { soil: 9 }]], { ...winter, box: TILE });
        expect(text()).toContain('Break');
        expect(text()).toContain('Water turned off');
    });
});

describe('the button', () => {
    it('waters the dry beds, then all of them', async () => {
        const dry = await show([[bed('herbs'), { soil: 9 }], [bed('roses')]]);
        expect(dry.main()?.textContent).toBe('Water Herbs');
        expect(dry.main()?.getAttribute('aria-label')).toBeNull();
        await dry.tap(dry.main());
        await dry.pass(1_000);
        expect(dry.written()).toEqual(['herbs.run 15']);

        const several = await show([[bed('herbs'), { soil: 9 }], [bed('roses'), { soil: 9 }], [bed('tomatoes')]]);
        expect(several.main()?.getAttribute('aria-label')).toBe('Water the dry beds: Herbs, Roses');

        const all = await show([[bed('herbs')], [bed('roses')]]);
        expect(all.main()?.textContent).toBe('Water all beds');
        await all.tap(all.main());
        await all.pass(1_000);
        expect(all.written()).toEqual(['herbs.run 15', 'roses.run 15']);
    });

    it('never waters a bed without a safe end', async () => {
        const some = await show([[unsafe('herbs'), { soil: 9 }], [bed('roses')]]);
        expect(some.main()?.textContent).toBe('Water 1 bed');
        await some.tap(some.main());
        await some.pass(1_000);
        expect(some.written()).toEqual(['roses.run 15']);

        const none = await show([[unsafe('herbs'), { soil: 9 }], [unsafe('roses')]]);
        expect(none.main()).toBeNull();
    });

    it('stops the water that runs before it waters anything', async () => {
        const { main, tap, written, pass } = await show([
            [bed('herbs'), { soil: 9 }],
            [bed('roses'), { valve: true }],
        ]);
        expect(main()?.textContent).toBe('Stop the water');
        await tap(main());
        expect(written()).toEqual(['roses.halt true']);
        // It closes: there is nothing to do about the water until it has answered.
        await pass(1_000);
        await tap(main());
        expect(written()).toEqual(['roses.halt true']);
    });

    it('does not stop with the second tap what the first has started', async () => {
        const { main, tap, written, pass } = await show([[bed('herbs')]]);
        await tap(main());
        await tap(main());
        expect(written()).toEqual(['herbs.run 15']);
        await pass(1_000);
        await tap(main());
        expect(written()).toEqual(['herbs.run 15', 'herbs.halt true']);
    });

    it('never waters all beds with a tap that was meant for the dry ones', async () => {
        const { main, tap, written, server } = await show([[bed('herbs'), { soil: 9 }], [bed('roses')]]);
        await server.report('demo.0.herbs.soil', 44);
        expect(main()?.textContent).toBe('Water all beds');
        await tap(main());
        expect(written()).toEqual([]);
    });

    it('is not there where nothing can be operated', async () => {
        const { main } = await show([[bed('herbs', { valve: undefined, start: undefined, stop: undefined })]]);
        expect(main()).toBeNull();
    });
});

describe('a tap that comes as a valve answers', () => {
    it('never waters a bed it was meant to stop', async () => {
        const { tap, bedOf, server, written, pass } = await show([[bed('herbs'), { valve: true }]]);
        await server.report('demo.0.herbs.valve', false);
        await tap(bedOf('herbs'));
        expect(written()).toEqual([]);
        await pass(1_000);
        await tap(bedOf('herbs'));
        expect(written()).toEqual(['herbs.run 15']);
    });
});
