import { describe, expect, it } from 'vitest';

import type { DeviceSituation } from '@/widgets/families/house/shared/houseSituation';

import { roomTemperature, shortTemperature } from './roomTemperature';

const sensor = (state: number | undefined, more: Partial<DeviceSituation> = {}): DeviceSituation => ({
    device: { id: 's', room: 'attic', name: 'Sensor', kind: 'temperature', oid: 'demo.0.s' },
    room: undefined,
    state,
    unit: '°C',
    ...more,
});
const NOW = { current: true };

describe('the temperature of a room', () => {
    it.each<[string, DeviceSituation[], { number: string; unit: string }]>([
        ['one sensor', [sensor(16.84)], { number: '16,8', unit: '°C' }],
        ['the mean of several', [sensor(20), sensor(21), sensor(23.2)], { number: '21,4', unit: '°C' }],
        ['no unit: the one of the design', [sensor(19, { unit: undefined })], { number: '19,0', unit: '°C' }],
        [
            'the unit all sensors have',
            [sensor(68, { unit: '°F' }), sensor(70, { unit: '°F' })],
            { number: '69,0', unit: '°F' },
        ],
        ['different units', [sensor(68, { unit: '°F' }), sensor(22)], { number: '21,0', unit: '°C' }],
        ['only those that are readable', [sensor(20), sensor(undefined)], { number: '20,0', unit: '°C' }],
        ['none that is', [sensor(undefined)], { number: '–', unit: '°C' }],
        [
            'not while one has not answered',
            [sensor(20), sensor(undefined, { pending: true })],
            { number: '–', unit: '°C' },
        ],
    ])('is %s', (_what, devices, temperature) => {
        expect(roomTemperature(devices, NOW, 'de')).toEqual(temperature);
    });

    it('is not the last one known without a connection', () => {
        expect(roomTemperature([sensor(20)], { current: false }, 'de')?.number).toBe('–');
    });

    it('is none without a sensor', () => {
        expect(roomTemperature([], NOW, 'de')).toBeUndefined();
    });

    it('stands with its degree sign where there is little room', () => {
        expect(
            [
                { number: '16,8', unit: '°C' },
                { number: '290,0', unit: 'K' },
                { number: '–', unit: '°C' },
            ].map(shortTemperature),
        ).toEqual(['16,8°', '290,0 K', '–']);
    });
});
