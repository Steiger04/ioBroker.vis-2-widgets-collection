/**
 * The drawn house in the widget „Haus“ (ADR-0147): what its picture says aloud, what it shows of the light outside,
 * and what stands out when a counter is tapped.
 */
import { createTheme } from '@mui/material';
import { act, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEMO_HOUSE, HouseServer, mountHouseWidget, type HouseScene, NEWER_VERSION } from '@/testing/houseScene';
import { contrastOrThrow } from '@/testing/contrastOracle';
import { ruleValue } from '@/testing/cssRules';
import { speak } from '@/testing/hostLanguage';
import { mockReducedMotion } from '@/testing/reducedMotion';
import { renderComponent } from '@/testing/testHarness';
import { BUILDINGS, type Building, type DeviceList } from '@/widgets/families/house/shared/deviceList';
import { phaseColors, type DayPhase } from '@/widgets/families/house/shared/drawing/dayPhase';
import Drawing from '@/widgets/families/house/shared/drawing/Drawing';
import { LABEL_COLORS } from '@/widgets/families/house/shared/drawing/HousePicture';
import { NEUTRAL, type Outside } from '@/widgets/families/house/shared/drawing/outside';

import HouseOverviewCollectionWidget from './HouseOverviewCollectionWidget';

beforeEach(() => speak('en'));
afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

/** The places of each Bauform, as they are stored. */
const PLACES: Readonly<Record<Building, readonly string[]>> = {
    house: [
        'attic',
        'upperLeft',
        'upperMiddle',
        'upperRight',
        'lowerLeft',
        'besideDoor',
        'lowerRight',
        'cellar',
        'garage',
    ],
    bungalow: ['farLeft', 'left', 'middle', 'besideDoor', 'right', 'garage'],
    flat: ['farLeft', 'left', 'middle', 'right', 'farRight'],
};

/** The invented house with its galley and its library in the picture. */
const PLACED: DeviceList = {
    ...DEMO_HOUSE,
    rooms: [
        { id: 'galley', name: 'Galley', places: { house: 'lowerLeft', bungalow: 'left', flat: 'left' } },
        { id: 'library', name: 'Library', places: { house: 'attic' } },
        { id: 'porch', name: 'Porch', places: {} },
    ],
};

/** The classes of what is drawn at a place and takes a tap. */
const takingTaps = (container: HTMLElement, place: string): (string | null)[] =>
    [...container.querySelector(`[data-house-place="${place}"]`)!.querySelectorAll('rect, ellipse, path, circle')]
        .filter(one => !one.closest('[pointer-events="none"]'))
        .map(one => one.getAttribute('class'));

/** The widget with its picture. */
interface Shown {
    container: HTMLElement;
    server: HouseServer;
    /** What a place says of its room; `undefined` for one that is kept silent. */
    says: (place: string) => string | undefined;
    door: () => string | undefined;
    /** The names in the picture by how they stand there. */
    names: (tone: keyof typeof LABEL_COLORS) => string[];
    counter: (kind: string) => HTMLElement;
    tap: (kind: string) => void;
}

const show = async (scene: HouseScene = {}): Promise<Shown> => {
    const { container, server } = await mountHouseWidget(HouseOverviewCollectionWidget, { list: PLACED, ...scene });
    const counter = (kind: string): HTMLElement =>
        container.querySelector(`[data-house-counter="${kind}"] button`) as HTMLElement;
    // What a tap does stands behind it.
    const said = (selector: string): string | undefined =>
        container.querySelector(selector)?.getAttribute('aria-label')?.split('. ')[0];
    return {
        container,
        server,
        says: place => said(`[data-house-place="${place}"]`),
        door: () => said('[data-house-door]'),
        names: tone =>
            [...container.querySelectorAll(`[data-house-label="${tone}"]`)].map(one => one.textContent ?? ''),
        counter,
        tap: kind => act(() => counter(kind).click()),
    };
};

/** A room of every place, named after it, with a lamp. */
const full = (building: Building): DeviceList => ({
    ...DEMO_HOUSE,
    building,
    rooms: PLACES[building].map(place => ({ id: place, name: `Room ${place}`, places: { [building]: place } })),
    devices: PLACES[building].map(place => ({
        id: `lamp-${place}`,
        room: place,
        name: 'Lamp',
        kind: 'light',
        oid: `demo.0.${place}`,
        mapping: { on: [true], off: [false] },
    })),
});

