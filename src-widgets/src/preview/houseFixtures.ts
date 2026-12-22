/**
 * The data of the house scenes: an invented house and the ioBroker behind it.
 *
 * @module preview/houseFixtures
 * @remarks
 * The Haus-Widgets follow their device list over the socket and take nothing from the scene's values, so a scene
 * hands them a socket that holds the list and answers for its devices. Every room has its place in all three
 * Bauformen as far as there are places.
 *
 * What the picture depends on can be asked for in the address of the page, to see the same house in every light:
 * `building=house|bungalow|flat`, `time=day|evening|night`, `state=open|calm|smoke|offline|empty`, `location=none`,
 * `season=spring|summer|autumn|winter`, `weather=clear|clouds|rain|snow|hail`, `snow=<centimetres>`, `names=long`,
 * `lamps=<number>` more lamps in the hall, `lit=<rooms>` rooms with their lamp on besides (the scene of a room: its own),
 * `unlock=yes` the front door may be unlocked, `outdoors=terrace,garden` the rooms outside (the terrace of a flat is its balcony), `bare=yes` without a device there, `leaf=1|2` their doors
 * tilted or open, `fire=<room>` where the smoke is, `mute=<room>` a lamp that does not react, `unrecorded=<rooms>` and
 * `refused=<rooms>` rooms whose devices are not recorded or whose recording cannot be read, `answer=<ms>` the time a
 * recording takes. `beds=34,x,-,v` the beds by the moisture of their soil in percent: not readable, without a data point
 * and without one. `water=12,on,late,off,x,stuck,-` their valves: how many minutes the water still runs, running without
 * saying so, running for longer than the bed is to have, closed, not readable, told to close without an answer, and none. `mowers=mowing:63,docked` the mowers by their
 * state, which may be one that is not assigned, and their battery in percent; they go where they are sent unless
 * `mute=mower`. `barrels=72,x,-` the rain barrels by their level in percent: not readable, and without a data point.
 * `winter=yes` the winter break. `pictures=drawn` the drawn pictures instead of those in 3D. The scene of the garden has
 * its places outside, three beds with valves, a mower and a rain barrel unless told otherwise. The devices do what they
 * are told.
 */
import { useEffect, useState } from 'react';

import {
    DEVICE_LIST_VERSION,
    HOUSE_STATE_ID,
    type DeviceList,
    type HouseDevice,
    type HouseRoom,
} from '@/widgets/families/house/shared/deviceList';
import type { BarrelDevice, BedDevice, MowerDevice } from '@/widgets/families/house/shared/gardenDevices';
import type { Refusal } from '@/widgets/families/house/shared/rendering/studio/pictureOrder';
import { useStudioRefusal } from '@/widgets/families/house/shared/rendering/studio/StudioContext';
import type { Completion } from './types';

/** The clock of the scenes by the season and the light outside: the evening lies half an hour before sunset in Berlin. */
const TIMES = {
    autumn: {
        day: '2026-09-04T13:10:00+02:00',
        evening: '2026-09-04T19:20:00+02:00',
        night: '2026-09-04T22:30:00+02:00',
    },
    winter: {
        day: '2026-01-14T12:30:00+01:00',
        evening: '2026-01-14T15:50:00+01:00',
        night: '2026-01-14T19:30:00+01:00',
    },
    spring: {
        day: '2026-04-20T13:10:00+02:00',
        evening: '2026-04-20T19:45:00+02:00',
        night: '2026-04-20T22:50:00+02:00',
    },
    summer: {
        day: '2026-07-04T13:10:00+02:00',
        evening: '2026-07-04T21:00:00+02:00',
        night: '2026-07-05T00:20:00+02:00',
    },
} as const;

const BERLIN = { latitude: 52.52, longitude: 13.405 };

const asked = new URLSearchParams(location.search);

/** One of some values as the address of the page names it, else the first. */
const choice = <Value extends string>(name: string, values: readonly [Value, ...Value[]]): Value =>
    values.find(value => value === asked.get(name)) ?? values[0];

const building = choice('building', ['house', 'bungalow', 'flat']);
const state = choice('state', ['open', 'calm', 'smoke', 'offline', 'empty']);

