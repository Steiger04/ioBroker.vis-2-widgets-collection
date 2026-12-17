/**
 * What the family writes to a device (ADR-0147), and the guard rail „the front door never opens unintentionally“ at
 * the one place every value passes.
 */
import { describe, expect, it } from 'vitest';

import type { HouseDevice, LightDevice, LockDevice } from './deviceList';
import { commandOf, needsDoorCheck } from './deviceCommands';
import type { DeviceSituation, PointCommon } from './houseSituation';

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

describe('a lamp that is a lock in truth', () => {
    const wrong: LightDevice = { ...LAMP, oid: LOCK.oid, mapping: { on: [true], off: [false] } };

    it.each(['on', 'off'] as const)('is not switched %s: its data point is that of a lock of the list', to => {
        expect(commandOf(being(wrong), to, { devices: [being(wrong), being(LOCK)] })).toBeUndefined();
    });

    it.each(['switch.lock', 'switch.lock.door', 'state.door'])('is not operated with the role %s', role => {
        expect(commanded(being(wrong, { role }), 'off')).toBeUndefined();
    });
});
