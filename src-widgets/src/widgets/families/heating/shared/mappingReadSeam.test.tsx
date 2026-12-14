/**
 * The Lese-Naht for a missing Wertezuordnung (ADR-0120 Nachtrag „Spec Stufe 1 schreiben“): a bound
 * Bedeutung without its stored mapping reads what the pick of that one field would have stored.
 *
 * @module widgets/families/heating/shared/mappingReadSeam.test
 * @remarks
 * The existing seam of the loading hook (`usePickedWidgetData`) over a fake socket built from the
 * heating test devices, with the reading the widget takes from the Raumthermostat's binding fields
 * (`oidPickFieldsOf`). Observed: what the widget reads, the stored data, the socket's writes.
 */
import { act, createElement, type FC } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Connection } from '@iobroker/gui-components';
import type { RxWidgetInfoGroup } from '@iobroker/types-vis-2';

import usePickedWidgetData from '@/core/fields/usePickedWidgetData';
import { NO_FIELD_DEFAULTS } from '@/core/util/fieldDefaults';
import { oidPickFieldsOf, type WidgetDataReading } from '@/core/fields/pickedWidgetData';
import {
    ANLAGE_WTH2,
    HEATING_TEST_PREFIX,
    heatingTestDevices,
    NEUTRAL_PAIR_DEVICE,
} from '@/testing/heatingTestDevices';
import { createTestRoot } from '@/testing/testRoots';
import { heatingBindingFields } from './bindingFields';
import { BOOST_HOLIDAY, DEVICE, ROOM_THERMOSTAT } from './meaningCatalog';

import type { MeaningSubset } from './meaningCatalog';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const WTH2 = `${HEATING_TEST_PREFIX}${ANLAGE_WTH2.id}`;
const MODE = `${WTH2}.1.SET_POINT_MODE`;

/** The reading a widget takes from the binding fields of a subset. */
const readingOf = (subset: MeaningSubset): WidgetDataReading => {
    const groups: RxWidgetInfoGroup[] = [{ name: 'binding', fields: heatingBindingFields(subset) }];
    return { oidPickFields: oidPickFieldsOf(groups), defaults: NO_FIELD_DEFAULTS };
};
const READING = readingOf(ROOM_THERMOSTAT);

/** A fake socket over the test devices; the writes must stay uncalled. */
const fakeSocket = (): {
    getObject: ReturnType<typeof vi.fn>;
    setObject: ReturnType<typeof vi.fn>;
    setState: ReturnType<typeof vi.fn>;
} => {
    const { objects } = heatingTestDevices();
    return {
        getObject: vi.fn((id: string): Promise<unknown> => Promise.resolve(objects[id])),
        setObject: vi.fn(),
        setState: vi.fn(),
    };
};

const unmounts: (() => void)[] = [];

afterEach(() => {
    unmounts.splice(0).forEach(unmount => unmount());
});

/** Renders the hook over `data` until its object reads have landed; returns what the widget reads. */
const readThrough = async (
    data: Record<string, unknown>,
    socket: ReturnType<typeof fakeSocket>,
    reading: WidgetDataReading = READING,
): Promise<Record<string, unknown>> => {
    const captured: { current?: Record<string, unknown> } = {};
    const Probe: FC = () => {
        captured.current = usePickedWidgetData(data, reading, socket as unknown as Connection);
        return null;
    };
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createTestRoot(container);
    await act(async () => {
        root.render(createElement(Probe));
        await new Promise(resolve => setTimeout(resolve, 0));
    });
    unmounts.push(() => act(() => root.unmount()));
    return captured.current!;
};

