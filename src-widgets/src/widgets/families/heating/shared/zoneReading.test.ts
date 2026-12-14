/**
 * Heizzonen-Lesung and Gerätelesung — what the bound data of one Heizzone or one device say, at the
 * module's interface: both read through the same reading (ADR-0121 Nachtrag 2026-11-27, ADR-0119
 * Nachtrag 2026-11-30).
 *
 * @module widgets/families/heating/shared/zoneReading.test
 * @remarks
 * Runs in the dom project (`DOM_TS_TESTS`): the display text of a neutral value is translated, and
 * the stub's `t` returns the key. Widget data and values are written by hand, as the host stores
 * and spreads them: `<id>.val`, `.q`, `.lc`, `.ts`.
 */
import { describe, expect, it } from 'vitest';

import { readMeaning, readZone, type MeaningReading, type StateValues } from './zoneReading';

import type { WidgetData } from '@iobroker/types-vis-2';

const WINDOW = 'dev.0.room.window';
const SETPOINT = 'dev.0.room.setpoint';

describe('state of a Bedeutung', () => {
    it('reads an empty id field and vis-2’s nothing_selected as unbound', () => {
        expect(readZone({}, {}).meaning('soll').kind).toBe('unbound');
        expect(readZone({ soll: 'nothing_selected' }, {}).meaning('soll').kind).toBe('unbound');
    });

    it('reads a bound data point without a value, and the host’s placeholder, as no value', () => {
        expect(readZone({ soll: SETPOINT }, {}).meaning('soll')).toMatchObject({ kind: 'noValue', id: SETPOINT });
        const placeholder = { [`${SETPOINT}.val`]: 'null', [`${SETPOINT}.q`]: 0 };
        expect(readZone({ soll: SETPOINT }, placeholder).meaning('soll').kind).toBe('noValue');
    });

    it('reads the device’s substitute value (q = 0x20) as not yet reported, whatever the value', () => {
        const values = { [`${SETPOINT}.val`]: 4.5, [`${SETPOINT}.q`]: 0x20 };
        const reading = readZone({ soll: SETPOINT }, values).meaning('soll');
        expect(reading.kind).toBe('notReported');
        expect(reading.number).toBeUndefined();
    });

    it('reads a reported value with when it last changed and was last reported', () => {
        const values = {
            [`${SETPOINT}.val`]: 21.5,
            [`${SETPOINT}.q`]: 0,
            [`${SETPOINT}.lc`]: 10,
            [`${SETPOINT}.ts`]: 20,
        };
        expect(readZone({ soll: SETPOINT }, values).meaning('soll')).toMatchObject({
            kind: 'reported',
            id: SETPOINT,
            value: 21.5,
            lc: 10,
            ts: 20,
        });
    });

    it('reads the binding of its entry number: the number before every suffix', () => {
        const data: WidgetData = { soll: 'other.0.setpoint', soll3: SETPOINT };
        const values = { [`${SETPOINT}.val`]: 19 };
        expect(readZone(data, values, 3).meaning('soll')).toMatchObject({ kind: 'reported', id: SETPOINT, value: 19 });
        expect(readZone(data, values).meaning('soll')).toMatchObject({ kind: 'noValue', id: 'other.0.setpoint' });
    });
});