describe('the Bauformen', () => {
    it.each(BUILDINGS)('%s: every place says what its room does', async building => {
        const places = PLACES[building];
        const { container, says } = await show({
            list: full(building),
            values: Object.fromEntries(places.map((place, index) => [`demo.0.${place}`, index % 2 === 0])),
        });

        expect(places.map(says)).toEqual(
            places.map((place, index) => `Room ${place}: light ${index % 2 === 0 ? 'on' : 'off'}`),
        );
        expect(container.querySelectorAll('[data-house-place]')).toHaveLength(places.length);
    });

    it.each(BUILDINGS)('%s: a place without a room is silent and can not be operated', async building => {
        const { container } = await show({ list: { ...DEMO_HOUSE, building } });
        const places = [...container.querySelectorAll('[data-house-place]')];

        expect(places.map(place => place.getAttribute('aria-hidden'))).toEqual(PLACES[building].map(() => 'true'));
        expect(container.querySelectorAll('[data-house-picture] :is(button, a, [tabindex="0"])')).toHaveLength(0);
    });

    it('shows the house of the device list before there is a device, dark and silent', async () => {
        const { container, door, names } = await show({ list: null });

        expect(container.querySelectorAll('[data-house-place][aria-hidden="true"]')).toHaveLength(PLACES.house.length);
        expect(door()).toBeUndefined();
        expect(names('quiet')).toEqual([]);
    });
});