/** The clock of the scene. */
export const HOUSE_NOW = Date.parse(
    TIMES[choice('season', ['autumn', 'winter', 'spring', 'summer'])][choice('time', ['night', 'evening', 'day'])],
);

/** The snow depth in centimetres; none without it in the address. */
const snowDepth = asked.get('snow');

/** A room: its name and its place in the house, the bungalow and the flat. */
const room = (id: string, name: string, ...[house, bungalow, flat]: (string | undefined)[]): HouseRoom => ({
    id,
    name: asked.get('names') === 'long' ? `${name} of the grandparents upstairs` : name,
    places: { ...(house && { house }), ...(bungalow && { bungalow }), ...(flat && { flat }) },
});

/** Whether the garden is what the scene is about. */
const isGarden = asked.get('scene') === 'house-garden';

/** Whether the pictures are the drawn ones. */
const isDrawn = asked.get('pictures') === 'drawn';

/** The rooms outside the walls. */
const outdoors = (asked.get('outdoors') ?? (isGarden ? 'terrace,garden' : '')).split(',');

/** What the beds report, one after the other. */
const soils = (asked.get('beds') ?? (isGarden ? '34,14,41' : '')).split(',').filter(Boolean);

/** What their valves report, one after the other. */
const water = (asked.get('water') ?? (isGarden ? 'off,off,off' : '')).split(',');

/** What the mowers report, one after the other: the state and the battery. */
const mowing = (asked.get('mowers') ?? (isGarden ? 'mowing:63' : ''))
    .split(',')
    .filter(Boolean)
    .map(mower => mower.split(':'));

/** What the rain barrels report, one after the other. */
const levels = (asked.get('barrels') ?? (isGarden ? '72' : '')).split(',').filter(Boolean);

const ROOMS: readonly HouseRoom[] = [
    room('study', 'Study', 'attic'),
    room('bath', 'Bathroom', 'upperLeft', 'left', 'left'),
    room('bedroom', 'Bedroom', 'upperMiddle', 'farLeft', 'middle'),
    room('children', 'Children', 'upperRight', undefined, 'right'),
    room('kitchen', 'Kitchen', 'lowerLeft', 'middle', 'farLeft'),
    room('hall', 'Hall', 'besideDoor', 'besideDoor'),
    room('living', 'Living room', 'lowerRight', 'right', 'farRight'),
    room('laundry', 'Laundry', 'cellar'),
    room('garage', 'Garage', 'garage', 'garage'),
    ...[
        room('terrace', building === 'flat' ? 'Balcony' : 'Terrace', 'terrace', 'terrace', 'balcony'),
        room('garden', 'Garden', 'garden', 'garden'),
    ].filter(({ id }) => outdoors.includes(id)),
];

/** The temperature of each room that has a sensor, in °C. */
const TEMPERATURES: Readonly<Record<string, number>> = {
    study: 21,
    bath: 20.1,
    bedroom: 16.8,
    children: 20.4,
    kitchen: 20.9,
    living: 21.5,
    laundry: 15.2,
    terrace: 19.4,
    garden: 17.8,
};

const DEVICES: readonly HouseDevice[] = ROOMS.filter(({ id }) => !(asked.has('bare') && outdoors.includes(id)))
    .flatMap(({ id }): HouseDevice[] => [
        {
            id: `${id}-light`,
            room: id,
            name: 'Lamp',
            kind: 'light',
            oid: `demo.0.${id}.light`,
            mapping: { on: [true], off: [false] },
        },
        {
            id: `${id}-window`,
            room: id,
            name: 'Window',
            kind: 'window',
            oid: `demo.0.${id}.window`,
            mapping: { closed: [0], tilted: [1], open: [2] },
        },
        {
            id: `${id}-smoke`,
            room: id,
            name: 'Smoke detector',
            kind: 'smoke',
            oid: `demo.0.${id}.smoke`,
            mapping: { clear: [false], smoke: [true] },
        },
        ...(id in TEMPERATURES
            ? [
                  {
                      id: `${id}-temperature`,
                      room: id,
                      name: 'Sensor',
                      kind: 'temperature',
                      oid: `demo.0.${id}.temperature`,
                  } as const,
              ]
            : []),
    ])
    .concat(
        Array.from({ length: Number(asked.get('lamps')) || 0 }, (_, index) => ({
            id: `lamp-${index}`,
            room: 'hall',
            name: `Lamp ${index + 1}`,
            kind: 'light',
            oid: `demo.0.lamp-${index}`,
            mapping: { on: [true], off: [false] },
        })),
        {
            id: 'door',
            room: 'hall',
            name: 'Front door',
            kind: 'lock',
            oid: 'demo.0.door',
            mapping: { locked: [true], unlocked: [false] },
            checked: true,
        },
    );

