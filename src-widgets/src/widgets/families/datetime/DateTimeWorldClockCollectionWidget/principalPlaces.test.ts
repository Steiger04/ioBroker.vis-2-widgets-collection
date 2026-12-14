/**
 * The principal places of the zones, against `zone.tab` of tzdb 2026f: its coordinates, rounded by hand.
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/principalPlaces.test
 */
import { describe, expect, it } from 'vitest';

import { principalPlaceOf } from './principalPlaces';

describe('every zone of the runtime', () => {
    it.each(Intl.supportedValuesOf('timeZone'))('%s has a principal place', zone => {
        expect(principalPlaceOf(zone)).toBeDefined();
    });
});

// `backward` links these to zones merged since, in another city; the place is that of the zone renamed.
describe.each([
    ['America/Coral_Harbour', 'Atikokan', { latitude: 48.8, longitude: -91.6 }, 'Panama'],
    ['Africa/Asmera', 'Asmara', { latitude: 15.3, longitude: 38.9 }, 'Nairobi'],
    ['Pacific/Ponape', 'Pohnpei', { latitude: 7, longitude: 158.2 }, 'Guadalcanal'],
    ['Pacific/Truk', 'Chuuk', { latitude: 7.4, longitude: 151.8 }, 'Port Moresby'],
])('%s', (zone, city, place, notCity) => {
    it(`lies in ${city}, not in ${notCity}`, () => {
        expect(principalPlaceOf(zone)).toEqual(place);
    });
});

it.each(['UTC', 'Etc/GMT+5', '+05:30', 'Mars/Olympus', ''])('%j has no principal place', zone => {
    expect(principalPlaceOf(zone)).toBeUndefined();
});

it('a name the browser resolves has the place of the zone it resolves to', () => {
    expect(principalPlaceOf('US/Eastern')).toEqual({ latitude: 40.7, longitude: -74 });
    expect(principalPlaceOf('europe/berlin')).toEqual({ latitude: 52.5, longitude: 13.4 });
});

it('hands out the same place for the same name', () => {
    expect(principalPlaceOf('Asia/Calcutta')).toBe(principalPlaceOf('Asia/Calcutta'));
    expect(principalPlaceOf('US/Eastern')).toBe(principalPlaceOf('US/Eastern'));
});