describe('what a room says', () => {
    it.each<[string, HouseScene['values'], string]>([
        ['everything closed and off', {}, 'Galley: no smoke, light off, window closed'],
        [
            'a light and a tilted window',
            { 'demo.0.lantern': true, 'demo.0.porthole': 1 },
            'Galley: no smoke, light on, window tilted',
        ],
        ['an open window', { 'demo.0.porthole': 2 }, 'Galley: no smoke, light off, window open'],
        ['smoke first', { 'demo.0.detector': true }, 'Galley: smoke, light off, window closed'],
        ['what is not readable', { 'demo.0.porthole': 9 }, 'Galley: no smoke, light off, 1 not readable'],
    ])('%s', async (_case, values, said) => {
        const { says } = await show({ values });

        expect(says('lowerLeft')).toBe(said);
    });

    it('nothing good while the device list has gaps: what is missing may stand there', async () => {
        const { says, door } = await show({
            list: { ...PLACED, version: NEWER_VERSION } as DeviceList,
            values: { 'demo.0.reading': 35 },
        });

        expect(says('lowerLeft')).toBe('Galley: Incomplete');
        expect(says('attic')).toBe('Library: light on, Incomplete');
        expect(door()).toBe('Front door: state unknown');
    });

    it('that a lamp has confirmed nothing', async () => {
        const { says } = await show({ before: server => server.hold('demo.0.lantern', false, { ack: false }) });

        expect(says('lowerLeft')).toBe('Galley: no smoke, light off, window closed, 1 not confirmed');
    });

    it.each<[string, ioBroker.StateValue[], string]>([
        ['one of three lamps is on', [false, true, false], 'Galley: light on'],
        ['all lamps are off', [false, false, false], 'Galley: light off'],
    ])('makes one light of several lamps: %s', async (_case, reported, said) => {
        const devices = reported.map((_value, index) => ({
            ...DEMO_HOUSE.devices[2],
            id: `lamp${index}`,
            oid: `demo.0.lamp${index}`,
        }));
        const { says } = await show({
            list: { ...PLACED, devices } as DeviceList,
            values: Object.fromEntries(reported.map((value, index) => [`demo.0.lamp${index}`, value])),
        });

        expect(says('lowerLeft')).toBe(said);
    });

    it.each<[string, ioBroker.StateValue[], string]>([
        ['open before tilted', [0, 1, 2], 'Galley: window open'],
        ['tilted before closed', [0, 1, 0], 'Galley: window tilted'],
        ['closed when all are', [0, 0, 0], 'Galley: window closed'],
    ])('makes one window of several: %s', async (_case, reported, said) => {
        const devices = reported.map((_value, index) => ({
            ...DEMO_HOUSE.devices[0],
            id: `window${index}`,
            oid: `demo.0.window${index}`,
        }));
        const { says } = await show({
            list: { ...PLACED, devices } as DeviceList,
            values: Object.fromEntries(reported.map((value, index) => [`demo.0.window${index}`, value])),
        });

        expect(says('lowerLeft')).toBe(said);
    });

    it.each(BUILDINGS)(
        '%s: a window too narrow for a finger takes no tap once its name has gone: the lock is next to it',
        async building => {
            const { container } = await show({
                list: full(building),
                values: Object.fromEntries(PLACES[building].map(place => [`demo.0.${place}`, true])),
            });
            const inSmallPicture = (place: string): string | undefined =>
                ruleValue(
                    container.querySelector(`[data-house-place="${place}"]`) as Element,
                    'pointer-events',
                    'max-width',
                );

            expect(PLACES[building].filter(place => inSmallPicture(place) === 'none')).toEqual(
                building === 'flat' ? [] : ['besideDoor'],
            );
            // With the keyboard it is reached as before.
            expect(
                PLACES[building].every(
                    place => container.querySelector(`[data-house-place="${place}"]`)?.getAttribute('tabindex') === '0',
                ),
            ).toBe(true);
        },
    );

    it.each(BUILDINGS)(
        '%s: takes a tap on its own area alone, not on the light that shines beyond it',
        async building => {
            const { container } = await show({
                list: full(building),
                values: Object.fromEntries(PLACES[building].map(place => [`demo.0.${place}`, true])),
            });

            for (const place of PLACES[building]) {
                expect(takingTaps(container, place)).toEqual(['house-focus']);
            }
        },
    );

    it('takes no tap at a place without a room: its window reaches over the next one', async () => {
        const { container } = await show({ list: PLACED });

        expect(takingTaps(container, 'lowerRight')).toEqual([]);
    });

    it('that the lamp which stays on is the one that burns: a tap turns the others on', async () => {
        const { container } = await show({
            list: {
                ...PLACED,
                devices: [
                    ...PLACED.devices,
                    {
                        id: 'tank',
                        room: 'galley',
                        name: 'Aquarium',
                        kind: 'light',
                        oid: 'demo.0.tank',
                        mapping: { on: [true], off: [false] },
                        staysOn: true,
                    },
                ],
            },
            values: { 'demo.0.tank': true },
        });

        expect(container.querySelector('[data-house-place="lowerLeft"]')?.getAttribute('aria-label')).toBe(
            'Galley: no smoke, Aquarium on, window closed. Turn on the light',
        );
    });

    it('reads a long name whole, though the picture shortens it', async () => {
        const name = 'The very long name of the winter garden behind the galley';
        const { says, container } = await show({
            list: { ...PLACED, rooms: [{ ...PLACED.rooms[0], name }, ...PLACED.rooms.slice(1)] },
        });
        const shown = [...container.querySelectorAll('[data-house-label] span')].find(one => one.textContent === name);

        expect(says('lowerLeft')).toBe(`${name}: no smoke, light off, window closed`);
        expect(getComputedStyle(shown as Element).textOverflow).toBe('ellipsis');
        expect((shown?.parentElement as HTMLElement).style.maxWidth).toMatch(/%$/);
    });

    it.each<[string, ioBroker.StateValue | undefined, string]>([
        ['locked', 'LOCKED', 'Front door: locked'],
        ['unlocked', 'UNLOCKED', 'Front door: unlocked'],
        ['not readable', undefined, 'Front door: not readable'],
    ])('the front door, %s', async (_case, value, said) => {
        const { door } = await show({ values: { 'demo.0.lock': value } });

        expect(door()).toBe(said);
    });

    it('marks in the picture what is not readable', async () => {
        const { names } = await show({ values: { 'demo.0.porthole': 9, 'demo.0.lock': undefined } });

        expect(names('quiet')).toEqual(['Library', 'Galley?', 'Front door?']);
    });

    it('says no more what it does not know without a connection, but keeps the smoke', async () => {
        const { says, door, server } = await show({ values: { 'demo.0.detector': true, 'demo.0.reading': 40 } });
        await server.disconnect();

        expect(says('lowerLeft')).toBe('Galley: smoke');
        expect(says('attic')).toBe('Library: state unknown');
        expect(door()).toBe('Front door: state unknown');
    });
});

describe('smoke', () => {
    it('leaves no other name in the picture than that of the room', async () => {
        const { names } = await show({ values: { 'demo.0.detector': true } });

        expect(names('alarm')).toEqual(['Galley']);
        expect(names('quiet')).toEqual([]);
    });

    it('gives the name of the one room all the room there is', async () => {
        const widthOf = ({ container }: { container: HTMLElement }): number =>
            parseFloat(container.querySelector<HTMLElement>('[data-house-label="alarm"]')!.style.maxWidth);
        const alone = widthOf(await show({ values: { 'demo.0.detector': true } }));

        // 260 of 668 units, where its slot beside the other names has 116.
        expect(alone).toBeCloseTo(38.9, 1);
    });

    it('stands in the message above the picture too, so a room without a place is not lost', async () => {
        const { container, names } = await show({ list: DEMO_HOUSE, values: { 'demo.0.detector': true } });

        expect(names('alarm')).toEqual([]);
        expect(container.querySelector('[role="alert"]')?.textContent).toContain('Smoke: Galley');
    });
});

