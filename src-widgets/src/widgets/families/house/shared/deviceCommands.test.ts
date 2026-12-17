/**
 * What the family writes to a device (ADR-0147), and the guard rail „the front door never opens unintentionally“ at
 * the one place every value passes.
 */
import { describe, expect, it } from 'vitest';

import type { HouseDevice, LightDevice, LockCommand, LockDevice } from './deviceList';
import { commandOf, needsDoorCheck } from './deviceCommands';
import type { PointCommon } from './deviceReports';
import type { DeviceSituation } from './houseSituation';

const LAMP: LightDevice = {
    id: 'lamp',
    room: 'r',
    name: 'Lamp',
    kind: 'light',
    oid: 'demo.0.lamp',
    mapping: { on: ['ON', 'BLINK'], off: ['OFF'] },
};
const DIMMER: LightDevice = { ...LAMP, mapping: { dimmer: true } };
const LOCK: LockDevice = {
    id: 'lock',
    room: 'r',
    name: 'Lock',
    kind: 'lock',
    oid: 'demo.0.lock',
    mapping: { locked: [true], unlocked: [false] },
    checked: true,
};

const being = (device: HouseDevice, common: PointCommon | undefined = {}): DeviceSituation => ({
    device,
    room: undefined,
    state: undefined,
    common,
});
const commanded = (target: DeviceSituation, to: 'on' | 'off' | 'locked' | 'unlocked', more = {}): unknown =>
    commandOf(target, to, { devices: [target], ...more })?.value;

describe('a lamp', () => {
    it.each([
        [LAMP, {}, 'on', 'ON'],
        [LAMP, {}, 'off', 'OFF'],
        [DIMMER, { type: 'number' }, 'off', 0],
        [DIMMER, { type: 'number', max: 254 }, 'on', 254],
        [DIMMER, { type: 'number' }, 'on', 100],
        [DIMMER, { type: 'string' }, 'off', '0'],
        [{ ...LAMP, mapping: { on: ['1'], off: ['0'] } }, { type: 'number' }, 'off', 0],
    ] as const)('%#: is written in the type of its data point', (device, common, to, value) => {
        expect(commanded(being(device as HouseDevice, common as PointCommon), to)).toBe(value);
    });

    it('goes to the brightness it had', () => {
        expect(commanded(being(DIMMER, { max: 100 }), 'on', { brightness: 35 })).toBe(35);
    });

    it.each<[string, DeviceSituation]>([
        ['write-protected', being(LAMP, { write: false })],
        ['without a data point', being({ ...LAMP, oid: '' })],
        ['whose object can not be read', { ...being(LAMP), common: undefined }],
        ['without a mapping', being({ ...LAMP, mapping: undefined })],
        ['whose off value reads as on', being({ ...LAMP, mapping: { on: [1, 0], off: [0] } })],
        [
            'whose value its type turns into another',
            being({ ...LAMP, mapping: { on: [0], off: [1] } }, { type: 'boolean' }),
        ],
    ])('%s is not switched off', (_case, target) => {
        expect(commanded(target, 'off')).toBeUndefined();
    });
});

describe('a lock', () => {
    it('is locked with its value, and unlocked with the other one', () => {
        expect(commanded(being(LOCK), 'locked')).toBe(true);
        expect(commanded(being(LOCK), 'unlocked')).toBe(false);
    });

    const labelled = { type: 'number', states: { 0: 'LOCKED', 1: 'UNLOCKED', 2: 'OPEN' } } as const;

    it.each<[string, DeviceSituation, DeviceSituation[]?]>([
        ['has the same value for both', being({ ...LOCK, mapping: { locked: [1], unlocked: [1] } })],
        [
            'would be written another value by its type',
            being({ ...LOCK, mapping: { locked: ['LOCKED'], unlocked: ['X'] } }, { type: 'boolean' }),
        ],
        [
            'has a value its own list calls unlocked',
            being({ ...LOCK, mapping: { locked: [1], unlocked: [0] } }, labelled),
        ],
        ['has a value its own list calls open', being({ ...LOCK, mapping: { locked: [2], unlocked: [1] } }, labelled)],
        [
            'shares its data point with a lock that reads the value the other way round',
            being(LOCK),
            [being({ ...LOCK, id: 'other', mapping: { locked: [false], unlocked: [true] } })],
        ],
        ['is write-protected', being(LOCK, { write: false })],
    ])('is not locked by a click when it %s', (_case, target, others = []) => {
        expect(commandOf(target, 'locked', { devices: [target, ...others] })).toBeUndefined();
    });
});

