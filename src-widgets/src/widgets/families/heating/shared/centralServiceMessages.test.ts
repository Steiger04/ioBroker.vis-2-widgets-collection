/**
 * The pure rules of the Homematic-Zusatz „Servicemeldungen der Zentrale“: search range, filter,
 * device, matching and name, against the installation extract of the heating test devices.
 *
 * @module widgets/families/heating/shared/centralServiceMessages.test
 */
import { describe, expect, it } from 'vitest';

import { ANLAGE_FALMOT, ANLAGE_WTH2, heatingTestDevices } from '@/testing/heatingTestDevices';
import {
    belongsToDevice,
    deviceSearchRange,
    isServiceMessageObject,
    knownServiceMessageCause,
    knownServiceMessageKey,
    meaningOfServiceMessage,
    searchRangeOf,
    serviceMessageDevice,
    serviceMessageName,
    serviceMessageStatus,
} from './centralServiceMessages';

const PREFIX = 'hz.';
const DEVICES = heatingTestDevices(PREFIX);
const WTH2 = `${PREFIX}${ANLAGE_WTH2.id}`;
const FALMOT = `${PREFIX}${ANLAGE_FALMOT.id}`;

/** The ids of every state object that passes the filter, below `device`. */
const foundBelow = (device: string): string[] =>
    Object.values(DEVICES.objects)
        .filter(object => object._id.startsWith(`${device}.`) && isServiceMessageObject(object))
        .map(object => object._id)
        .sort();

describe('searchRangeOf', () => {
    it('reads every hm-rpc instance while the Suchbereich is empty or blank', () => {
        expect(searchRangeOf('')).toEqual({ start: 'hm-rpc.', end: 'hm-rpc.\u9999' });
        expect(searchRangeOf('  ')).toEqual({ start: 'hm-rpc.', end: 'hm-rpc.\u9999' });
    });

    it('reads from the beginning of an id otherwise, trimmed', () => {
        expect(searchRangeOf(' 0_userdata.0.collection-test-states.heizung. ')).toEqual({
            start: '0_userdata.0.collection-test-states.heizung.',
            end: '0_userdata.0.collection-test-states.heizung.\u9999',
        });
    });
});

describe('deviceSearchRange', () => {
    it('is the device of a bound data point: its id without channel and data point, with the dot', () => {
        expect(deviceSearchRange(`${WTH2}.0.UNREACH`)).toBe(`${WTH2}.`);
        expect(deviceSearchRange('hm-rpc.1.000A0000000B01.0.UNREACH')).toBe('hm-rpc.1.000A0000000B01.');
    });

    it('is none while unbound or for an id without a device part, never every hm-rpc instance', () => {
        expect(deviceSearchRange(undefined)).toBeUndefined();
        expect(deviceSearchRange('')).toBeUndefined();
        expect(deviceSearchRange('reachable')).toBeUndefined();
        expect(deviceSearchRange('status.reachable')).toBeUndefined();
    });
});

describe('isServiceMessageObject', () => {
    it('finds the four Servicemeldungen of the WTH-2', () => {
        expect(foundBelow(WTH2)).toEqual([
            `${WTH2}.0.CONFIG_PENDING_ALARM`,
            `${WTH2}.0.LOW_BAT_ALARM`,
            `${WTH2}.0.UNREACH_ALARM`,
            `${WTH2}.0.UPDATE_PENDING_ALARM`,
        ]);
    });

    it('finds the Servicemeldungen of the FALMOT, not its boolean HUMIDITY_ALARM / DEW_POINT_ALARM', () => {
        expect(foundBelow(FALMOT)).toEqual([
            `${FALMOT}.0.CONFIG_PENDING_ALARM`,
            `${FALMOT}.0.UNREACH_ALARM`,
            `${FALMOT}.0.UPDATE_PENDING_ALARM`,
        ]);
    });

    it('wants exactly the values 0, 1 and 2 and a name ending in _ALARM', () => {
        const alarm = (id: string, states: unknown): ioBroker.Object =>
            ({
                _id: id,
                type: 'state',
                common: { name: id, type: 'number', role: 'indicator.alarm', read: true, write: true, states },
                native: {},
            }) as ioBroker.Object;
        expect(isServiceMessageObject(alarm('a.0.X_ALARM', ['NO ALARM', 'ALARM', 'ACKNOWLEDGED']))).toBe(true);
        expect(isServiceMessageObject(alarm('a.0.X_ALARM', { 0: 'a', 1: 'b' }))).toBe(false);
        expect(isServiceMessageObject(alarm('a.0.X_ALARM', { 0: 'a', 1: 'b', 2: 'c', 3: 'd' }))).toBe(false);
        expect(isServiceMessageObject(alarm('a.0.X_ALARM', undefined))).toBe(false);
        expect(isServiceMessageObject(alarm('a.0.X_ALARMS', { 0: 'a', 1: 'b', 2: 'c' }))).toBe(false);
        expect(
            isServiceMessageObject({ ...alarm('a.0.X_ALARM', { 0: 'a', 1: 'b', 2: 'c' }), type: 'channel' } as never),
        ).toBe(false);
    });
});