describe('neutral value and display text', () => {
    const windowData = (mapping: unknown, object: unknown = { _id: WINDOW }): WidgetData => ({
        fenster: WINDOW,
        fensterObject: object,
        fensterZuordnung: mapping,
    });
    const reports = (value: unknown): StateValues => ({ [`${WINDOW}.val`]: value, [`${WINDOW}.q`]: 0 });

    it('reads several device values as one neutral value (n:1), compared as text', () => {
        const mapping = { zu: [0], offen: [1, 2] };
        expect(readZone(windowData(mapping), reports(2)).meaning('fenster').neutral).toBe('offen');
        expect(readZone(windowData(mapping), reports('1')).meaning('fenster').neutral).toBe('offen');
        expect(readZone(windowData(mapping), reports(0)).meaning('fenster').neutral).toBe('zu');
    });

    it('lets the first neutral value in catalogue order win where two list the same device value', () => {
        // The catalogue lists `zu` before `offen`; the stored order does not count.
        const mapping = { offen: [1], zu: [1] };
        expect(readZone(windowData(mapping), reports(1)).meaning('fenster').neutral).toBe('zu');
    });

    it('shows the neutral value’s label for a mapped value', () => {
        expect(readZone(windowData({ zu: [0], offen: [1] }), reports(1)).meaning('fenster').text).toBe(
            'heating_neutral_offen',
        );
    });

    it('falls back to the device value’s commonStates label, then to the raw value, without a mapping for it', () => {
        const object = { _id: WINDOW, commonStates: { 2: 'TILTED' } };
        const zone = (value: unknown): ReturnType<typeof readZone> =>
            readZone(windowData({ zu: [0], offen: [1] }, object), reports(value));
        expect(zone(2).meaning('fenster')).toMatchObject({ neutral: undefined, text: 'TILTED' });
        expect(zone(7).meaning('fenster')).toMatchObject({ neutral: undefined, text: '7' });
    });

    it('shows „–“ while nothing has reported, whatever the mapping', () => {
        const data = windowData({ zu: [0], offen: [1] });
        expect(readZone(data, {}).meaning('fenster')).toMatchObject({ neutral: undefined, text: '–' });
        expect(readZone(data, { [`${WINDOW}.val`]: 1, [`${WINDOW}.q`]: 0x20 }).meaning('fenster')).toMatchObject({
            neutral: undefined,
            text: '–',
        });
    });

    it('reads the mapping of its entry number', () => {
        const data: WidgetData = { fenster2: WINDOW, fensterZuordnung: { zu: [1] }, fenster2Zuordnung: { offen: [1] } };
        expect(readZone(data, reports(1), 2).meaning('fenster').neutral).toBe('offen');
    });
});

describe('number and unit', () => {
    it('gives a number only for a reported finite number, with the stored object’s unit', () => {
        const data: WidgetData = { ist: 'dev.0.t', istObject: { _id: 'dev.0.t', unit: '°F' } };
        expect(readZone(data, { 'dev.0.t.val': 70.5 }).meaning('ist')).toMatchObject({ number: 70.5, unit: '°F' });
        expect(readZone(data, { 'dev.0.t.val': 'warm' }).meaning('ist').number).toBeUndefined();
        expect(readZone(data, { 'dev.0.t.val': 70.5, 'dev.0.t.q': 0x20 }).meaning('ist').number).toBeUndefined();
        expect(readZone({ ist: 'dev.0.t' }, {}).meaning('ist').unit).toBeUndefined();
    });
});

describe('write value of a neutral value', () => {
    const MODE = 'dev.0.room.mode';

    it('writes the first device value of the neutral value’s list', () => {
        const data: WidgetData = { betriebsart: MODE, betriebsartZuordnung: { manuell: [1, 'MANU'], auto: [0] } };
        expect(readZone(data, {}).meaning('betriebsart').writeValue('manuell')).toBe(1);
    });

    it('writes nothing for „nicht vorhanden“ (empty list), an unmapped neutral value or an unbound Bedeutung', () => {
        const mapping = { aus: [], auto: [0] };
        const reading = readZone({ betriebsart: MODE, betriebsartZuordnung: mapping }, {}).meaning('betriebsart');
        expect(reading.writeValue('aus')).toBeUndefined();
        expect(reading.writeValue('manuell')).toBeUndefined();
        expect(
            readZone({ betriebsartZuordnung: mapping }, {}).meaning('betriebsart').writeValue('auto'),
        ).toBeUndefined();
    });
});

