import { describe, expect, it } from 'vitest';

import { holder, inFunction, room, type Common, type Objects } from '@/testing/houseObjects';
import type { DeviceFind } from './deviceFinds';
import { searchDevices } from './deviceSearch';

const WRITE: Common = { write: true };
const COLOUR_LAMP = {
    bri: ['level.dimmer', 'number', { write: true, min: 0, max: 254 }],
    ct: ['level.color.temperature', 'number', WRITE],
    hue: ['level.color.hue', 'number', WRITE],
    level: ['level.dimmer', 'number', { write: true, min: 0, max: 100 }],
    r: ['level.color.red', 'number', WRITE],
    g: ['level.color.green', 'number', WRITE],
    b: ['level.color.blue', 'number', WRITE],
    reachable: ['indicator.reachable', 'boolean'],
} as const;
const HANDLE = { states: { 0: 'CLOSED', 1: 'TILTED', 2: 'OPEN' } };
const SWITCH = {
    INHIBIT: ['state.inhibit', 'boolean', WRITE],
    ON_TIME: ['timer.off', 'number', { write: true, read: false }],
    STATE: ['switch', 'boolean', WRITE],
    WORKING: ['indicator.working', 'boolean'],
} as const;

const found = (...sets: Objects[]): readonly DeviceFind[] => searchDevices(Object.assign({}, ...sets) as Objects).finds;
/** The finds in short: kind and data point. */
const short = (...sets: Objects[]): string[] => found(...sets).map(({ kind, oid }) => `${kind} ${oid}`);

describe('a lamp', () => {
    it('that fits several patterns is found once, by what switches it', () => {
        const lamp = holder('glow.0.Dune', 'channel', 'Dune', {
            ...COLOUR_LAMP,
            on: ['switch.light', 'boolean', WRITE],
        });

        expect(found(lamp, inFunction('light', 'Light', 'glow.0.Dune'))).toEqual([
            {
                kind: 'light',
                oid: 'glow.0.Dune.on',
                states: expect.arrayContaining(['glow.0.Dune.on', 'glow.0.Dune.bri']) as string[],
                name: 'Dune',
                mapping: { on: [true], off: [false] },
            },
        ]);
    });

    it('is not a group of lamps', () => {
        const group = holder('glow.0.Deck', 'channel', 'Deck', {
            ...COLOUR_LAMP,
            on: ['switch', 'boolean', WRITE],
            anyOn: ['indicator.switch', 'boolean', WRITE],
            allOn: ['indicator.switch', 'boolean', WRITE],
        });
        const other = holder('mesh.0.group_7', 'device', 'Deck', { state: ['switch.light', 'boolean', WRITE] });

        expect(
            short(
                group,
                other,
                room('deck', 'Deck', 'glow.0.Deck', 'mesh.0.group_7'),
                inFunction('light', 'Light', 'glow.0.Deck', 'mesh.0.group_7'),
            ),
        ).toEqual([]);
    });

    it('is a switch in the function „Licht“, whatever other function it is in; a socket is none', () => {
        expect(
            short(
                holder('wire.0.A1.1', 'channel', 'Pantry', SWITCH),
                holder('wire.0.A2.1', 'channel', 'Kettle', SWITCH),
                inFunction('socket', 'Steckdosen', 'wire.0.A1.1', 'wire.0.A2.1'),
                // The detector knows a function by its id alone; here only the name says it.
                inFunction('f_12', { en: 'Illumination', de: 'Licht' }, 'wire.0.A1.1'),
            ),
        ).toEqual(['light wire.0.A1.1.STATE']);
    });

    it('that only has its brightness is on above 0', () => {
        expect(
            found(
                holder('wire.0.B1.1', 'channel', 'Alcove', { LEVEL: ['level', 'number', WRITE] }),
                inFunction('light', 'Light', 'wire.0.B1.1'),
            ),
        ).toMatchObject([{ kind: 'light', oid: 'wire.0.B1.1.LEVEL', mapping: { dimmer: true } }]);
    });

    it('is one for the virtual channels of its actuator, and one for each output', () => {
        const output = (first: number): Objects =>
            Object.assign(
                {},
                ...[0, 1, 2].map(n =>
                    holder(
                        `wire.0.C1.${first + n}`,
                        'channel',
                        `Stair:${first + n}`,
                        { STATE: ['switch', 'boolean', WRITE] },
                        { TYPE: 'SWITCH_VIRTUAL_RECEIVER' },
                    ),
                ),
            ) as Objects;

        expect(
            found(
                holder('wire.0.C1', 'device', 'Stair'),
                output(4),
                output(8),
                inFunction('light', 'Light', 'wire.0.C1'),
            ),
        ).toMatchObject([
            { oid: 'wire.0.C1.4.STATE', states: [4, 5, 6].map(n => `wire.0.C1.${n}.STATE`), name: 'Stair' },
            { oid: 'wire.0.C1.8.STATE', states: [8, 9, 10].map(n => `wire.0.C1.${n}.STATE`), name: 'Stair' },
        ]);
    });
});