const BED_NAMES = ['Tomatoes', 'Salad', 'Flowers', 'Herbs', 'Strawberries', 'Pumpkins'];

const BEDS: readonly BedDevice[] = soils.map((soil, index): BedDevice => {
    const of = (part: string): string => `demo.0.bed-${index}.${part}`;
    return {
        id: `bed-${index}`,
        room: building === 'flat' ? 'terrace' : 'garden',
        name: `${BED_NAMES[index % BED_NAMES.length]}${asked.get('names') === 'long' ? ' beside the old greenhouse' : ''}`,
        kind: 'bed',
        ...(soil === '-' || soil === 'v' ? {} : { moisture: { oid: of('soil') } }),
        ...((water[index] ?? '-') === '-'
            ? {}
            : {
                  valve: { oid: of('valve'), mapping: { open: [true], closed: [false] } },
                  start: {
                      form: 'duration',
                      oid: of('run'),
                      duration: { unit: 'min', written: 'number' },
                      ends: 'adapter',
                  },
                  stop: { oid: of('halt'), value: true },
                  remaining: { oid: of('left'), form: 'min' },
              }),
        minutes: 15,
        tooLongAfter: 60,
    };
});

const MOWER_STATES = ['mowing', 'returning', 'docked', 'ready', 'paused', 'stuck', 'off'] as const;

const MOWERS: readonly MowerDevice[] = mowing.map(([, battery], index) => ({
    id: `mower-${index}`,
    room: building === 'flat' ? 'terrace' : 'garden',
    name: `${['Mower', 'Second mower', 'Third mower'][index % 3]}${asked.get('names') === 'long' ? ' behind the old greenhouse' : ''}`,
    kind: 'mower',
    state: {
        oid: `demo.0.mower-${index}.state`,
        mapping: Object.fromEntries(MOWER_STATES.map(one => [one, [one]])),
    },
    go: { oid: `demo.0.mower-${index}.action`, value: 'START' },
    dock: { oid: `demo.0.mower-${index}.action`, value: 'PARK' },
    ...(battery ? { battery: `demo.0.mower-${index}.battery` } : {}),
}));

const BARRELS: readonly BarrelDevice[] = levels.map((level, index) => ({
    id: `barrel-${index}`,
    room: building === 'flat' ? 'terrace' : 'garden',
    name: `${['Rain barrel', 'Butt', 'Cistern'][index % 3]}${asked.get('names') === 'long' ? ' behind the old greenhouse' : ''}`,
    kind: 'barrel',
    ...(level === '-' ? {} : { level: { oid: `demo.0.barrel-${index}.level` } }),
}));

const LIST: DeviceList = {
    version: DEVICE_LIST_VERSION,
    building,
    emergencyNumber: '112',
    unlockAllowed: asked.get('unlock') === 'yes',
    rooms: ROOMS,
    devices: [...DEVICES, ...BEDS, ...MOWERS, ...BARRELS],
    ...(asked.get('winter') === 'yes' ? { winterBreak: true as const } : {}),
    ...(isDrawn ? { renderedPictures: false as const } : {}),
    weather: {
        condition: {
            oid: 'demo.0.weather',
            mapping: { clear: ['clear'], clouds: ['clouds'], rain: ['rain'], snow: ['snow'], hail: ['hail'] },
        },
        ...(snowDepth ? { snowDepth: 'demo.0.snow', snowDepthUnit: 'cm' } : {}),
        snowHours: 12,
    },
};

/** The rooms whose lamp is on besides those of the evening at home; a room that is seen alone has light. */
const lit = (asked.get('lit') ?? (asked.get('scene') === 'house-room' ? (asked.get('room') ?? 'bedroom') : ''))
    .split(',')
    .filter(Boolean);