describe('writable', () => {
    const bound = (object: unknown, extra: WidgetData = {}): WidgetData => ({
        soll: SETPOINT,
        sollObject: object,
        ...extra,
    });

    it('is writable while bound and its own object does not forbid writing', () => {
        expect(readZone(bound({ _id: SETPOINT }), {}).meaning('soll').writable).toBe(true);
        expect(readZone(bound({ _id: SETPOINT, write: true }), {}).meaning('soll').writable).toBe(true);
    });

    it('is not writable while unbound', () => {
        expect(readZone({ sollObject: { _id: SETPOINT } }, {}).meaning('soll').writable).toBe(false);
    });

    it('is not writable while the stored object belongs to another id, or is missing', () => {
        expect(readZone(bound({ _id: 'other.0.setpoint' }), {}).meaning('soll').writable).toBe(false);
        expect(readZone(bound(undefined), {}).meaning('soll').writable).toBe(false);
    });

    it('is not writable for write: false', () => {
        expect(readZone(bound({ _id: SETPOINT, write: false }), {}).meaning('soll').writable).toBe(false);
    });

    it('is not writable for a display-only widget, also when a binding resolved onlyDisplay to text', () => {
        expect(readZone(bound({ _id: SETPOINT }, { onlyDisplay: true }), {}).meaning('soll').writable).toBe(false);
        expect(readZone(bound({ _id: SETPOINT }, { onlyDisplay: 'true' }), {}).meaning('soll').writable).toBe(false);
        expect(readZone(bound({ _id: SETPOINT }, { onlyDisplay: 'false' }), {}).meaning('soll').writable).toBe(true);
    });

    it('answers for the Bedeutung of its entry number', () => {
        const data: WidgetData = {
            soll: SETPOINT,
            sollObject: { _id: SETPOINT },
            soll3: 'x.0.s',
            soll3Object: { _id: 'y' },
        };
        expect(readZone(data, {}, 3).meaning('soll').writable).toBe(false);
        expect(readZone(data, {}).meaning('soll').writable).toBe(true);
    });
});

describe('valve mean of the zone', () => {
    /** Fixture: three entries, four valves — two in zone 3, one in zone 1, one without a zone reference. */
    const data: WidgetData = {
        eintragAnzahl: 3,
        ventilAnzahl: 4,
        ventil1: 'v.1',
        ventil1Zone: 3,
        ventil2: 'v.2',
        ventil2Zone: 1,
        ventil3: 'v.3',
        ventil4: 'v.4',
        ventil4Zone: 3,
    };
    const values = { 'v.1.val': 20, 'v.2.val': 100, 'v.3.val': 60, 'v.4.val': 40 };

    it('counts every bound valve without an entry number (single-room types)', () => {
        expect(readZone(data, values).valveMean).toBe(55);
    });

    it('counts with entry number 3 only the valves of zone 3; a valve without zone counts nowhere', () => {
        expect(readZone(data, values, 3).valveMean).toBe(30);
        expect(readZone(data, values, 1).valveMean).toBe(100);
        expect(readZone(data, values, 2).valveMean).toBeUndefined();
    });

    it('is undefined without a bound valve, null while no bound valve has reported a number', () => {
        expect(readZone({}, {}).valveMean).toBeUndefined();
        expect(readZone({ ventilAnzahl: 2, ventil2: 'v.2' }, { 'v.2.val': 1, 'v.2.q': 0x20 }).valveMean).toBeNull();
    });

    it('counts only the valves the counter covers', () => {
        expect(readZone({ ventilAnzahl: 1, ventil1: 'v.1', ventil2: 'v.2' }, values).valveMean).toBe(20);
    });
});