describe('a window', () => {
    const handle = (common: Common): Objects =>
        holder('wire.0.D1.1', 'channel', 'Porthole', {
            AES_KEY: ['state', 'number'],
            LOWBAT: ['indicator.lowbat', 'boolean'],
            STATE: ['state', 'number', common],
        });
    const inRoom = room('galley', 'Galley', 'wire.0.D1.1');
    const twoStates = { states: { 0: 'CLOSED', 1: 'OPEN' } };

    it('is found by its role', () => {
        expect(
            found(
                holder('wire.0.D2.1', 'channel', 'Hatch', { STATE: ['value.window', 'boolean'] }),
                holder('mesh.0.d3', 'device', 'Terrace', { contact: ['sensor.door', 'boolean'] }),
                room('galley', 'Galley', 'wire.0.D2.1', 'mesh.0.d3'),
            ),
        ).toMatchObject([
            { kind: 'window', oid: 'wire.0.D2.1.STATE', mapping: { closed: [false], open: [true] } },
            { kind: 'window', oid: 'mesh.0.d3.contact', mapping: { closed: [false], open: [true] } },
        ]);
    });

    it('is a handle without a role of its own in the function „Fenster“', () => {
        expect(found(handle(twoStates), inRoom, inFunction('closure_1', 'Fenster', 'wire.0.D1.1'))).toMatchObject([
            {
                kind: 'window',
                oid: 'wire.0.D1.1.STATE',
                mapping: { closed: [0], open: [1] },
                room: 'enum.rooms.galley',
            },
        ]);
    });

    it('is not found without role and function, unless its values can only be those of a handle', () => {
        expect(short(handle(twoStates), inRoom)).toEqual([]);
        expect(found(handle(HANDLE), inRoom)).toMatchObject([
            { kind: 'window', oid: 'wire.0.D1.1.STATE', mapping: { closed: [0], tilted: [1], open: [2] } },
        ]);
    });

    it('is not what a thermostat says of the window beside it, nor is its child lock a lock', () => {
        const thermostat = {
            ...holder('wire.0.E1', 'device', 'Boiler room'),
            ...holder(
                'wire.0.E1.0',
                'channel',
                'Boiler room:0',
                { ACTUAL_TEMPERATURE: ['value.temperature', 'number'] },
                { TYPE: 'MAINTENANCE' },
            ),
            ...holder('wire.0.E1.1', 'channel', 'Boiler room:1', {
                ACTUAL_TEMPERATURE: ['value.temperature', 'number'],
                SET_POINT_TEMPERATURE: ['level.temperature', 'number', WRITE],
                WINDOW_STATE: ['value.window', 'number', { ...WRITE, ...twoStates }],
            }),
            ...holder('wire.0.E1.3', 'channel', 'Boiler room:3', { CHILD_LOCK: ['switch.lock', 'boolean', WRITE] }),
            ...holder('wire.0.E1.2', 'channel', 'Boiler room:2', {
                WINDOW_STATE: ['value.window', 'number', twoStates],
            }),
        };

        expect(
            short(
                thermostat,
                room('boiler', 'Boiler room', 'wire.0.E1'),
                inFunction('windows', 'Fenster', 'wire.0.E1'),
            ),
        ).toEqual(['temperature wire.0.E1.1.ACTUAL_TEMPERATURE']);
    });

    it('is never a key, a valve or a motion', () => {
        expect(
            short(
                holder('wire.0.F1.0', 'channel', 'Upkeep', { AES_KEY: ['state', 'number'] }),
                holder('wire.0.F1.3', 'channel', 'Loop', {
                    VALVE_STATE: ['value', 'number', { states: { 0: 'STATE_NOT_AVAILABLE', 4: 'ADAPTION_DONE' } }],
                    VALVE_STATE_TOO_TIGHT: ['', 'boolean'],
                }),
                holder('wire.0.F2.1', 'channel', 'Passage', { MOTION: ['sensor.motion', 'boolean'] }),
                inFunction('windows', 'Fenster', 'wire.0.F1.0', 'wire.0.F1.3', 'wire.0.F2.1'),
            ),
        ).toEqual([]);
    });
});