/** What is not at rest, by data point. */
const OPEN: Readonly<Record<string, ioBroker.StateValue>> = {
    'demo.0.kitchen.light': true,
    'demo.0.study.light': true,
    'demo.0.laundry.light': true,
    ...Object.fromEntries(lit.map(id => [`demo.0.${id}.light`, true])),
    'demo.0.bedroom.window': 2,
    'demo.0.bath.window': 1,
    ...Object.fromEntries(
        outdoors.flatMap(id => [
            [`demo.0.${id}.light`, true],
            [`demo.0.${id}.window`, Number(asked.get('leaf')) || 0],
        ]),
    ),
    'demo.0.door': false,
};
const SMOKE: Readonly<Record<string, ioBroker.StateValue>> = {
    ...Object.fromEntries(ROOMS.map(({ id }) => [`demo.0.${id}.light`, true])),
    [`demo.0.${asked.get('fire') ?? 'kitchen'}.smoke`]: true,
    'demo.0.bedroom.window': 2,
    'demo.0.door': false,
};

/** When a light was on, a window open and the front door not locked in the last 24 hours: hours before now. */
const PERIODS: Readonly<Record<string, readonly (readonly [number, number])[]>> = {
    'demo.0.study.light': [
        [14.2, 10.5],
        [9.4, 5.6],
        [2.4, 0],
    ],
    'demo.0.bath.light': [
        [23.1, 22.6],
        [16.4, 15.6],
        [3.2, 2.9],
        [1.1, 0.6],
    ],
    'demo.0.bedroom.light': [
        [22.7, 22.1],
        [16.6, 16.2],
    ],
    'demo.0.children.light': [
        [16.1, 15.1],
        [4.6, 2.1],
    ],
    'demo.0.kitchen.light': [
        [26, 23.3],
        [16, 14.8],
        [10.2, 9.6],
        [4.2, 0],
    ],
    'demo.0.hall.light': [
        [23.4, 23],
        [15.2, 14.7],
        [5.3, 4.9],
    ],
    'demo.0.living.light': [
        [26, 22.5],
        [3.4, 0.8],
    ],
    'demo.0.laundry.light': [[0.7, 0]],
    'demo.0.bath.window': [
        [15.6, 14.9],
        [0.5, 0],
    ],
    'demo.0.bedroom.window': [
        [15.9, 13.2],
        [1.4, 0],
    ],
    'demo.0.kitchen.window': [[9.5, 8.8]],
    'demo.0.door': [
        [15, 14.6],
        [5.4, 5.2],
        [0.9, 0],
    ],
};

/** The periods of each of the `lamps=`: on for half an hour every two hours. */
const LAMP_PERIODS = Array.from({ length: 12 }, (_, index): [number, number] => [23 - 2 * index, 22.5 - 2 * index]);

/** The rooms whose devices are not recorded, and those whose recording cannot be read: `unrecorded=`, `refused=`. */
const unrecorded = asked.get('unrecorded')?.split(',') ?? [];
const refused = asked.get('refused')?.split(',') ?? [];
const roomOf = (id: string): string => id.split('.')[2];

/** What the devices were told or reported since. */
const changed = new Map<string, ioBroker.StateValue>();

const valueOf = (id: string): ioBroker.StateValue => {
    const now = changed.get(id);
    if (now !== undefined) {
        return now;
    }
    if (id === HOUSE_STATE_ID) {
        return state === 'empty' ? null : JSON.stringify(LIST);
    }
    if (id === 'demo.0.weather') {
        return choice('weather', ['clear', 'clouds', 'rain', 'snow', 'hail']);
    }
    if (id === 'demo.0.snow') {
        return Number(snowDepth);
    }
    if (id.endsWith('.soil')) {
        const soil = Number(soils[Number(roomOf(id).slice('bed-'.length))]);
        return Number.isNaN(soil) ? null : soil;
    }
    const ofValve = /^demo\.0\.bed-(\d+)\.(valve|left|halt)$/.exec(id);
    if (ofValve) {
        const its = water[Number(ofValve[1])];
        return {
            valve: its === 'x' ? null : its !== 'off',
            left: Number(its) || 0,
            halt: its === 'stuck',
        }[ofValve[2] as 'valve' | 'left' | 'halt'];
    }
    const ofMower = /^demo\.0\.mower-(\d+)\.(state|battery)$/.exec(id);
    if (ofMower) {
        const [its, battery] = mowing[Number(ofMower[1])];
        return ofMower[2] === 'state' ? its : Number(battery);
    }
    if (id.endsWith('.level')) {
        const level = Number(levels[Number(roomOf(id).slice('barrel-'.length))]);
        return Number.isNaN(level) ? null : level;
    }
    if (id.endsWith('.temperature')) {
        return TEMPERATURES[roomOf(id)];
    }
    const reported = { open: OPEN, smoke: SMOKE, calm: {}, offline: OPEN, empty: {} }[state] as typeof OPEN;
    return reported[id] ?? (id === 'demo.0.door' ? true : id.endsWith('.window') ? 0 : false);
};

