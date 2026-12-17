/**
 * The rows of „Noch offen“: what stands in the list, in which order and with which words.
 */
import '@/testing/hostWidgetClass';

import { beforeAll, describe, expect, it } from 'vitest';

import { speak } from '@/testing/hostLanguage';
import type { HouseDevice, HouseRoom } from '@/widgets/families/house/shared/deviceList';
import type { DeviceReports } from '@/widgets/families/house/shared/deviceReports';
import { houseSituation } from '@/widgets/families/house/shared/houseSituation';
import { openRows, type OpenRowsInput } from './openRows';

const NOW = new Date(2026, 10, 3, 22, 30).getTime();
const EVENING = new Date(2026, 10, 3, 21, 15).getTime();

const ROOMS: HouseRoom[] = [
    { id: 'galley', name: 'Galley', places: {} },
    { id: 'library', name: 'Library', places: {} },
    { id: 'nameless', name: '', places: {} },
];

/** A device that reports `val`; none for one without a value. */
interface Reporting {
    readonly device: HouseDevice;
    readonly val?: ioBroker.StateValue;
    readonly lc?: number;
}

const MAPPINGS = {
    window: { closed: [0], tilted: [1], open: [2] },
    light: { on: [true], off: [false] },
    smoke: { clear: [false], smoke: [true] },
    lock: { locked: ['LOCKED'], unlocked: ['UNLOCKED'] },
    temperature: undefined,
} as const;

const one = (
    kind: HouseDevice['kind'],
    id: string,
    room: string,
    name: string,
    val?: ioBroker.StateValue,
    lc = EVENING,
): Reporting =>
    ({
        device: {
            id,
            room,
            name,
            kind,
            oid: `demo.0.${id}`,
            ...(kind === 'temperature' ? {} : { mapping: MAPPINGS[kind] }),
        },
        ...(val === undefined ? {} : { val }),
        lc,
    }) as Reporting;

/** The rows of these devices, each as „title | detail“. */
function rowsOf(all: readonly Reporting[], input: Partial<OpenRowsInput> = {}, current = true): string[] {
    const reports = Object.fromEntries(
        all.map(({ device, val, lc }) => [
            device.oid,
            {
                state: val === undefined ? null : { val, ack: true, ts: NOW, lc, from: 'system.adapter.demo.0' },
                exists: true,
            },
        ]),
    ) as DeviceReports;
    const list = {
        version: 1 as const,
        building: 'house' as const,
        emergencyNumber: '112',
        unlockAllowed: false,
        rooms: ROOMS,
        devices: all.map(({ device }) => device),
        weather: { snowHours: 12 },
    };
    const situation = houseSituation(
        { kind: 'list', list, newer: false, dropped: 0 },
        { reports, current, allCurrent: current },
    );
    return openRows(
        { list, situation },
        { now: NOW, lang: 'en-GB', silent: new Set(), lingering: new Set(), ...input },
    ).map(({ title, detail }) => `${title} | ${detail}`);
}

beforeAll(() => speak('en'));

describe('the order', () => {
    it('is smoke, windows, front door, light, then what is not readable', () => {
        expect(
            rowsOf([
                one('light', 'lantern', 'galley', 'Lantern', true),
                one('lock', 'hatch', 'library', 'Hatch', 'UNLOCKED'),
                one('temperature', 'sensor', 'library', 'Sensor'),
                one('window', 'porthole', 'galley', 'Porthole', 2),
                one('smoke', 'detector', 'galley', 'Detector', true),
            ]),
        ).toEqual([
            'Smoke: Galley | Get out, call 112.',
            'Galley window | Open since 21:15',
            'Front door | Unlocked since 21:15',
            'Galley light | On since 21:15',
            'Library temperature | Reports nothing readable',
        ]);
    });

    it('leaves out what is closed, off or locked', () => {
        expect(
            rowsOf([
                one('light', 'lantern', 'galley', 'Lantern', false),
                one('lock', 'hatch', 'library', 'Hatch', 'LOCKED'),
                one('window', 'porthole', 'galley', 'Porthole', 0),
                one('smoke', 'detector', 'galley', 'Detector', false),
                one('temperature', 'sensor', 'library', 'Sensor', 20),
            ]),
        ).toEqual([]);
    });
});