describe('Ventilzustand of each valve (ADR-0119 Nachtrag 2026-11-29)', () => {
    /** Two valves of zone 1; valve 1 with a bound and mapped Ventilzustand, valve 2 without one. */
    const data: WidgetData = {
        eintragAnzahl: 1,
        ventilAnzahl: 2,
        ventil1: 'v.1.LEVEL',
        ventil1Zone: 1,
        ventilZustand1: 'v.1.VALVE_STATE',
        ventilZustand1Object: { _id: 'v.1.VALVE_STATE', commonStates: { 0: 'STATE_NOT_AVAILABLE', 3: 'ADAPTION' } },
        ventilZustand1Zuordnung: { justiert: [4], adaption: [1, 2, 3], stoerung: [5, 6, 7] },
        ventil2: 'v.2.LEVEL',
        ventil2Zone: 1,
    };
    const values: StateValues = {
        'v.1.LEVEL.val': 20,
        'v.2.LEVEL.val': 40,
        'v.1.VALVE_STATE.val': 3,
        'v.1.VALVE_STATE.lc': 1000,
    };

    it('reads each valve’s Ventilzustand through its Wertezuordnung; the mean stays the openings’', () => {
        const zone = readZone(data, values, 1);
        const [first, second] = zone.valves;

        expect(first.condition).toMatchObject({ kind: 'reported', neutral: 'adaption', lc: 1000 });
        expect(second.condition.kind).toBe('unbound');
        expect(zone.valveMean).toBe(30);
    });

    it('shows an unmapped Ventilzustand by its value-list label and makes no neutral value of it', () => {
        const reading = readZone(data, { ...values, 'v.1.VALVE_STATE.val': 0 }).valves[0].condition;

        expect(reading.neutral).toBeUndefined();
        expect(reading.text).toBe('STATE_NOT_AVAILABLE');
    });
});

describe('point in time and duration of the one-field reading (ADR-0119 Nachtrag 2026-11-30)', () => {
    const POINT = 'dev.0.room.point';
    /** The field bound to `POINT` with the stored Wertezuordnung, the value reported (`undefined`: not reported). */
    const read = (
        field: 'urlaubEnde' | 'boostDauer' | 'boostRestzeit',
        mapping: unknown,
        val: unknown,
    ): MeaningReading => {
        const values: StateValues = val === undefined ? {} : { [`${POINT}.val`]: val, [`${POINT}.q`]: 0 };
        return readMeaning({ [field]: POINT, [`${field}Zuordnung`]: mapping }, values, field);
    };
    const local = (y: number, mo: number, d: number, h: number, mi: number): number =>
        new Date(y, mo - 1, d, h, mi).getTime();

    it.each([
        { format: 'timestamp', val: 1_767_225_600_000, time: 1_767_225_600_000 },
        { format: 'timestamp', val: 1_767_225_600, time: 1_767_225_600_000 },
        { format: 'timestamp', val: '1767225600', time: 1_767_225_600_000 },
        { format: 'iso', val: '2026-01-01T00:00:00.000Z', time: Date.UTC(2026, 0, 1) },
        { format: 'YYYY_MM_DD HH:mm', val: '2026_12_24 18:30', time: local(2026, 12, 24, 18, 30) },
        { format: 'YYYY_MM_DD HH:mm', val: 'soon', time: undefined },
        { format: 'iso', val: 'never', time: undefined },
        { format: 'timestamp', val: undefined, time: undefined },
    ])('reads $val in the time format $format as $time', ({ format, val, time }) => {
        expect(read('urlaubEnde', { zeitformat: format }, val).time).toBe(time);
    });

    it('has no point in time without a stored time format', () => {
        expect(read('urlaubEnde', {}, 1_767_225_600_000).time).toBeUndefined();
    });

    it.each([
        { unit: 's', val: 90, duration: 90_000 },
        { unit: 'min', val: 5, duration: 300_000 },
        { unit: 'min', val: 0, duration: 0 },
        { unit: 'min', val: 'five', duration: undefined },
        { unit: 's', val: undefined, duration: undefined },
    ])('reads $val in the unit $unit as $duration ms', ({ unit, val, duration }) => {
        expect(read('boostDauer', { einheit: unit }, val).duration).toBe(duration);
    });

    it('has no duration without a stored unit, nor for an unknown one', () => {
        expect(read('boostDauer', {}, 5).duration).toBeUndefined();
        expect(read('boostDauer', { einheit: 'h' }, 5).duration).toBeUndefined();
    });

    it('reads a remaining time by what its Wertezuordnung stores: a duration, or an end in time', () => {
        expect(read('boostRestzeit', { einheit: 'min' }, 3)).toMatchObject({ duration: 180_000, time: undefined });
        expect(read('boostRestzeit', { zeitformat: 'timestamp' }, 1_000_000_000_000)).toMatchObject({
            time: 1_000_000_000_000,
            duration: undefined,
        });
    });
});