/** The records of a data point: its periods, then what it reports now. */
const recordsOf = (id: string): { ts: number; val: ioBroker.StateValue; ack: true }[] => {
    const isDoor = id === 'demo.0.door';
    const open = isDoor ? false : id.endsWith('.window') ? 2 : true;
    const closed = isDoor ? true : id.endsWith('.window') ? 0 : false;
    const at = (hours: number, val: ioBroker.StateValue): { ts: number; val: ioBroker.StateValue; ack: true } => ({
        ts: HOUSE_NOW - hours * 3_600_000,
        val,
        ack: true,
    });
    const records = [
        at(90, closed),
        ...(PERIODS[id] ?? (id.includes('.lamp-') ? LAMP_PERIODS : [])).flatMap(([from, to]) => [
            at(from, open),
            ...(to ? [at(to, closed)] : []),
        ]),
    ];
    const last = records[records.length - 1];
    const now = valueOf(id);
    return last.val === now ? records : [...records, at(0.2, now)];
};

/** When a device was told or reported something last: each a moment after the one before. */
const moments = new Map<string, number>();
let reports = 0;

/** A valve that was told to close and does not answer: since when its water runs, and when it was told. */
const STUCK = { since: HOUSE_NOW - 24 * 60_000, told: HOUSE_NOW - 4 * 60_000 } as const;

/** Since when the water of a valve runs that is open for too long. */
const LATE_SINCE = HOUSE_NOW - 92 * 60_000;

const stateOf = (id: string): ioBroker.State => ({
    val: valueOf(id),
    ack: !(id.endsWith('.halt') && valueOf(id) === true),
    ts: moments.get(id) ?? (id.endsWith('.halt') ? STUCK.told : HOUSE_NOW),
    lc:
        id.endsWith('.valve') && !changed.has(id)
            ? water[Number(roomOf(id).slice('bed-'.length))] === 'late'
                ? LATE_SINCE
                : STUCK.since
            : (moments.get(id) ??
              (/\.(light|window|door)$/.test(id) ? (recordsOf(id).at(-1)?.ts ?? HOUSE_NOW) : HOUSE_NOW)),
    q: 0,
    from: 'demo',
});

/** Those who listen to the devices. `window.__houseReport(id, value)` lets one report, to watch a change. */
const listeners = new Map<string, (id: string, state: ioBroker.State) => void>();
const report = (id: string, value: ioBroker.StateValue): void => {
    changed.set(id, value);
    reports += 1;
    moments.set(id, HOUSE_NOW + reports);
    listeners.get(id)?.(id, stateOf(id));
};
(window as unknown as { __houseReport: typeof report }).__houseReport = report;

/** When the history instance has answered what it was asked before: it answers one after the other, each in `answer=` ms. */
let answered = Promise.resolve();
const inTurn = (): Promise<void> => {
    const ms = Number(asked.get('answer')) || 0;
    answered = answered.then(() => (ms ? new Promise(done => setTimeout(done, ms)) : undefined));
    return answered;
};