describe('a lock whose values could be swapped', () => {
    const { checked: _confirmed, ...UNCHECKED } = LOCK;
    const follows: LockDevice = { ...UNCHECKED, mapping: { locked: [false], unlocked: [true] } };
    const labelled: LockDevice = { ...UNCHECKED, mapping: { locked: [1], unlocked: [0] } };
    const states = { 0: 'UNLOCKED', 1: 'LOCKED' };

    it.each<[string, LockDevice, PointCommon]>([
        ['whose object says nothing', UNCHECKED, { type: 'boolean', role: 'state' }],
        ['mapped the other way round than its role says', UNCHECKED, { type: 'boolean', role: 'switch.lock' }],
        [
            'mapped the other way round than its value list says',
            { ...labelled, mapping: { locked: [0], unlocked: [1] } },
            { type: 'number', states },
        ],
        ['of whose value list a label is not known', labelled, { type: 'number', states: { ...states, 2: 'AJAR' } }],
    ])('is told nothing, whatever is asked for: one %s', (_case, device, common) => {
        expect(commanded(being(device, common), 'locked')).toBeUndefined();
        expect(commanded(being(device, common), 'unlocked')).toBeUndefined();
        expect(needsDoorCheck(being(device, common))).toBe(true);
    });

    it.each<[string, LockDevice, PointCommon, unknown]>([
        ['its role says it', follows, { type: 'boolean', role: 'switch.lock' }, false],
        ['its value list says it', labelled, { type: 'number', states }, 1],
        ['the user checked it at the door', LOCK, { type: 'boolean', role: 'state' }, true],
        ['the user checked it against what the role says', LOCK, { type: 'boolean', role: 'switch.lock' }, true],
    ])('is operated where %s', (_case, device, common, locked) => {
        expect(commanded(being(device, common), 'locked')).toBe(locked);
        expect(needsDoorCheck(being(device, common))).toBe(false);
    });

    it.each<[string, DeviceSituation]>([
        ['without a data point', being({ ...UNCHECKED, oid: '' })],
        ['without a mapping', being({ ...UNCHECKED, mapping: undefined })],
        ['that is write-protected', being(UNCHECKED, { write: false })],
        ['whose object can not be read', { ...being(UNCHECKED), common: undefined }],
        ['that has not answered', { ...being(UNCHECKED), common: undefined, pending: true }],
    ])('is not to be checked where that would not help: one %s', (_case, target) => {
        expect(needsDoorCheck(target)).toBe(false);
    });
});