const UNREACH = 'dev.0.thermostat.0.UNREACH';
const RSSI = 'dev.0.thermostat.0.RSSI_DEVICE';

/** One reported value: `val`, `q = 0`, `lc`. */
const reported = (id: string, val: unknown, lc = 10): StateValues =>
    ({ [`${id}.val`]: val, [`${id}.q`]: 0, [`${id}.lc`]: lc }) as StateValues;

describe('the Bedeutungen of a device (Gerätelesung)', () => {
    const DATA: WidgetData = {
        erreichbarkeit: UNREACH,
        erreichbarkeitObject: { _id: UNREACH },
        erreichbarkeitZuordnung: { erreichbar: [false], unerreichbar: [true] },
        funkGeraet: RSSI,
        funkGeraetObject: { _id: RSSI, unit: 'dBm' },
    };

    it('reads value, object, neutral value and lc of each bound Bedeutung', () => {
        const device = readZone(DATA, { ...reported(UNREACH, true, 42), ...reported(RSSI, -67) });

        expect(device.meaning('erreichbarkeit')).toMatchObject({
            kind: 'reported',
            value: true,
            neutral: 'unerreichbar',
            lc: 42,
            object: { _id: UNREACH },
        });
        expect(device.meaning('funkGeraet')).toMatchObject({ kind: 'reported', number: -67, unit: 'dBm' });
        expect(device.meaning('fehlercode').kind).toBe('unbound');
    });

    it('reads the device’s substitute value as not reported', () => {
        const device = readZone(DATA, { [`${UNREACH}.val`]: false, [`${UNREACH}.q`]: 0x20 });

        expect(device.meaning('erreichbarkeit')).toMatchObject({ kind: 'notReported', neutral: undefined });
    });

    it('reads entry n from its numbered keys, like the unnumbered device', () => {
        const numbered: WidgetData = {
            erreichbarkeit3: UNREACH,
            erreichbarkeit3Zuordnung: { erreichbar: [false], unerreichbar: [true] },
        };
        const values = reported(UNREACH, true, 42);

        expect(readZone(numbered, values, 3).meaning('erreichbarkeit')).toMatchObject({
            neutral: 'unerreichbar',
            lc: 42,
        });
        expect(readZone(numbered, values).meaning('erreichbarkeit').kind).toBe('unbound');
    });
});

describe('the valves of a device (Gerätelesung)', () => {
    it('reads every bound valve of a single device, in valve order', () => {
        const data: WidgetData = { ventilAnzahl: 3, ventil1: 'dev.0.v1', ventil3: 'dev.0.v3' };
        const device = readZone(data, { ...reported('dev.0.v1', 40), ...reported('dev.0.v3', 0) });

        expect(device.valves.map(({ m, level }) => [m, level])).toEqual([
            [1, 40],
            [3, 0],
        ]);
    });

    it('reads only the valves of entry n by the Kreiszuordnung', () => {
        const data: WidgetData = {
            eintragAnzahl: 2,
            ventilAnzahl: 2,
            ventil1: 'dev.0.v1',
            ventil1Zone: 2,
            ventil2: 'dev.0.v2',
            ventil2Zone: 1,
        };
        const values = { ...reported('dev.0.v1', 40), ...reported('dev.0.v2', 10) };

        expect(readZone(data, values, 2).valves.map(({ m }) => m)).toEqual([1]);
        expect(readZone(data, values, 1).valves.map(({ m }) => m)).toEqual([2]);
    });
});