/** The socket of the scenes: the device list, its devices and the location of the system. */
export const houseSocket = (): Record<string, unknown> => ({
    // The theme is read over the same socket and holds nothing here.
    getState: (id: string) => Promise.resolve(id === HOUSE_STATE_ID || id.startsWith('demo.') ? stateOf(id) : null),
    subscribeState: (id: string, handler: (id: string, state: ioBroker.State) => void) => {
        if (id.startsWith('demo.')) {
            listeners.set(id, handler);
            handler(id, stateOf(id));
        }
        return Promise.resolve();
    },
    setState: (id: string, value: ioBroker.StateValue) => {
        const ofBed = /^demo\.0\.bed-(\d+)\.(run|halt)$/.exec(id);
        const ofMower = /^demo\.0\.mower-(\d+)\.action$/.exec(id);
        if (ofBed) {
            const of = (part: string): string => `demo.0.bed-${ofBed[1]}.${part}`;
            report(id, value);
            if (water[Number(ofBed[1])] !== 'stuck') {
                setTimeout(() => {
                    report(of('left'), ofBed[2] === 'run' ? value : 0);
                    report(of('valve'), ofBed[2] === 'run');
                }, 900);
            }
        } else if (ofMower && asked.get('mute') !== 'mower') {
            const tells = (state: string): void => report(`demo.0.mower-${ofMower[1]}.state`, state);
            if (value === 'START') {
                setTimeout(tells, 900, 'mowing');
            } else {
                setTimeout(tells, 900, 'returning');
                setTimeout(tells, 6_000, 'docked');
            }
        } else if (id !== `demo.0.${asked.get('mute')}.light`) {
            setTimeout(() => report(id, value), 80);
        }
        return Promise.resolve();
    },
    getObject: (id: string) =>
        Promise.resolve({
            _id: id,
            type: 'state',
            common: {
                name: id,
                ...(id.endsWith('.temperature') ? { unit: '°C' } : {}),
                ...(/\.(soil|level)$/.test(id) ? { unit: '%' } : {}),
                ...(id.endsWith('.run') ? { type: 'number' } : id.endsWith('.halt') ? { type: 'boolean' } : {}),
                ...(unrecorded.includes(roomOf(id)) ? {} : { custom: { 'history.0': { enabled: true } } }),
            },
            native: {},
        }),
    getHistory: async (
        id: string,
        { start = 0, end = HOUSE_NOW, count, returnNewestEntries }: ioBroker.GetHistoryOptions,
    ) => {
        await inTurn();
        if (refused.includes(roomOf(id))) {
            throw new Error('permissionError');
        }
        const records = recordsOf(id).filter(({ ts }) => ts >= start && ts <= end);
        return returnNewestEntries && count ? records.slice(-count) : records;
    },
    subscribeObject: () => Promise.resolve(),
    unsubscribeObject: () => Promise.resolve(),
    registerConnectionHandler: (handler: (connected: boolean) => void) => {
        if (state === 'offline') {
            setTimeout(() => handler(false), 400);
        }
    },
    getSystemConfig: () => Promise.resolve({ common: asked.get('location') === 'none' ? {} : BERLIN, native: {} }),
});

/** Why there is no picture in 3D, for whoever makes the images. */
const PROBLEMS: Readonly<Record<Refusal, string>> = {
    noWebGl: 'this browser has no WebGL 2',
    noGpu: 'this browser has no graphics chip to work with (it would reckon in the processor)',
    tooSlow: 'this device took too long; run it again while nothing else keeps it busy',
    contextLost: 'the browser took the graphics away several times',
    notLoaded: 'the part that makes the pictures could not be loaded',
    failed: 'the picture could not be made',
};

/** How long no picture may come or go before the one that is seen is the last (ms): the devices report one by one. */
const QUIET = 1_500;

/**
 * Whether the picture in 3D of a scene is finished (`PreviewScene.useCompletion`).
 *
 * @returns Complete once it is seen and stays; the problem where there will be none.
 */
export function useFinishedPicture(): Completion {
    const { refusal } = useStudioRefusal();
    const [isQuiet, setIsQuiet] = useState(isDrawn);
    useEffect(() => {
        if (isDrawn) {
            return undefined;
        }
        let timer: ReturnType<typeof setTimeout> | undefined;
        const look = (): void => {
            clearTimeout(timer);
            timer = setTimeout(() => setIsQuiet(!!document.querySelector('[data-house-shown]')), QUIET);
        };
        const observer = new MutationObserver(look);
        observer.observe(document.body, { subtree: true, childList: true, attributeFilter: ['data-house-shown'] });
        look();
        return () => {
            observer.disconnect();
            clearTimeout(timer);
        };
    }, []);
    return { isComplete: isQuiet, problem: refusal && `no picture in 3D, because ${PROBLEMS[refusal]}` };
}