it('finds a smoke detector by its role or by its values', () => {
    expect(
        found(
            holder('wire.0.G1.1', 'channel', 'Detector', { STATE: ['sensor.alarm.fire', 'boolean'] }),
            holder('wire.0.G2.1', 'channel', 'Siren', {
                ALARM_STATUS: [
                    'state',
                    'number',
                    { states: { 0: 'IDLE_OFF', 1: 'PRIMARY_ALARM', 2: 'INTRUSION_ALARM', 3: 'SECONDARY_ALARM' } },
                ],
            }),
            inFunction('security', 'Sicherheit', 'wire.0.G1.1', 'wire.0.G2.1'),
        ),
    ).toMatchObject([
        { kind: 'smoke', oid: 'wire.0.G1.1.STATE', mapping: { clear: [false], smoke: [true] } },
        { kind: 'smoke', oid: 'wire.0.G2.1.ALARM_STATUS', mapping: { clear: [0], smoke: [1, 3] } },
    ]);
});

it('finds a lock, and leaves its values open where nothing says what they mean', () => {
    expect(
        found(
            holder('bolt.0.H1', 'device', 'Gatehouse', { lock: ['switch.lock', 'boolean', WRITE] }),
            holder('bolt.0.H2.1', 'channel', 'Porch', {
                LOCK_STATE: ['state', 'number', { states: { 0: 'UNKNOWN', 1: 'LOCKED', 2: 'UNLOCKED' } }],
            }),
            room('porch', 'Porch', 'bolt.0.H1', 'bolt.0.H2.1'),
        ),
    ).toMatchObject([
        { kind: 'lock', oid: 'bolt.0.H1.lock', mapping: { locked: [false], unlocked: [true] } },
        { kind: 'lock', oid: 'bolt.0.H2.1.LOCK_STATE', mapping: { locked: [1], unlocked: [2] } },
    ]);
});

describe('a lock with a data point for its commands', () => {
    const LATCH = { 0: 'LOCKED', 1: 'UNLOCKED', 2: 'OPEN' };

    it('is reported by the one and told at the other', () => {
        expect(
            found(
                holder('bolt.0.H3', 'device', 'Boathouse', {
                    lock: ['switch.lock', 'boolean', WRITE],
                    state: ['state', 'boolean'],
                    unlatch: ['button', 'boolean', { write: true, read: false }],
                }),
                room('shore', 'Shore', 'bolt.0.H3'),
            ),
        ).toEqual([
            {
                kind: 'lock',
                oid: 'bolt.0.H3.state',
                states: expect.arrayContaining(['bolt.0.H3.state', 'bolt.0.H3.lock']) as string[],
                name: 'Boathouse',
                room: 'enum.rooms.shore',
                command: { oid: 'bolt.0.H3.lock', mapping: { locked: [false], unlocked: [true] } },
            },
        ]);
    });

    it.each([true, false])('is known by its values too, the latch left out (target readable: %s)', read => {
        const [find, ...others] = found(
            holder('wire.0.H4.1', 'channel', 'Porch', {
                LOCK_STATE: ['state', 'number', { states: { 0: 'UNKNOWN', 1: 'LOCKED', 2: 'UNLOCKED' } }],
                LOCK_TARGET_LEVEL: ['state', 'number', { read, write: true, states: LATCH }],
            }),
            room('porch', 'Porch', 'wire.0.H4.1'),
        );

        expect(others).toEqual([]);
        expect(find).toMatchObject({
            oid: 'wire.0.H4.1.LOCK_STATE',
            mapping: { locked: [1], unlocked: [2] },
            command: { oid: 'wire.0.H4.1.LOCK_TARGET_LEVEL', mapping: { locked: [0], unlocked: [1] } },
        });
        expect(find.states).toContain('wire.0.H4.1.LOCK_TARGET_LEVEL');
    });

    it('has none where one data point does both, or nothing says what another one is for', () => {
        const finds = found(
            holder('bolt.0.H5', 'device', 'Gatehouse', {
                lock: ['switch.lock', 'boolean', WRITE],
                volume: ['level.volume', 'number', WRITE],
            }),
            holder('bolt.0.H6', 'device', 'Shed', {
                report: ['state', 'number', { states: { 1: 'LOCKED', 2: 'UNLOCKED' } }],
                volume: ['level.volume', 'number', WRITE],
            }),
            room('porch', 'Porch', 'bolt.0.H5', 'bolt.0.H6'),
        );

        expect(finds.map(({ oid }) => oid)).toEqual(['bolt.0.H5.lock', 'bolt.0.H6.report']);
        expect(finds.some(find => 'command' in find)).toBe(false);
    });
});