describe('a tapped counter', () => {
    const OPEN = { 'demo.0.porthole': 1, 'demo.0.reading': 35, 'demo.0.lock': 'UNLOCKED' };

    it.each([
        ['window', ['Galley']],
        ['light', ['Library']],
        ['lock', ['Front door']],
    ])('%s: makes what it speaks of stand out, until it is tapped again', async (kind, marked) => {
        const { counter, names, tap } = await show({ values: OPEN });
        expect(counter(kind).getAttribute('aria-pressed')).toBe('false');
        expect(names('quiet')).toEqual(['Library', 'Galley']);

        tap(kind);
        expect(counter(kind).getAttribute('aria-pressed')).toBe('true');
        expect(names('marked')).toEqual(marked);
        expect(names('quiet')).toEqual([]);

        tap(kind);
        expect(counter(kind).getAttribute('aria-pressed')).toBe('false');
        expect(names('marked')).toEqual([]);
        expect(names('quiet')).toEqual(['Library', 'Galley']);
    });

    it('gives way to another one', async () => {
        const { counter, names, tap } = await show({ values: OPEN });
        tap('window');
        tap('light');

        expect(counter('window').getAttribute('aria-pressed')).toBe('false');
        expect(names('marked')).toEqual(['Library']);
    });

    it('shows where a device is not readable', async () => {
        const { names, tap } = await show({ values: { 'demo.0.skylight': undefined } });
        tap('window');

        expect(names('marked')).toEqual(['Library?']);
    });

    it.each<[string, HouseScene]>([
        ['nothing is open', {}],
        ['what is open has no place in the picture', { list: DEMO_HOUSE, values: OPEN }],
    ])('can not be tapped while %s', async (_case, scene) => {
        const { counter, names, tap } = await show(scene);
        expect(counter('window').getAttribute('aria-disabled')).toBe('true');

        tap('window');
        expect(names('marked')).toEqual([]);
    });

    it('follows the reports while it is tapped', async () => {
        const { counter, names, server, tap } = await show({ values: OPEN });
        tap('window');
        await server.report('demo.0.skylight', true);
        expect(names('marked')).toEqual(['Library', 'Galley']);

        await server.report('demo.0.skylight', false);
        await server.report('demo.0.porthole', 0);
        expect(names('marked')).toEqual([]);
        expect(names('quiet')).toEqual(['Library', 'Galley']);
        expect(counter('window').getAttribute('aria-disabled')).toBe('true');
    });
});

describe('the light outside', () => {
    /** On 20 March the sun rises here shortly after six and sets shortly after eighteen hours UTC. */
    const location = { latitude: 10, longitude: 0 };
    const sky = (container: HTMLElement): string | null | undefined =>
        container.querySelector('[data-house-sky]')?.getAttribute('data-house-sky');
    const at = (hour: number): void => void vi.useFakeTimers({ now: Date.UTC(2026, 2, 20, hour) });

    it.each<[number, DayPhase, boolean]>([
        [12, 'day', true],
        [18, 'evening', true],
        [6, 'evening', false],
        [23, 'night', false],
    ])('at %i o’clock it is %s', async (hour, phase, sun) => {
        at(hour);
        const { container } = await show({ location });

        expect(sky(container)).toBe(phase);
        expect(!!container.querySelector('[data-house-sun]')).toBe(sun);
    });

    it('becomes evening without a reload', async () => {
        at(12);
        const { container } = await show({ location });
        await act(async () => void (await vi.advanceTimersByTimeAsync(6 * 3_600_000)));

        expect(sky(container)).toBe('evening');
    });

    it('is a neutral day without a sun when the system has no location', async () => {
        at(23);
        const { container } = await show();

        expect(sky(container)).toBe('day');
        expect(container.querySelector('[data-house-sun]')).toBeNull();
    });

    it.each<[string, HouseScene['location'], string | undefined]>([
        [
            'says so without a location',
            undefined,
            'Without a location in the system settings of ioBroker the picture shows a neutral day without a sun and without a season.',
        ],
        ['is silent with one', location, undefined],
    ])('the panel %s', async (_case, where, said) => {
        const server = new HouseServer();
        server.location = where;
        const fields = HouseOverviewCollectionWidget.getWidgetInfo().visAttrs.flatMap(
            group => group.fields as unknown as { name: string; component: (...all: unknown[]) => ReactElement }[],
        );
        const note = fields.find(({ name }) => name === 'hinweis:standort');
        const props = { context: { theme: createTheme(), socket: server.connection }, selectedWidgets: ['w000001'] };
        const { container } = renderComponent(() => note?.component(note, {}, () => undefined, props) ?? null, {});
        await act(() => Promise.resolve());

        expect(container.querySelector('[data-info-box]')?.textContent).toBe(said);
    });
});

