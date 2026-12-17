/**
 * What a picked data point prefills (ADR-0120): the Wertezuordnung where role or value list say what the values
 * mean, nothing where they do not — a guess would be a false reassurance.
 */
import { describe, expect, it } from 'vitest';

import type { MappedKind } from './deviceList';
import { mappingShapeFor, recogniseCommand, recogniseMapping } from './deviceRecognition';

/** The `common` of an invented state. */
const common = (part: Record<string, unknown>): ioBroker.StateCommon =>
    ({ name: 'Invented', read: true, write: false, ...part }) as unknown as ioBroker.StateCommon;

describe('recogniseMapping', () => {
    it.each<[string, MappedKind, Record<string, unknown>, unknown]>([
        ['a switch', 'light', { role: 'switch.light', type: 'boolean' }, { on: [true], off: [false] }],
        ['a dimmer', 'light', { role: 'level.dimmer', type: 'number', min: 0, max: 254 }, { dimmer: true }],
        ['a contact', 'window', { role: 'sensor.window', type: 'boolean' }, { closed: [false], open: [true] }],
        [
            'a handle by its value list, whatever its role',
            'window',
            { role: 'state', type: 'number', states: { 0: 'CLOSED', 1: 'TILTED', 2: 'OPEN' } },
            { closed: [0], tilted: [1], open: [2] },
        ],
        ['a fire alarm', 'smoke', { role: 'sensor.alarm.fire', type: 'boolean' }, { clear: [false], smoke: [true] }],
        [
            'a lock, true is open',
            'lock',
            { role: 'switch.lock', type: 'boolean' },
            { locked: [false], unlocked: [true] },
        ],
    ])('prefills %s', (_name, kind, part, mapping) => {
        expect(recogniseMapping(kind, common(part))).toEqual(mapping);
    });

    it('leaves a known label that is no state of the kind without one: it reads as not readable', () => {
        expect(
            recogniseMapping(
                'lock',
                common({ type: 'number', role: 'value', states: { 0: 'UNKNOWN', 1: 'LOCKED', 2: 'UNLOCKED' } }),
            ),
        ).toEqual({ locked: [1], unlocked: [2] });
        expect(
            recogniseMapping(
                'smoke',
                common({
                    type: 'number',
                    role: 'value',
                    states: { 0: 'IDLE_OFF', 1: 'PRIMARY_ALARM', 2: 'INTRUSION_ALARM', 3: 'SECONDARY_ALARM' },
                }),
            ),
        ).toEqual({ clear: [0], smoke: [1, 3] });
    });

    it.each<[string, MappedKind, Record<string, unknown>]>([
        ['a boolean whose role names no window', 'window', { role: 'state', type: 'boolean' }],
        ['a role of another kind', 'window', { role: 'switch.lock', type: 'boolean' }],
        ['a number without a value list', 'window', { role: 'value.window', type: 'number' }],
        ['a value list with a label it does not know', 'lock', { type: 'number', states: { 0: 'LOCKED', 1: 'AJAR' } }],
        ['a number that is no dimmer', 'light', { role: 'value', type: 'number' }],
    ])('does not recognise %s', (_name, kind, part) => {
        expect(recogniseMapping(kind, common(part))).toBeUndefined();
    });

    it('does not recognise a data point without an object', () => {
        expect(recogniseMapping('light', undefined)).toBeUndefined();
    });
});

describe('recogniseCommand', () => {
    it.each<[string, Record<string, unknown>, object | undefined]>([
        [
            'a target with the latch beside',
            { type: 'number', states: { 0: 'LOCKED', 1: 'UNLOCKED', 2: 'OPEN' } },
            { locked: [0], unlocked: [1] },
        ],
        [
            'commands',
            { type: 'number', states: { 1: 'unlock', 2: 'lock', 3: 'unlatch' } },
            { locked: [2], unlocked: [1] },
        ],
        ['a switch', { type: 'boolean', role: 'switch.lock' }, { locked: [false], unlocked: [true] }],
        ['a button', { type: 'boolean', role: 'button' }, undefined],
        ['a list with a word nobody knows', { type: 'number', states: { 0: 'LOCKED', 1: 'PARTY' } }, undefined],
        ['a list that only opens the latch', { type: 'number', states: { 0: 'OPEN' } }, undefined],
    ])('reads %s', (_name, part, mapping) => {
        expect(recogniseCommand(common(part))).toEqual(mapping);
    });
});

describe('mappingShapeFor', () => {
    it('offers „invert“ only once a boolean is mapped: until then each state is chosen', () => {
        expect(mappingShapeFor('window', 'boolean', undefined)).toEqual({ keys: ['closed', 'open'], additions: [] });
        expect(mappingShapeFor('window', 'boolean', { open: [true] }).trueKey).toBeUndefined();
        expect(mappingShapeFor('window', 'boolean', { closed: [false], open: [true] }).trueKey).toBe('open');
        expect(mappingShapeFor('lock', 'boolean', { locked: [true], unlocked: [false] }).trueKey).toBe('unlocked');
    });

    it('takes every state of the kind for any other data point', () => {
        expect(mappingShapeFor('window', 'number', undefined)).toEqual({
            keys: ['closed', 'tilted', 'open'],
            additions: [],
        });
    });
});
