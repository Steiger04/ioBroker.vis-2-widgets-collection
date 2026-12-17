import { describe, expect, it } from 'vitest';

import type { ListedDevice } from '../deviceList';
import type { BarrelDevice, BedDevice, MowerDevice } from '../gardenDevices';
import { gapOf } from './deviceGaps';

const BASE = { id: 'one', room: 'den', name: 'One' } as const;
const bed = (part: Partial<BedDevice>): BedDevice => ({
    ...BASE,
    kind: 'bed',
    minutes: 15,
    tooLongAfter: 60,
    ...part,
});
const mower = (part: Partial<MowerDevice>): MowerDevice => ({ ...BASE, kind: 'mower', ...part });
const barrel = (level?: BarrelDevice['level']): BarrelDevice => ({
    ...BASE,
    kind: 'barrel',
    ...(level ? { level } : {}),
});
const LOCK = { ...BASE, kind: 'lock', oid: 'a', mapping: { locked: [1], unlocked: [0] } } as const;
const UNIT = { unit: 's', written: 'number' } as const;

const NO_POINT = 'house_setup_no_data_point';
const UNASSIGNED = 'house_setup_unassigned';
const NO_RANGE = 'house_setup_gap_level';
const UNSAID = 'house_setup_gap_details';
const UNSAFE = 'house_setup_gap_unsafe';

describe('what a device still lacks', () => {
    it.each<[says: string, device: ListedDevice, gap: string | undefined, unit?: string]>([
        ['a lamp without a data point', { ...BASE, kind: 'light', oid: '' }, NO_POINT],
        ['a window whose values mean nothing yet', { ...BASE, kind: 'window', oid: 'a' }, UNASSIGNED],
        [
            'a window that is set up',
            { ...BASE, kind: 'window', oid: 'a', mapping: { open: [1], closed: [0] } },
            undefined,
        ],
        ['a temperature, which needs no values', { ...BASE, kind: 'temperature', oid: 'a' }, undefined],

        ['a lock without a command of its own', LOCK, undefined],
        ['a lock whose command has no values', { ...LOCK, command: { oid: 'b' } }, UNSAID],
        ['a lock that is set up', { ...LOCK, command: { oid: 'b', mapping: { locked: [true] } } }, undefined],

        ['a Beet without anything', bed({}), NO_POINT],
        ['a moisture in percent, which has a limit of its own', bed({ moisture: { oid: 'a' } }), undefined, '%'],
        ['a moisture in millivolts, which has none', bed({ moisture: { oid: 'a' } }), UNSAID, 'mV'],
        ['a moisture in millivolts with its limit', bed({ moisture: { oid: 'a', dryBelow: 300 } }), undefined, 'mV'],
        ['a moisture whose object nobody has read', bed({ moisture: { oid: 'a' } }), undefined],
        ['a moisture that says dry', bed({ moisture: { oid: 'a', mapping: { dry: [true] } } }), undefined, ''],
        ['a moisture that only says dry, without its values', bed({ moisture: { oid: 'a', mapping: {} } }), UNASSIGNED],
        ['a valve without its values', bed({ valve: { oid: 'a' } }), UNASSIGNED],
        [
            'a queue without its values',
            bed({ valve: { oid: 'a', mapping: { open: [1] } }, queue: { oid: 'b' } }),
            UNASSIGNED,
        ],
        [
            'a queue whose values were taken out again',
            bed({ valve: { oid: 'a', mapping: { open: [1] } }, queue: { oid: 'b', mapping: {} } }),
            UNASSIGNED,
        ],
        ['a start without its value', bed({ start: { form: 'open', oid: 'a', value: '' } }), UNSAID],
        [
            'a start without the unit of its duration',
            bed({ start: { form: 'duration', oid: 'a', duration: { written: 'number' } } }),
            UNSAID,
        ],
        ['a stop without its value', bed({ stop: { oid: 'a', value: '' } }), UNSAID],
        ['a time left without its form', bed({ remaining: { oid: 'a' } }), UNSAID],
        ['a start nobody has confirmed', bed({ start: { form: 'duration', oid: 'a', duration: UNIT } }), UNSAFE],
        [
            'a start that ends by itself',
            bed({ start: { form: 'duration', oid: 'a', duration: UNIT, ends: 'confirmed' } }),
            undefined,
        ],
        [
            'first what is shown wrongly, then what is only not to be done',
            bed({ valve: { oid: 'a' }, start: { form: 'duration', oid: 'b', duration: UNIT } }),
            UNASSIGNED,
        ],

        ['a mower without the values of its state', mower({ state: { oid: 'a' } }), UNASSIGNED],
        ['a mower without those of its error', mower({ error: { oid: 'a' } }), UNASSIGNED],
        ['a mower without the value that sends it off', mower({ go: { oid: 'a', value: '' } }), UNSAID],
        [
            'a mower without the unit of its duration',
            mower({ go: { oid: 'a', value: 1, duration: { oid: 'b', written: 'number', minutes: 60 } } }),
            UNSAID,
        ],
        ['a mower without the value that sends it home', mower({ dock: { oid: 'a', value: '' } }), UNSAID],
        ['a mower with its battery alone', mower({ battery: 'a' }), undefined],

        ['a barrel without a level', barrel(), NO_POINT],
        ['a level in percent', barrel({ oid: 'a' }), undefined, '%'],
        ['a level in centimetres', barrel({ oid: 'a' }), NO_RANGE, 'cm'],
        ['a level without a unit', barrel({ oid: 'a' }), NO_RANGE, ''],
        ['a level whose object nobody has read', barrel({ oid: 'a' }), undefined],
        ['a level with one of its two values', barrel({ oid: 'a', empty: 80 }), NO_RANGE, '%'],
        ['a level with both', barrel({ oid: 'a', empty: 80, full: 5 }), undefined, 'cm'],
    ])('%s', (_says, device, gap, unit) => {
        expect(gapOf(device, unit)).toBe(gap);
    });
});
