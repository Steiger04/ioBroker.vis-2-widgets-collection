/**
 * The device above an object id, at its interface.
 *
 * @module widgets/families/heating/shared/objectName.test
 */
import { describe, expect, it } from 'vitest';

import { deviceAbove } from './objectName';

/** An object of a type, named. */
const objectOf = (type: ioBroker.ObjectType, name: ioBroker.StringOrTranslated): ioBroker.Object =>
    ({ type, common: { name } }) as unknown as ioBroker.Object;

describe('deviceAbove', () => {
    const objects: Record<string, ioBroker.Object> = {
        'hm-rpc.1.DEV': objectOf('device', { en: 'Bath', de: 'Bad' }),
        'hm-rpc.1.DEV.1': objectOf('channel', 'Thermostat Bad:1'),
    };

    it('finds the nearest device above, past the channel, named in English without a host', () => {
        expect(deviceAbove('hm-rpc.1.DEV.1.SET_POINT_TEMPERATURE', id => objects[id])).toEqual({
            id: 'hm-rpc.1.DEV',
            name: 'Bath',
        });
    });

    it('has no device where none above is known', () => {
        expect(deviceAbove('hm-rpc.1.OTHER.1.STATE', id => objects[id])).toBeUndefined();
    });

    it('names a device without a name with empty text', () => {
        expect(deviceAbove('a.dev.0.STATE', id => (id === 'a.dev' ? objectOf('device', '') : undefined))).toEqual({
            id: 'a.dev',
            name: '',
        });
    });
});
