import { describe, expect, it } from 'vitest';

import { commandAt, deviceValueOf, lacksUnit, lacksValue, writtenDurationOf } from './commandDraft';

const common = (part: Record<string, unknown>): ioBroker.StateCommon => part as unknown as ioBroker.StateCommon;

describe('a command at a data point', () => {
    it('writes true where there is nothing else to write', () => {
        expect(commandAt('demo.0.start', common({ type: 'boolean' }))).toEqual({ oid: 'demo.0.start', value: true });
    });

    it.each([
        ['a number', { type: 'number' }],
        ['a text', { type: 'string' }],
        ['one value of a list', { type: 'boolean', states: { true: 'Start', false: 'Stop' } }],
        ['nobody knows what', undefined],
    ])('is asked for its value where it takes %s', (_what, said) => {
        const command = commandAt('demo.0.start', said && common(said));
        expect(lacksValue(command)).toBe(true);
    });

    it.each<[string, string, ioBroker.CommonType | undefined, ioBroker.StateValue]>([
        ['a number', '3', 'number', 3],
        ['no number', 'three', 'number', ''],
        ['a text that looks like a number', '3', 'string', '3'],
        ['true where the type is open', 'true', 'mixed', true],
        ['nothing', '  ', 'string', ''],
    ])('takes what is typed as %s', (_what, text, type, value) => {
        expect(deviceValueOf(text, type)).toBe(value);
    });
});

describe('a duration at a data point', () => {
    it.each([
        ['min', 'min'],
        ['Minutes', 'min'],
        ['s', 's'],
        [' sec. ', 's'],
    ])('is written in the unit „%s“ of its object', (unit, read) => {
        expect(writtenDurationOf(common({ type: 'number', unit }))).toEqual({ unit: read, written: 'number' });
    });

    it.each([undefined, '', 'h', 'ms'])('is asked for its unit where that is „%s“', unit => {
        expect(lacksUnit(writtenDurationOf(common({ type: 'number', unit })))).toBe(true);
    });

    it('is written as text where the data point holds one, up to the most and in the steps it takes', () => {
        expect(writtenDurationOf(common({ type: 'string', unit: 's', max: 3600, step: 60 }))).toEqual({
            unit: 's',
            written: 'text',
            max: 3600,
            step: 60,
        });
        expect(writtenDurationOf(common({ type: 'number', unit: 's', max: 0, step: -1 }))).toEqual({
            unit: 's',
            written: 'number',
        });
    });
});