describe('the name of a row', () => {
    it('is the name of the device where its room has more of its kind, open or not', () => {
        expect(
            rowsOf([
                one('light', 'lantern', 'galley', 'Lantern', true),
                one('light', 'stove', 'galley', 'Stove lamp', false),
                one('light', 'reading', 'library', 'Reading lamp', true),
            ]),
        ).toEqual(['Lantern | Galley · On since 21:15', 'Library light | On since 21:15']);
    });

    it('counts devices of one room and one name', () => {
        expect(
            rowsOf([
                one('window', 'left', 'galley', 'Porthole', 2),
                one('window', 'right', 'galley', 'Porthole', 1),
                one('window', 'hatch', 'galley', ' ', 2),
            ]),
        ).toEqual([
            'Porthole 1 | Galley · Open since 21:15',
            'Porthole 2 | Galley · Tilted since 21:15',
            'Window | Galley · Open since 21:15',
        ]);
    });

    it('tells doors apart by name and room', () => {
        expect(
            rowsOf([
                one('lock', 'hatch', 'library', 'Hatch', 'UNLOCKED'),
                one('lock', 'gate', 'galley', 'Gate', 'LOCKED'),
            ]),
        ).toEqual(['Hatch | Library · Unlocked since 21:15']);
    });

    it('does without the room where there is none', () => {
        expect(
            rowsOf([
                one('light', 'lantern', 'gone', 'Lantern', true),
                one('window', 'porthole', 'nameless', '', 2),
                one('smoke', 'detector', 'gone', 'Detector', true),
            ]),
        ).toEqual(['Smoke: Detector | Get out, call 112.', 'Window | Open since 21:15', 'Lantern | On since 21:15']);
    });

    it('names a place with several smoke detectors once', () => {
        expect(
            rowsOf([
                one('smoke', 'a', 'galley', 'Detector', true),
                one('smoke', 'b', 'galley', 'Second', true),
                one('smoke', 'c', 'gone', '', true),
            ]),
        ).toEqual(['Smoke: Galley | Get out, call 112.', 'Smoke | Get out, call 112.']);
    });
});

describe('since when', () => {
    const since = (lc: number): string =>
        rowsOf([one('light', 'lantern', 'galley', 'Lantern', true, lc)])[0].split('| ')[1];

    it('says the day where it was before today', () => {
        expect(since(new Date(2026, 10, 2, 23, 59).getTime())).toBe('On since 02/11, 23:59');
        expect(since(new Date(2026, 10, 3, 0, 0).getTime())).toBe('On since 00:00');
    });

    it('is left out where nobody knows it', () => {
        expect(since(0)).toBe('On');
        expect(since(NaN)).toBe('On');
    });

    it('bears a clock that is a little ahead, but names no moment to come', () => {
        expect(since(NOW + 2 * 60_000)).toBe('On since 22:32');
        expect(since(NOW + 60 * 60_000)).toBe('On');
    });
});

describe('a device that was operated', () => {
    const HOUSE = [
        one('light', 'lantern', 'galley', 'Lantern', false),
        one('light', 'stove', 'galley', 'Stove lamp', true),
        one('lock', 'hatch', 'library', 'Hatch', 'LOCKED'),
        one('window', 'porthole', 'galley', 'Porthole', 0),
    ];

    it('keeps its place while it lingers, and says what it is now', () => {
        expect(rowsOf(HOUSE, { lingering: new Set(['lantern', 'hatch', 'porthole', 'gone']) })).toEqual([
            'Galley window | Closed',
            'Front door | Locked',
            'Lantern | Galley · Off',
            'Stove lamp | Galley · On since 21:15',
        ]);
    });

    it('is no row of its own twice when it is open again', () => {
        expect(rowsOf(HOUSE, { lingering: new Set(['stove']) })).toEqual(['Stove lamp | Galley · On since 21:15']);
    });

    it('says that it did not react', () => {
        expect(rowsOf(HOUSE, { silent: new Set(['stove']) })).toEqual([
            'Stove lamp | Galley · No response · On since 21:15',
        ]);
    });

    it('says no more that it did not react once it did', () => {
        const gone = new Set(['lantern']);
        expect(rowsOf(HOUSE, { silent: gone, lingering: gone })[0]).toBe('Lantern | Galley · Off');
    });
});

describe('a lamp that stays on', () => {
    it('is no row', () => {
        const lamp = one('light', 'lantern', 'galley', 'Lantern', true);
        expect(rowsOf([{ ...lamp, device: { ...lamp.device, staysOn: true } as HouseDevice }])).toEqual([]);
    });
});