describe('Lese-Naht — a bound Bedeutung without its Wertezuordnung', () => {
    it('reads the mapping the pick of that field would have stored, and writes nothing', async () => {
        const stored = Object.freeze({ betriebsart: MODE });
        const socket = fakeSocket();

        const read = await readThrough(stored, socket);

        expect(read.betriebsartZuordnung).toEqual({ auto: [0], manuell: [1], urlaub: [2] });
        expect(stored).toEqual({ betriebsart: MODE });
        expect(socket.setObject).not.toHaveBeenCalled();
        expect(socket.setState).not.toHaveBeenCalled();
    });

    it('fills no other Bedeutung of the device', async () => {
        const read = await readThrough({ betriebsart: MODE }, fakeSocket());

        expect(Object.keys(read).sort()).toEqual(['betriebsart', 'betriebsartObject', 'betriebsartZuordnung']);
    });

    it('reads the derived mapping for a Bedeutung with its own object but no mapping, keeping the object', async () => {
        // E.g. after the user removed the last chip of a picked Bedeutung: the key is gone.
        const own = Object.freeze({ _id: MODE, type: 'number', commonStates: { 0: 'AUTO-MODE' } });
        const stored = Object.freeze({ betriebsart: MODE, betriebsartObject: own });
        const socket = fakeSocket();

        const read = await readThrough(stored, socket);

        expect(read.betriebsartZuordnung).toEqual({ auto: [0], manuell: [1], urlaub: [2] });
        expect(read.betriebsartObject).toBe(own);
        expect(socket.setObject).not.toHaveBeenCalled();
        expect(socket.setState).not.toHaveBeenCalled();
    });

    it('reads the mapping of a mode command from its labels, whatever its role (ADR-0119 Nachtrag K5)', async () => {
        const command = `${HEATING_TEST_PREFIX}${NEUTRAL_PAIR_DEVICE.binding.betriebsartSetzen}`;
        const stored = Object.freeze({ betriebsartSetzen: command });
        const socket = fakeSocket();

        const read = await readThrough(stored, socket);

        expect(read.betriebsartSetzenZuordnung).toEqual({ auto: [0], manuell: [1] });
        expect(stored).toEqual({ betriebsartSetzen: command });
        expect(socket.setObject).not.toHaveBeenCalled();
        expect(socket.setState).not.toHaveBeenCalled();
    });

    it('keeps a stored mapping', async () => {
        const own = { auto: [1], manuell: [0] };

        const read = await readThrough({ betriebsart: MODE, betriebsartZuordnung: own }, fakeSocket());

        expect(read.betriebsartZuordnung).toEqual(own);
    });
});

describe('Lese-Naht — the Bedeutungen of stage 3 without object and mapping', () => {
    const MAINTENANCE = `${WTH2}.0`;

    it('reads object and mapping of the maintenance Bedeutungen of a device like their pick, and writes nothing', async () => {
        const stored = Object.freeze({
            erreichbarkeit: `${MAINTENANCE}.UNREACH`,
            konfigurationAusstehend: `${MAINTENANCE}.CONFIG_PENDING`,
            funkGeraet: `${MAINTENANCE}.RSSI_DEVICE`,
            dutyCycle: `${MAINTENANCE}.DUTY_CYCLE`,
            firmware: `${MAINTENANCE}.UPDATE_PENDING`,
            frostschutz: `${WTH2}.1.FROST_PROTECTION`,
            fehlercode: `${MAINTENANCE}.RSSI_PEER`,
        });
        const socket = fakeSocket();

        const read = await readThrough(stored, socket, readingOf(DEVICE));

        expect(read.konfigurationAusstehendZuordnung).toEqual({ ausstehend: [true], ok: [false] });
        expect(read.dutyCycleZuordnung).toEqual({ erreicht: [true], ok: [false] });
        expect(read.firmwareZuordnung).toEqual({ verfuegbar: [true], aktuell: [false] });
        expect(read.frostschutzZuordnung).toEqual({ aktiv: [true], aus: [false] });
        // RSSI_PEER is no error code: the Bedeutung's own preset, as its pick stores it.
        expect(read.fehlercodeZuordnung).toEqual({ keiner: [0] });
        expect((read.funkGeraetObject as { _id?: string })._id).toBe(`${MAINTENANCE}.RSSI_DEVICE`);
        expect(read.funkGeraetZuordnung).toBeUndefined();
        expect(read.funkZentrale).toBeUndefined();
        expect(socket.setObject).not.toHaveBeenCalled();
        expect(socket.setState).not.toHaveBeenCalled();
    });

    it('reads the time format of the Urlaub start and the object of the holiday temperature', async () => {
        const stored = Object.freeze({
            urlaubBeginn: `${WTH2}.1.PARTY_TIME_START`,
            urlaubTemperatur: `${WTH2}.1.PARTY_SET_POINT_TEMPERATURE`,
        });

        const read = await readThrough(stored, fakeSocket(), readingOf(BOOST_HOLIDAY));

        expect(read.urlaubBeginnZuordnung).toEqual({ zeitformat: 'YYYY_MM_DD HH:mm' });
        expect((read.urlaubTemperaturObject as { _id?: string })._id).toBe(`${WTH2}.1.PARTY_SET_POINT_TEMPERATURE`);
        expect(Object.keys(read).sort()).toEqual([
            'urlaubBeginn',
            'urlaubBeginnObject',
            'urlaubBeginnZuordnung',
            'urlaubTemperatur',
            'urlaubTemperaturObject',
        ]);
    });
});