describe('a lock that takes its commands at a data point of its own', () => {
    const TARGET = { type: 'number', states: { 0: 'LOCKED', 1: 'UNLOCKED', 2: 'OPEN' } } as const;
    const REPORTS: PointCommon = { type: 'number', states: { 0: 'UNKNOWN', 1: 'LOCKED', 2: 'UNLOCKED' }, write: false };
    const BOLT: LockDevice = {
        ...LOCK,
        mapping: { locked: [1], unlocked: [2] },
        checked: undefined,
        command: { oid: 'demo.0.target', mapping: { locked: [0], unlocked: [1] } },
    };
    const bolt = (
        command: Partial<LockCommand> = {},
        commandPoint: PointCommon | undefined = TARGET,
        more: Partial<LockDevice> = {},
    ): DeviceSituation => ({
        ...being({ ...BOLT, ...more, command: { ...BOLT.command!, ...command } }, REPORTS),
        commandPoint,
    });

    it('is written there, in the values it has there', () => {
        const target = bolt();

        expect(commandOf(target, 'locked', { devices: [target] })).toEqual({ oid: 'demo.0.target', value: 0 });
        expect(commandOf(target, 'unlocked', { devices: [target] })).toEqual({ oid: 'demo.0.target', value: 1 });
    });

    it('never has its latch opened, whatever the mapping says', () => {
        const checked = true;

        expect(commanded(bolt({ mapping: { locked: [0], unlocked: [2] }, checked }), 'unlocked')).toBeUndefined();
        expect(commanded(bolt({ mapping: { locked: [2], unlocked: [1] }, checked }), 'locked')).toBeUndefined();
        expect(commanded(bolt({ mapping: { locked: [0], unlocked: [2, 1] }, checked }), 'unlocked')).toBe(1);
        const german = { type: 'number', states: { 0: 'zu', 1: 'auf', 2: 'Falle öffnen' } } as const;
        expect(
            commanded(bolt({ mapping: { locked: [0], unlocked: [2] }, checked }, german), 'unlocked'),
        ).toBeUndefined();
        expect(commanded(bolt({ checked }, german), 'unlocked')).toBe(1);
    });

    it.each<[string, DeviceSituation, boolean]>([
        ['the command values could be swapped', bolt({ mapping: { locked: [1], unlocked: [0] } }), true],
        ['the command point does not name its values', bolt({}, { type: 'number' }), true],
        ['the report could be swapped', bolt({}, TARGET, { mapping: { locked: [2], unlocked: [1] } }), true],
        ['the command point has no mapping', bolt({ mapping: undefined }), false],
        ['the command point is write-protected', bolt({}, { ...TARGET, write: false }), false],
        ['the command point can not be read', { ...bolt(), commandPoint: undefined }, false],
    ])('is told nothing where %s; its report is never written instead', (_case, target, toCheck) => {
        expect(commanded(target, 'locked')).toBeUndefined();
        expect(commanded(target, 'unlocked')).toBeUndefined();
        expect(needsDoorCheck(target)).toBe(toCheck);
    });

    it('is operated once the user checked the command and the report at the door', () => {
        const both = bolt({ mapping: { locked: [7], unlocked: [8] }, checked: true }, { type: 'number' }, LOCK);

        expect(commanded(both, 'locked')).toBe(7);
        expect(needsDoorCheck(both)).toBe(false);
    });

    it('keeps a lamp from its command point as from its report', () => {
        const lamp = being({ ...LAMP, oid: 'demo.0.target', mapping: { on: [1], off: [0] } }, { type: 'number' });

        expect(commandOf(lamp, 'off', { devices: [lamp, bolt()] })).toBeUndefined();
    });

    it('is not locked with a value another lock is unlocked with there', () => {
        const other = being({ ...LOCK, id: 'other', oid: 'demo.0.target', mapping: { locked: [1], unlocked: [0] } });

        expect(commandOf(bolt(), 'locked', { devices: [bolt(), other] })).toBeUndefined();
    });
});

describe('a lamp that is a lock in truth', () => {
    const wrong: LightDevice = { ...LAMP, oid: LOCK.oid, mapping: { on: [true], off: [false] } };

    it.each(['on', 'off'] as const)('is not switched %s: its data point is that of a lock of the list', to => {
        expect(commandOf(being(wrong), to, { devices: [being(wrong), being(LOCK)] })).toBeUndefined();
    });

    it.each(['switch.lock', 'switch.lock.door', 'state.door'])('is not operated with the role %s', role => {
        expect(commanded(being(wrong, { role }), 'off')).toBeUndefined();
    });
});