describe('a text on the picture', () => {
    /** Every look of the outside that has colours of its own. */
    const outsides: readonly Outside[] = [
        ...(['spring', 'summer', 'autumn', 'winter'] as const).map(season => ({ ...NEUTRAL, season })),
        { ...NEUTRAL, snow: true },
        { ...NEUTRAL, weather: 'rain' },
        { ...NEUTRAL, weather: 'snow', snow: true },
    ];

    it.each<DayPhase>(['day', 'evening', 'night'])('is readable on every colour of the %s', phase => {
        const behind = new Set(outsides.flatMap(outside => Object.values(phaseColors(phase, outside))));
        for (const { background, color } of Object.values(LABEL_COLORS)) {
            for (const one of behind) {
                // A translucent label lies over the drawing.
                expect(contrastOrThrow(color, over(background, one))).toBeGreaterThanOrEqual(4.5);
            }
        }
    });
});

/** The numbers of a colour `#rrggbb`, `rgb()` or `rgba()`. */
const partsOf = (color: string): number[] =>
    color.startsWith('#')
        ? [1, 3, 5].map(start => parseInt(color.slice(start, start + 2), 16))
        : (color.match(/[\d.]+/g) ?? []).map(Number);

/** A colour laid over an opaque one. */
function over(front: string, behind: string): string {
    const [red, green, blue, opacity = 1] = partsOf(front);
    const mixed = partsOf(behind).map((part, index) =>
        Math.round([red, green, blue][index] * opacity + part * (1 - opacity)),
    );
    return `rgb(${mixed.join(', ')})`;
}

describe('the drawing', () => {
    it.each([
        [true, 'still'],
        [false, 'moving'],
    ])('under reduced motion %s it is %s', async (reduce, state) => {
        mockReducedMotion(reduce);
        const { container } = await show({ values: { 'demo.0.detector': true } });
        const drawing = container.querySelector('[data-house-drawing]');

        expect(drawing?.getAttribute('data-house-drawing')).toBe(state);
        const pulse = getComputedStyle(container.querySelector('.house-pulse') as Element).animation;
        expect(!!pulse && pulse !== 'none').toBe(!reduce);
    });

    it('finds every gradient it names', async () => {
        const { container } = await show({ values: { 'demo.0.detector': true } });
        const used = [...container.querySelectorAll('[fill^="url("]')].map(one => one.getAttribute('fill') as string);

        expect(used.length).toBeGreaterThan(0);
        expect(used.filter(fill => !container.querySelector(fill.slice(4, -1)))).toEqual([]);
    });

    it('shares no id with another drawing on the page', () => {
        const { container } = renderComponent(
            () => (
                <>
                    <Drawing phase="day">first</Drawing>
                    <Drawing phase="day">second</Drawing>
                </>
            ),
            {},
        );
        const ids = [...container.querySelectorAll('[id]')].map(({ id }) => id);

        expect(ids.length).toBeGreaterThan(0);
        expect(new Set(ids).size).toBe(ids.length);
    });

    it.each<[string, string, ioBroker.StateValue, string[]]>([
        ['a lamp', 'demo.0.lantern', true, ['lowerLeft']],
        ['a window', 'demo.0.skylight', true, ['attic']],
        ['a room without a place', 'demo.0.lock', 'UNLOCKED', []],
    ])('draws only the room anew that %s reports for', async (_case, id, value, rooms) => {
        const { container, server } = await show();
        const changed = new Set<string>();
        const observer = new MutationObserver(records =>
            records.forEach(({ target }) => {
                const place = (target as Element).closest?.<HTMLElement>('[data-house-place], [data-house-drawn]');
                changed.add(place?.dataset.housePlace ?? place?.dataset.houseDrawn ?? '');
            }),
        );
        // What is drawn, and what is heard and tapped over it.
        container
            .querySelectorAll('[data-house-picture] svg')
            .forEach(layer =>
                observer.observe(layer, { subtree: true, childList: true, attributes: true, characterData: true }),
            );
        await server.report(id, value);
        await act(() => Promise.resolve());
        observer.disconnect();

        expect([...changed].filter(Boolean)).toEqual(rooms);
    });
});