describe('where the search looks', () => {
    const contact = holder('wire.0.K1.1', 'channel', 'Skylight', { STATE: ['sensor.window', 'boolean'] });

    const LAMP = { on: ['switch.light', 'boolean', WRITE], warmth: ['value.temperature', 'number'] } as const;

    it('is what its adapter calls a lamp, without a room and as a lamp alone', () => {
        const lamp = holder('glow.0.Dune', 'channel', 'Dune', { ...COLOUR_LAMP, ...LAMP }, {}, { role: 'light.color' });
        const deep = {
            ...holder('mesh.0.Reef', 'device', 'Reef', {}, {}, { role: 'light' }),
            ...holder('mesh.0.Reef.main', 'channel', 'Main', LAMP),
            ...holder('mesh.0.Reef.status', 'channel', 'Status', LAMP),
        };

        const finds = found(lamp, deep);

        expect(finds.map(({ kind, oid }) => [kind, oid])).toEqual([
            ['light', 'glow.0.Dune.on'],
            ['light', 'mesh.0.Reef.main.on'],
        ]);
        expect(finds.every(find => !('room' in find))).toBe(true);
        expect(finds[1].states).toContain('mesh.0.Reef.status.on');
        // In a room it is what it always was.
        expect(short(lamp, room('deck', 'Deck', 'glow.0.Dune'))).toEqual([
            'light glow.0.Dune.on',
            'temperature glow.0.Dune.warmth',
        ]);
    });

    it('takes the room of a lamp from any of its states', () => {
        const lamp = holder('glow.0.Dune', 'channel', 'Dune', { ...COLOUR_LAMP, ...LAMP }, {}, { role: 'light' });

        expect(found(lamp, room('deck', 'Deck', 'glow.0.Dune.level'))).toMatchObject([
            { oid: 'glow.0.Dune.on', room: 'enum.rooms.deck' },
        ]);
    });

    it('takes no other role for a device: a window, a detector, a lock, a lighthouse', () => {
        expect(
            short(
                holder('a.0.W', 'channel', 'W', { S: ['sensor.window', 'boolean'] }, {}, { role: 'sensor.window' }),
                holder(
                    'a.0.F',
                    'channel',
                    'F',
                    { S: ['sensor.alarm.fire', 'boolean'] },
                    {},
                    { role: 'sensor.alarm.fire' },
                ),
                holder('a.0.L', 'channel', 'L', { S: ['switch.lock', 'boolean', WRITE] }, {}, { role: 'lock' }),
                holder('a.0.T', 'channel', 'T', { S: ['value.temperature', 'number'] }, {}, { role: 'thermostat' }),
                holder('a.0.H', 'channel', 'H', LAMP, {}, { role: 'lighthouse' }),
            ),
        ).toEqual([]);
    });

    it('is what has a smart name, of every kind, on the state or above it', () => {
        const smartName = { de: 'Luke' };
        expect(
            short(
                holder('a.0.W', 'channel', 'W', { S: ['sensor.window', 'boolean', { smartName }] }),
                holder('a.0.L', 'channel', 'L', LAMP, {}, { smartName: 'Lamp' }),
                holder('a.0.N', 'channel', 'N', { on: ['switch.light', 'boolean', { ...WRITE, smartName: false }] }),
                holder('a.0.K', 'channel', 'K', { AES_KEY: ['state', 'number', { smartName }] }),
            ),
        ).toEqual(['light a.0.L.on', 'window a.0.W.S', 'temperature a.0.L.warmth']);
    });

    it('is never a group, whatever it is called or its adapter calls it', () => {
        const switched = { on: ['switch.light', 'boolean', { ...WRITE, smartName: 'All' }] } as const;
        const groupStates = { ...switched, anyOn: ['indicator.switch', 'boolean'] } as const;
        expect(
            short(
                holder('glow.0.Deck', 'channel', 'Deck', groupStates),
                ...['Room', 'Zone', 'LightGroup'].map(role =>
                    holder(`glow.0.${role}`, 'channel', role, switched, {}, { role }),
                ),
                holder('mesh.0.group_7', 'device', 'Seven', switched, {}, { role: 'light' }),
            ),
        ).toEqual([]);
    });

    it('is only what stands in a room or a function, if it is neither called a lamp nor has a smart name', () => {
        expect(short(contact, room('attic', 'Attic'))).toEqual([]);
        expect(short(contact, room('attic', 'Attic', 'wire.0.K1.1.STATE'))).toEqual(['window wire.0.K1.1.STATE']);
    });

    it('is below the device too, and the nearest room counts', () => {
        expect(
            found(
                holder('wire.0.K1', 'device', 'Skylight'),
                contact,
                room('attic', 'Attic', 'wire.0.K1'),
                room('library', 'Library', 'wire.0.K1.1'),
            ),
        ).toMatchObject([{ oid: 'wire.0.K1.1.STATE', room: 'enum.rooms.library' }]);
    });

    it('is every state of a folder that is in a room itself', () => {
        const [first, second] = ['mine.0.lamps.first', 'mine.0.lamps.second'];
        expect(
            short(
                holder('mine.0.lamps', 'folder', 'Lamps', {
                    first: ['switch.light', 'boolean', WRITE],
                    second: ['switch.light', 'boolean', WRITE],
                }),
                room('attic', 'Attic', first, second),
            ),
        ).toEqual([`light ${first}`, `light ${second}`]);
    });

    it('is the alias rather than what it stands for', () => {
        expect(
            found(
                contact,
                holder('alias.0.sky', 'channel', 'Sky', {
                    ACTUAL: ['sensor.window', 'boolean', { alias: { id: 'wire.0.K1.1.STATE' } }],
                }),
                room('attic', 'Attic', 'wire.0.K1.1'),
                inFunction('windows', 'Fenster', 'alias.0.sky'),
            ),
        ).toEqual([
            {
                kind: 'window',
                oid: 'alias.0.sky.ACTUAL',
                states: ['alias.0.sky.ACTUAL', 'wire.0.K1.1.STATE'],
                name: 'Sky',
                room: 'enum.rooms.attic',
                mapping: { closed: [false], open: [true] },
            },
        ]);
    });
});

it('names the rooms of ioBroker, empty ones too', () => {
    expect(searchDevices({ ...room('r2', 'Library'), ...room('r1', { en: 'Attic' }) })).toEqual({
        finds: [],
        rooms: [
            { id: 'enum.rooms.r1', name: 'Attic' },
            { id: 'enum.rooms.r2', name: 'Library' },
        ],
    });
});

it('gets over objects that are broken', () => {
    const broken = {
        ...holder('wire.0.K9', 'channel', 'Broken', { on: ['switch.light', 'boolean', WRITE] }),
        'wire.0.K9.gone': { _id: 'wire.0.K9.gone', type: 'state' } as ioBroker.Object,
        'wire.0.K9.void': null as unknown as ioBroker.Object,
        'enum.functions.nameless': { _id: 'enum.functions.nameless', type: 'enum', common: {} } as ioBroker.Object,
    };

    expect(short(broken, room('attic', 'Attic', 'wire.0.K9'))).toEqual(['light wire.0.K9.on']);
});