describe('serviceMessageDevice', () => {
    it('names the nearest device above the Servicemeldung from its object', () => {
        expect(serviceMessageDevice(`${WTH2}.0.UNREACH_ALARM`, DEVICES.objects)).toEqual({
            id: WTH2,
            name: 'Thermostat Bad',
        });
    });

    it('takes the id without channel and data point when no device object is known', () => {
        expect(serviceMessageDevice('hm-rpc.1.00AA00000000AA.0.UNREACH_ALARM', {})).toEqual({
            id: 'hm-rpc.1.00AA00000000AA',
            name: '00AA00000000AA',
        });
    });

    it('takes the name in the host language from a name with one text per language', () => {
        const objects = {
            'x.dev': { _id: 'x.dev', type: 'device', common: { name: { en: 'Bath', de: 'Bad' } }, native: {} },
        } as unknown as Record<string, ioBroker.Object>;
        expect(serviceMessageDevice('x.dev.0.UNREACH_ALARM', objects)).toEqual({ id: 'x.dev', name: 'Bath' });
    });
});

describe('matching', () => {
    it('belongs to a bound Bedeutung whose id plus _ALARM is its id', () => {
        const bound = { erreichbarkeit: `${WTH2}.0.UNREACH`, batterieSchwach: `${WTH2}.0.LOW_BAT`, soll: undefined };
        expect(meaningOfServiceMessage(`${WTH2}.0.UNREACH_ALARM`, bound)).toBe('erreichbarkeit');
        expect(meaningOfServiceMessage(`${WTH2}.0.LOW_BAT_ALARM`, bound)).toBe('batterieSchwach');
        expect(meaningOfServiceMessage(`${WTH2}.0.CONFIG_PENDING_ALARM`, bound)).toBeUndefined();
    });

    it('belongs to a list device one of whose bound ids lies below its device', () => {
        const message = { device: { id: WTH2, name: 'Thermostat Bad' } };
        expect(belongsToDevice(message, [`${WTH2}.1.SET_POINT_TEMPERATURE`])).toBe(true);
        expect(belongsToDevice(message, [`${FALMOT}.0.UNREACH`, undefined])).toBe(false);
        // A device id that is only the beginning of another one's is not its prefix.
        expect(belongsToDevice({ device: { id: `${WTH2.slice(0, -1)}` } }, [`${WTH2}.0.UNREACH`])).toBe(false);
    });
});

describe('name, text and state', () => {
    it('is the data point name without _ALARM', () => {
        expect(serviceMessageName(`${WTH2}.0.CONFIG_PENDING_ALARM`)).toBe('CONFIG_PENDING');
    });

    it('knows a translation key for the known names only', () => {
        expect(knownServiceMessageKey('UNREACH')).toBe('heating_servicemeldung_unreach');
        expect(knownServiceMessageKey('STICKY_UNREACH')).toBe('heating_servicemeldung_sticky_unreach');
        expect(knownServiceMessageKey('LOW_BAT')).toBe('heating_servicemeldung_low_bat');
        expect(knownServiceMessageKey('LOWBAT')).toBe('heating_servicemeldung_low_bat');
        expect(knownServiceMessageKey('CONFIG_PENDING')).toBe('heating_servicemeldung_config_pending');
        expect(knownServiceMessageKey('UPDATE_PENDING')).toBe('heating_servicemeldung_update_pending');
        expect(knownServiceMessageKey('ERROR_NON_FLAT_POSITIONING')).toBeUndefined();
    });

    it('names the Meldungs cause of a known name; a name without one has none', () => {
        expect(knownServiceMessageCause('UNREACH')).toBe('unerreichbar');
        expect(knownServiceMessageCause('LOW_BAT')).toBe('batterieSchwach');
        expect(knownServiceMessageCause('LOWBAT')).toBe('batterieSchwach');
        expect(knownServiceMessageCause('CONFIG_PENDING')).toBe('konfigurationAusstehend');
        // An earlier failure and a pending update are state rows of the core, no Meldung.
        expect(knownServiceMessageCause('STICKY_UNREACH')).toBeUndefined();
        expect(knownServiceMessageCause('UPDATE_PENDING')).toBeUndefined();
        expect(knownServiceMessageCause('ERROR_NON_FLAT_POSITIONING')).toBeUndefined();
    });

    it('is open at 1, acknowledged at 2 and none otherwise', () => {
        expect(serviceMessageStatus(1)).toBe('offen');
        expect(serviceMessageStatus(2)).toBe('quittiert');
        expect(serviceMessageStatus(0)).toBeUndefined();
        expect(serviceMessageStatus(null)).toBeUndefined();
        expect(serviceMessageStatus('1')).toBeUndefined();
    });
});
