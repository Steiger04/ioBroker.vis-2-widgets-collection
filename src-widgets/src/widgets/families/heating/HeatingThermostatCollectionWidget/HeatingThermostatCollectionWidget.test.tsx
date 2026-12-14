/**
 * The Raumthermostat at the widget seam: an instance of its class rendered from raw data with a fake
 * socket and values carrying `.q` and `.lc`, as vis-2 renders it (Naht 2 of the AI integration).
 *
 * @module widgets/families/heating/HeatingThermostatCollectionWidget/HeatingThermostatCollectionWidget.test
 * @remarks
 * The frame publishes the injected Content-Box (the scene's test seam), so the content shows in
 * the arrangement of that box. Objects come from the heating test devices behind the socket: a
 * Bedeutung stored with its id only reads its object the way the pick would store it (Lese-Naht).
 * Pinned here: the readings (Messwerte) — „–“ for a bound Bedeutung without a value or not yet
 * reported, nothing for an unbound one, the valve mean, the window through its Wertezuordnung,
 * the battery with its unit and its low mark — and that reading writes nothing.
 */
import { act, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { decomposeColor } from '@mui/material/styles';

import { contrastOrThrow } from '@/testing/contrastOracle';

import { Theme } from '@iobroker/gui-components';

import { InjectedContentBoxContext, type ContentBox } from '@/core/widget/useContentBox';
import { toneColors } from '@/widgets/families/heating/shared/tones';
import { accentColors } from '@/widgets/families/shared/accentColors';
import { neutralColors } from '@/widgets/families/shared/neutralColors';
import { resolveCollectionTheme } from '@/core/theme/resolveCollectionTheme';
import { installInertResizeObserver } from '@/testing/collectionScene';
import { heatingTestDevices, NEUTRAL_DEVICE, ANLAGE_FALMOT, ANLAGE_WTH2, valuesOf } from '@/testing/heatingTestDevices';
import { createTestRoot } from '@/testing/testRoots';
import { clearDraftTheme, setDraftTheme } from '@/core/theme/draftThemeStore';
import type { UserTheme } from '@/core/theme/themeTypes';
import HeatingThermostatCollectionWidget from './HeatingThermostatCollectionWidget';
import { THERMOSTAT_START, thermostatPlan, vollLeastBox } from '@/widgets/families/heating/shared/thermostatStages';

// The host base class with what renderWidgetBody reaches (as in core/widget/aiRawDataRender.test). Its `t`
// reads `this` like the host's and returns the key, with its arguments in brackets.
vi.hoisted(() => {
    (window as unknown as { visRxWidget: unknown }).visRxWidget = class {
        static getI18nPrefix(): string {
            return '';
        }

        static t(key: string, ...args: string[]): string {
            void this.getI18nPrefix;
            return args.length ? `${key}(${args.join('|')})` : key;
        }

        props: unknown;

        state: unknown = {};

        constructor(props: unknown) {
            this.props = props;
        }

        // eslint-disable-next-line class-methods-use-this
        renderWidgetBody(): null {
            return null;
        }

        // eslint-disable-next-line class-methods-use-this
        isSignalVisible(): boolean {
            return false;
        }

        // eslint-disable-next-line class-methods-use-this
        setState(): void {}
    };
});

installInertResizeObserver();

/** Where the test devices live in these tests. */
const PREFIX = 'hz.';

/** The test devices: objects behind the socket, states as the host's values. */
const DEVICES = heatingTestDevices(PREFIX);

/** The id of a neutral-device state bound to a Bedeutung. */
const neutral = (meaning: string): string => `${PREFIX}${NEUTRAL_DEVICE.binding[meaning]}`;

/** A Content-Box in which the Raumthermostat draws Voll in the arrangement Groß. */
const START_BOX: ContentBox = { width: 396, height: 636 };

/** The fake socket: objects from the test devices; every write is recorded. */
const socket = {
    getState: (): Promise<null> => Promise.resolve(null),
    subscribeState: (): Promise<void> => Promise.resolve(),
    unsubscribeState: (): void => undefined,
    getObject: vi.fn((id: string): Promise<unknown> => Promise.resolve(DEVICES.objects[id])),
    setState: vi.fn((): Promise<void> => Promise.resolve()),
    setObject: vi.fn((): Promise<void> => Promise.resolve()),
};

type WidgetInstance = {
    state: unknown;
    renderWidgetBody: (props: unknown) => ReactElement;
};

const unmounts: (() => void)[] = [];

afterEach(() => {
    unmounts.splice(0).forEach(unmount => unmount());
    socket.setState.mockClear();
    socket.setObject.mockClear();
});

/** A mounted Raumthermostat: its container, and a new report of state values rendered into it. */
interface MountedWidget {
    container: HTMLElement;
    report: (values: Record<string, unknown>) => Promise<void>;
}

/**
 * Mounts the Raumthermostat the way vis-2 renders it, inside a frame that publishes `box`.
 *
 * @param data - The stored data (`rxData` and `props.widget.data`).
 * @param values - The subscribed state values (`<id>.val/.ack/.ts/.lc/.q`).
 * @param box - The Content-Box the frame publishes.
 * @param lang - The host language.
 * @param style - The widget's vis-2 style (`CSS Font & Text`, e.g. `color`).
 * @returns The container and a way to render new state values, as the host does on a report.
 */
async function mountWidget(
    data: Record<string, unknown>,
    values: Record<string, unknown>,
    box: ContentBox = START_BOX,
    lang = 'en',
    style: Record<string, unknown> = {},
): Promise<MountedWidget> {
    // The boxes of these tests are content boxes: without an Inhaltsabstand of its own a test reads
    // none; the Inhaltsabstand is pinned by the tests that name it (ADR-0122 Nachtrag 2026-11-27).
    data = Object.hasOwn(data, 'inhaltsabstand') ? data : { ...data, inhaltsabstand: 0 };
    const instance = new (HeatingThermostatCollectionWidget as unknown as new (props: unknown) => WidgetInstance)({
        context: { socket, themeType: 'light', lang, theme: Theme('light') },
    });
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createTestRoot(container);
    const render = async (current: Record<string, unknown>): Promise<void> => {
        instance.state = { rxData: data, rxStyle: style, values: current, editMode: false };
        await act(() => {
            root.render(
                <InjectedContentBoxContext.Provider value={box}>
                    {instance.renderWidgetBody({
                        id: 'preview-heating-thermostat',
                        widget: { data, style },
                        style,
                        refService: { current: null },
                    })}
                </InjectedContentBoxContext.Provider>,
            );
            return Promise.resolve();
        });
        // A macrotask: the object reads of the Bedeutungen stored without their object resolve.
        await act(() => new Promise<void>(resolve => setTimeout(resolve, 0)));
    };
    await render(values);
    unmounts.push(() => {
        act(() => root.unmount());
        container.remove();
    });
    return { container, report: render };
}

/**
 * Mounts the Raumthermostat the way vis-2 renders it, inside a frame that publishes `box`.
 *
 * @param data - The stored data (`rxData` and `props.widget.data`).
 * @param values - The subscribed state values (`<id>.val/.ack/.ts/.lc/.q`).
 * @param box - The Content-Box the frame publishes.
 * @param lang - The host language.
 * @returns The container.
 */
async function mount(
    data: Record<string, unknown>,
    values: Record<string, unknown>,
    box: ContentBox = START_BOX,
    lang = 'en',
): Promise<HTMLElement> {
    return (await mountWidget(data, values, box, lang)).container;
}

/** The neutral device bound with ids only, as the assistant writes it. */
const neutralData = (extra: Record<string, unknown> = {}): Record<string, unknown> => ({
    soll: neutral('soll'),
    ist: neutral('ist'),
    luftfeuchte: neutral('luftfeuchte'),
    fenster: neutral('fenster'),
    batterieSchwach: neutral('batterieSchwach'),
    batteriestand: neutral('batteriestand'),
    ventilAnzahl: 1,
    ventil1: neutral('ventil'),
    ...extra,
});

/** The values of every test device as the host spreads them. */
const allValues = (): Record<string, unknown> => valuesOf(DEVICES.states);

/** The values without the given ids (a state that has no value). */
const withoutValues = (values: Record<string, unknown>, ...ids: string[]): Record<string, unknown> =>
    Object.fromEntries(Object.entries(values).filter(([key]) => !ids.some(id => key.startsWith(`${id}.`))));

/** The text of one reading in the readings bar; `null` when the reading is not there. */
const reading = (container: HTMLElement, meaning: string): string | null =>
    container.querySelector(`[data-heating-reading="${meaning}"] [data-heating-reading-value]`)?.textContent ?? null;

describe('HeatingThermostatCollectionWidget: readings', () => {
    it('shows no humidity reading while `luftfeuchte` is unbound, and „–“ for a bound one without a value', async () => {
        const unbound = await mount(neutralData({ luftfeuchte: '' }), allValues());
        expect(unbound.querySelector('[data-heating-reading="luftfeuchte"]')).toBeNull();
        expect(reading(unbound, 'batteriestand')).not.toBeNull();

        const noValue = await mount(neutralData(), withoutValues(allValues(), neutral('luftfeuchte')));
        expect(reading(noValue, 'luftfeuchte')).toBe('–');
    });
});

describe('HeatingThermostatCollectionWidget: not yet reported', () => {
    /** A state of the installation's HmIP-WTH-2 („Thermostat Bad“, still on its placeholder). */
    const wth2 = (name: string): string => `${PREFIX}${ANLAGE_WTH2.id}.1.${name}`;
    const SETPOINT = wth2('SET_POINT_TEMPERATURE');
    const ACTUAL = wth2('ACTUAL_TEMPERATURE');
    const data = { soll: SETPOINT, ist: ACTUAL };

    /** The set-point and the actual temperature the content shows. */
    const shown = (container: HTMLElement): (string | null | undefined)[] => [
        container.querySelector('[data-heating-setpoint]')?.textContent,
        container.querySelector('[data-heating-actual-value]')?.textContent,
    ];

    it('shows „–“ for set-point and actual temperature on the placeholder (q = 0x20, 4.5 °C and 0 °C)', async () => {
        expect([DEVICES.states[SETPOINT].q, DEVICES.states[SETPOINT].val, DEVICES.states[ACTUAL].val]).toEqual([
            0x20, 4.5, 0,
        ]);

        expect(shown(await mount(data, allValues()))).toEqual(['–', '–']);
    });

    it('shows the numbers of the same values once reported (q = 0)', async () => {
        const values = { ...allValues(), [`${SETPOINT}.q`]: 0, [`${ACTUAL}.q`]: 0 };

        expect(shown(await mount(data, values))).toEqual(['4.5 °C', '0.0 °C']);
    });

    it('shows „–“ for the host placeholder of a state without a value (val "null", q = 0)', async () => {
        const values = {
            ...allValues(),
            [`${SETPOINT}.val`]: 'null',
            [`${SETPOINT}.q`]: 0,
            [`${ACTUAL}.val`]: 'null',
            [`${ACTUAL}.q`]: 0,
        };

        expect(shown(await mount(data, values))).toEqual(['–', '–']);
    });

    it('shows „–“ for a reading that has not reported yet', async () => {
        const values = {
            ...allValues(),
            [`${neutral('luftfeuchte')}.q`]: 0x20,
            [`${neutral('batteriestand')}.q`]: 0x20,
        };
        const container = await mount(neutralData(), values);

        expect([reading(container, 'luftfeuchte'), reading(container, 'batteriestand')]).toEqual(['–', '–']);
    });
});

describe('HeatingThermostatCollectionWidget: valve', () => {
    const VALVES = ['hz.valve.a', 'hz.valve.b', 'hz.valve.c'];
    /** Reported levels 20 and 40, the third valve without a value. */
    const levels = (): Record<string, unknown> => ({
        ...allValues(),
        [`${VALVES[0]}.val`]: 20,
        [`${VALVES[0]}.q`]: 0,
        [`${VALVES[1]}.val`]: 40,
        [`${VALVES[1]}.q`]: 0,
    });
    const valves = (count: number): Record<string, unknown> => ({
        ventilAnzahl: count,
        ...Object.fromEntries(VALVES.slice(0, count).map((id, index) => [`ventil${index + 1}`, id])),
    });

    it('shows the mean of the bound valves with a value: 20 % and 40 % make 30 %', async () => {
        expect(reading(await mount(neutralData(valves(2)), levels()), 'ventil')).toBe('30 %');
    });

    it('leaves out a bound valve without a value or not yet reported', async () => {
        expect(reading(await mount(neutralData(valves(3)), levels()), 'ventil')).toBe('30 %');
        expect(
            reading(
                await mount(neutralData(valves(3)), {
                    ...levels(),
                    [`${VALVES[2]}.val`]: 90,
                    [`${VALVES[2]}.q`]: 0x20,
                }),
                'ventil',
            ),
        ).toBe('30 %');
    });

    it('shows „–“ while no bound valve has a value', async () => {
        expect(reading(await mount(neutralData(valves(3)), allValues()), 'ventil')).toBe('–');
    });

    it('leaves the valve out without a bound valve', async () => {
        const container = await mount(neutralData({ ventilAnzahl: 0, ventil1: undefined }), levels());

        expect(container.querySelector('[data-heating-reading="ventil"]')).toBeNull();
        expect(reading(container, 'luftfeuchte')).not.toBeNull();
    });
});

describe('HeatingThermostatCollectionWidget: window', () => {
    /** The window as it reports `value`. */
    const windowAt = async (value: unknown, extra: Record<string, unknown> = {}): Promise<HTMLElement> =>
        mount(neutralData({ fensterZuordnung: { zu: [0], offen: [1, 2] }, ...extra }), {
            ...allValues(),
            [`${neutral('fenster')}.val`]: value,
        });

    /** The window reading's text and tone. */
    const shownWindow = (container: HTMLElement): [string | null, string | null] => {
        const value = container.querySelector('[data-heating-reading="fenster"] [data-heating-reading-value]');
        return [value?.textContent ?? null, value?.getAttribute('data-tone') ?? null];
    };

    it('shows „Open“ toned `kühl` for 2 through the stored mapping {zu: [0], offen: [1, 2]}', async () => {
        expect(shownWindow(await windowAt(2))).toEqual(['heating_neutral_offen', 'kühl']);
        expect(shownWindow(await windowAt(1))).toEqual(['heating_neutral_offen', 'kühl']);
    });

    it('shows „Closed“ without a tone for 0', async () => {
        expect(shownWindow(await windowAt(0))).toEqual(['heating_neutral_zu', null]);
    });

    it('shows the commonStates label of a value without a mapping, without a neutral state', async () => {
        // The neutral device's window object lists 0 CLOSED, 1 TILTED, 2 OPEN; the read seam stores it.
        expect(shownWindow(await windowAt(1, { fensterZuordnung: { zu: [0], offen: [2] } }))).toEqual(['TILTED', null]);
    });

    it('shows „–“ for the host placeholder and for a window not yet reported, never the raw value', async () => {
        expect(shownWindow(await windowAt('null'))).toEqual(['–', null]);
        const notReported = await mount(neutralData({ fensterZuordnung: { zu: [0], offen: [1, 2] } }), {
            ...allValues(),
            [`${neutral('fenster')}.val`]: 2,
            [`${neutral('fenster')}.q`]: 0x20,
        });
        expect(shownWindow(notReported)).toEqual(['–', null]);
    });

    it('shows the raw value of a value without a mapping and without a commonStates label', async () => {
        expect(shownWindow(await windowAt(7))).toEqual(['7', null]);
    });

    it('reads a missing mapping through the read seam also while the window holds its own object', async () => {
        // E.g. after the user removed the last chip of the picked window: its object stays.
        const fensterObject = {
            _id: neutral('fenster'),
            type: 'number',
            commonStates: { 0: 'CLOSED', 1: 'TILTED', 2: 'OPEN' },
        };
        expect(shownWindow(await windowAt(2, { fensterZuordnung: undefined, fensterObject }))).toEqual([
            'heating_neutral_offen',
            'kühl',
        ]);
    });

    it('reads a missing mapping through the read seam like a pick of the window would store it', async () => {
        expect(shownWindow(await windowAt(2, { fensterZuordnung: undefined }))).toEqual([
            'heating_neutral_offen',
            'kühl',
        ]);
    });
});

describe('HeatingThermostatCollectionWidget: battery', () => {
    it('shows the level with the unit of its object', async () => {
        expect(reading(await mount(neutralData(), allValues()), 'batteriestand')).toBe('80 %');
    });

    it('marks the level as a Hinweis while `batterieSchwach` reads `schwach`', async () => {
        const mapping = { batterieSchwachZuordnung: { schwach: [true], ok: [false] } };
        const tone = (container: HTMLElement): string | null | undefined =>
            container
                .querySelector('[data-heating-reading="batteriestand"] [data-heating-reading-value]')
                ?.getAttribute('data-tone');

        expect(tone(await mount(neutralData(mapping), allValues()))).toBeNull();
        expect(
            tone(await mount(neutralData(mapping), { ...allValues(), [`${neutral('batterieSchwach')}.val`]: true })),
        ).toBe('hinweis');
    });
});

describe('HeatingThermostatCollectionWidget: reading writes nothing', () => {
    it('renders the readings without writing a state or an object, and leaves the data as it is', async () => {
        const data = neutralData({ fensterZuordnung: { zu: [0], offen: [1, 2] } });
        const before = structuredClone(data);

        await mount(Object.freeze(data), allValues());

        expect(socket.setState).not.toHaveBeenCalled();
        expect(socket.setObject).not.toHaveBeenCalled();
        expect(data).toEqual(before);
    });
});

describe('HeatingThermostatCollectionWidget: where the readings stand per arrangement', () => {
    /** Where the actual temperature stands: the arrangement's place, or the tile. */
    const actualPlace = (container: HTMLElement): string | null => {
        const actual = container.querySelector('[data-heating-actual]');
        if (actual?.closest('[data-widget-family-tile]')) {
            return 'tile';
        }
        return actual?.closest('[data-heating-slot]')?.getAttribute('data-heating-slot') ?? null;
    };

    it.each([
        ['Groß', START_BOX, 'dial', true],
        ['Mittel', { width: 296, height: 400 }, 'dial', false],
        ['Quer', { width: 600, height: 100 }, 'hint', false],
        ['Kompakt', { width: 280, height: 180 }, 'hint', false],
        ['the tile with its footer', { width: 156, height: 80 }, 'tile', false],
    ])('%s: actual temperature in its place, the readings bar only in Groß', async (_case, box, place, bar) => {
        const container = await mount(neutralData(), allValues(), box);

        expect(actualPlace(container)).toBe(place);
        expect(container.querySelector('[data-heating-actual-value]')?.textContent).toBe('20.5 °C');
        expect(container.querySelector('[data-heating-slot="readings"]') !== null).toBe(bar);
    });

    it.each([
        ['Kompakt', { width: 280, height: 180 }],
        ['Quer', { width: 600, height: 100 }],
    ])("%s: draws the actual temperature in px of the plan, the theme's text at the Maßstab", async (_case, box) => {
        const container = await mount(neutralData(), allValues(), box);
        const plan = thermostatPlan('einfach', box, true);
        const actual = container.querySelector<HTMLElement>('[data-heating-actual]')!;

        expect(parseFloat(getComputedStyle(actual).fontSize)).toBeCloseTo(16 * plan.sizes.scale, 3);
    });

    it('leaves the actual temperature out while `ist` is unbound, and the bar while nothing of it is bound', async () => {
        const container = await mount(
            {
                soll: neutral('soll'),
            },
            allValues(),
        );

        expect(container.querySelector('[data-heating-actual]')).toBeNull();
        expect(container.querySelector('[data-heating-slot="readings"]')).toBeNull();
        expect(container.querySelector('[data-heating-setpoint]')?.textContent).toBe('21.0 °C');
    });

    it('shows the readings bar in the design order: humidity, valve, window, battery', async () => {
        const container = await mount(neutralData(), allValues());

        expect(
            [...container.querySelectorAll('[data-heating-reading]')].map(element =>
                element.getAttribute('data-heating-reading'),
            ),
        ).toEqual(['luftfeuchte', 'ventil', 'fenster', 'batteriestand']);
        expect(reading(container, 'luftfeuchte')).toBe('48 %');
        expect(reading(container, 'ventil')).toBe('35 %');
    });
});

/** The neutral device with every status Bedeutung bound, each with its stored Wertezuordnung. */
const statusData = (extra: Record<string, unknown> = {}): Record<string, unknown> =>
    neutralData({
        betriebsart: neutral('betriebsart'),
        boost: neutral('boost'),
        erreichbarkeit: neutral('erreichbarkeit'),
        betriebsartZuordnung: { auto: [0], manuell: [1], urlaub: [2], aus: [3], boost: [4] },
        boostZuordnung: { an: [true], aus: [false] },
        fensterZuordnung: { zu: [0], offen: [1, 2] },
        erreichbarkeitZuordnung: { erreichbar: [true], unerreichbar: [false] },
        batterieSchwachZuordnung: { schwach: [true], ok: [false] },
        ...extra,
    });

/** All values, with the given Bedeutungen of the neutral device reporting `val` (q = 0). */
const reporting = (reports: Record<string, unknown>, base = allValues()): Record<string, unknown> => ({
    ...base,
    ...Object.fromEntries(
        Object.entries(reports).flatMap(([meaning, val]) => [
            [`${neutral(meaning)}.val`, val],
            [`${neutral(meaning)}.q`, 0],
        ]),
    ),
});

/** The status chip of the Kartenkopf: its text and tone; `null` without a chip. */
const chipOf = (container: HTMLElement): [string, string | null] | null => {
    const chip = container.querySelector('[data-heating-region="head"] [data-heating-chip]');
    return chip ? [chip.textContent ?? '', chip.getAttribute('data-tone')] : null;
};

describe('HeatingThermostatCollectionWidget: status chip', () => {
    it.each([
        ['1 unreachable, also with the window open', { erreichbarkeit: false, fenster: 2 }, 'unerreichbar', 'störung'],
        ['2 window open, also with Boost', { fenster: 1, boost: true }, 'fenster', 'kühl'],
        ['3 off by the operating mode, also with Boost', { betriebsart: 3, boost: true }, 'aus', 'neutral'],
        ['4 Boost, also during Urlaub', { boost: true, betriebsart: 2 }, 'boost', 'heizt'],
        ['5 Urlaub by the operating mode', { betriebsart: 2 }, 'urlaub', 'neutral'],
        ['6 heating with a reported valve above 0', { ventil: 35 }, 'heizt', 'heizt'],
        ['6 holding with a reported valve at 0', { ventil: 0 }, 'haelt', 'neutral'],
    ])('%s', async (_case, reports, chip, tone) => {
        expect(chipOf(await mount(statusData(), reporting(reports)))).toEqual([`heating_status_${chip}`, tone]);
    });

    it('7 without a valve shows the operating mode, never „Heizt“ from set-point above actual', async () => {
        const data = statusData({ ventilAnzahl: 0, ventil1: undefined });
        // Set-point 21 °C above actual 20.5 °C.
        expect(chipOf(await mount(data, reporting({ betriebsart: 0 })))).toEqual(['heating_neutral_auto', 'neutral']);
        expect(chipOf(await mount(data, reporting({ betriebsart: 1 })))).toEqual([
            'heating_neutral_manuell',
            'neutral',
        ]);
    });

    it('7 shows the commonStates label of an operating mode without a mapping', async () => {
        const data = statusData({ ventilAnzahl: 0, ventil1: undefined, betriebsartZuordnung: { auto: [0] } });

        expect(chipOf(await mount(data, reporting({ betriebsart: 1 })))).toEqual(['MANUAL', 'neutral']);
    });

    it('treats a bound valve that has not reported like no valve: the operating mode, no „Hält“', async () => {
        const values = { ...reporting({ betriebsart: 0 }), [`${neutral('ventil')}.q`]: 0x20 };

        expect(chipOf(await mount(statusData(), values))).toEqual(['heating_neutral_auto', 'neutral']);
    });

    it('shows no chip without a valve and without an operating mode', async () => {
        expect(chipOf(await mount({ soll: neutral('soll'), ist: neutral('ist') }, allValues()))).toBeNull();
    });

    it('keeps the chip on a Hinweis: battery low changes nothing', async () => {
        expect(chipOf(await mount(statusData(), reporting({ batterieSchwach: true })))).toEqual([
            'heating_status_heizt',
            'heizt',
        ]);
    });
});

/** A state of the installation's HmIP-WTH-2. */
const wth2 = (name: string): string => `${PREFIX}${ANLAGE_WTH2.id}.${name}`;

/** All values, with the given ids reporting `val` (q = 0). */
const reportingIds = (reports: Record<string, unknown>, base = allValues()): Record<string, unknown> => ({
    ...base,
    ...Object.fromEntries(
        Object.entries(reports).flatMap(([id, val]) => [
            [`${id}.val`, val],
            [`${id}.q`, 0],
        ]),
    ),
});

describe('HeatingThermostatCollectionWidget: Aus', () => {
    /** The HmIP-WTH-2 as the hint table binds it: no `aus` in either operating-mode mapping. */
    const hmipData = {
        soll: wth2('1.SET_POINT_TEMPERATURE'),
        betriebsart: wth2('1.SET_POINT_MODE'),
        betriebsartZuordnung: { auto: [0], manuell: [1], urlaub: [2] },
        betriebsartSetzen: wth2('1.CONTROL_MODE'),
        betriebsartSetzenZuordnung: { auto: [0], manuell: [1] },
    };

    it('shows „Aus“ where Aus writes the real minimum and the reported set-point equals it (4.5 °C)', async () => {
        const values = reportingIds({ [wth2('1.SET_POINT_MODE')]: 0, [wth2('1.SET_POINT_TEMPERATURE')]: 4.5 });

        expect(chipOf(await mount(hmipData, values))).toEqual(['heating_status_aus', 'neutral']);
    });

    it('does not show „Aus“ for the same 4.5 °C not yet reported (q = 0x20)', async () => {
        const values = reportingIds({ [wth2('1.SET_POINT_MODE')]: 0 });
        expect(values[`${wth2('1.SET_POINT_TEMPERATURE')}.q`]).toBe(0x20);

        expect(chipOf(await mount(hmipData, values))).toEqual(['heating_neutral_auto', 'neutral']);
    });

    it('does not judge by the set-point where the operating mode maps `aus`: 5 °C (the minimum) is no „Aus“', async () => {
        const container = await mount(statusData(), reporting({ soll: 5, betriebsart: 0 }));

        expect(chipOf(container)).toEqual(['heating_status_heizt', 'heizt']);
    });
});

describe('HeatingThermostatCollectionWidget: Boost', () => {
    const REST = `${PREFIX}${NEUTRAL_DEVICE.baits.boostRestzeit}`;
    /** The boost reading's own value left unbound: the remaining time decides. */
    const restData = (mapping: Record<string, unknown>): Record<string, unknown> =>
        statusData({ boost: '', boostRestzeit: REST, boostRestzeitZuordnung: mapping });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('counts a remaining time of 10 min down locally until a new report comes', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(new Date(2026, 10, 27, 12, 0, 0));
        const reportAt = (values: Record<string, unknown>): Record<string, unknown> => ({
            ...values,
            [`${REST}.ts`]: Date.now(),
            [`${REST}.lc`]: Date.now(),
        });
        const { container, report } = await mountWidget(
            restData({ einheit: 'min' }),
            reportAt(reportingIds({ [REST]: 10 })),
        );
        expect(chipOf(container)).toEqual(['heating_status_boost_rest(10:00)', 'heizt']);

        act(() => {
            vi.advanceTimersByTime(1000);
        });
        expect(chipOf(container)).toEqual(['heating_status_boost_rest(9:59)', 'heizt']);
        act(() => {
            vi.advanceTimersByTime(60_000);
        });
        expect(chipOf(container)?.[0]).toBe('heating_status_boost_rest(8:59)');

        await report(reportAt(reportingIds({ [REST]: 5 })));
        expect(chipOf(container)?.[0]).toBe('heating_status_boost_rest(5:00)');
    });

    it('shows „Boost“ without a time for a remaining time without unit, and counts towards an end time', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(new Date(2026, 10, 27, 12, 0, 0));

        expect(chipOf(await mount(restData({}), reportingIds({ [REST]: 3 })))).toEqual([
            'heating_status_boost',
            'heizt',
        ]);
        const end = await mount(
            restData({ zeitformat: 'YYYY_MM_DD HH:mm' }),
            reportingIds({ [REST]: '2026_11_27 12:05' }),
        );
        expect(chipOf(end)?.[0]).toBe('heating_status_boost_rest(5:00)');
    });

    it('shows no Boost for a remaining time of 0 and follows the operating mode `boost` without other sources', async () => {
        expect(chipOf(await mount(restData({ einheit: 'min' }), reportingIds({ [REST]: 0 })))?.[0]).toBe(
            'heating_status_heizt',
        );
        expect(chipOf(await mount(statusData({ boost: '' }), reporting({ betriebsart: 4 })))).toEqual([
            'heating_status_boost',
            'heizt',
        ]);
    });

    it('follows a reported Boost value over the operating mode: Boost off wins over mode `boost`', async () => {
        expect(chipOf(await mount(statusData(), reporting({ boost: false, betriebsart: 4 })))?.[0]).toBe(
            'heating_status_heizt',
        );
    });

    it('reads a BOOST_MODE-like data point with `common.read: false` as readable once it reports', async () => {
        const data = { soll: wth2('1.SET_POINT_TEMPERATURE'), boost: wth2('1.BOOST_MODE') };
        const mapping = { boostZuordnung: { an: [true], aus: [false] } };
        expect(DEVICES.objects[wth2('1.BOOST_MODE')].common.read).toBe(false);

        expect(chipOf(await mount({ ...data, ...mapping }, reportingIds({ [wth2('1.BOOST_MODE')]: true })))).toEqual([
            'heating_status_boost',
            'heizt',
        ]);
        // Still on the device's substitute value (q = 0x20): nothing is known.
        expect(chipOf(await mount({ ...data, ...mapping }, allValues()))).toBeNull();
    });
});

describe('HeatingThermostatCollectionWidget: hint line', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    /** The hint line in its place: text, tone and whether it carries the triangle. */
    const hintOf = (container: HTMLElement): [string, string | null, boolean] | null => {
        const hint = container.querySelector('[data-heating-slot="hint"] [data-heating-hint]');
        return hint
            ? [hint.textContent ?? '', hint.getAttribute('data-tone'), !!hint.querySelector('[data-heating-hint-sign]')]
            : null;
    };

    it('reports a Störung with the time from `lc` of the reachability — today only the time — toned with the triangle', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(new Date(2026, 10, 27, 15, 0, 0));
        const at = (lc: Date): Record<string, unknown> => ({
            ...reporting({ erreichbarkeit: false, batterieSchwach: true }),
            [`${neutral('erreichbarkeit')}.lc`]: lc.getTime(),
        });

        expect(hintOf(await mount(statusData(), at(new Date(2026, 10, 27, 13, 52)), START_BOX, 'de'))).toEqual([
            'heating_hinweis_keine_verbindung_seit(13:52)',
            'störung',
            true,
        ]);
        expect(hintOf(await mount(statusData(), at(new Date(2026, 10, 24, 13, 52)), START_BOX, 'de'))?.[0]).toBe(
            'heating_hinweis_keine_verbindung_seit(24.11., 13:52)',
        );
    });

    it('reports battery low as a Hinweis, toned with the triangle, and leaves the chip alone', async () => {
        const container = await mount(statusData(), reporting({ batterieSchwach: true, fenster: 1 }));

        expect(hintOf(container)).toEqual(['heating_hinweis_batterie_schwach', 'hinweis', true]);
        expect(chipOf(container)).toEqual(['heating_status_fenster', 'kühl']);
    });

    it.each([
        ['window open with the reported set-point', { fenster: 1, soll: 12 }, 'heating_hinweis_fenster_soll(12.0 °C)'],
        ['Aus', { betriebsart: 3 }, 'heating_hinweis_aus'],
        ['Boost', { boost: true }, 'heating_hinweis_boost'],
        ['Urlaub', { betriebsart: 2 }, 'heating_hinweis_urlaub'],
        ['manual', { betriebsart: 1 }, 'heating_hinweis_manuell'],
        ['auto', { betriebsart: 0 }, 'heating_hinweis_auto'],
    ])('stays quiet for %s: no tone, no triangle', async (_case, reports, text) => {
        expect(hintOf(await mount(statusData(), reporting(reports)))).toEqual([text, null, false]);
    });

    it('shows the end of an Urlaub in its time format, and none for the default „2000_01_01 00:00“', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(new Date(2026, 10, 27, 12, 0, 0));
        const data = {
            soll: wth2('1.SET_POINT_TEMPERATURE'),
            urlaub: wth2('1.PARTY_MODE'),
            urlaubZuordnung: { an: [true], aus: [false] },
            urlaubEnde: wth2('1.PARTY_TIME_END'),
            urlaubEndeZuordnung: { zeitformat: 'YYYY_MM_DD HH:mm' },
        };
        const at = (end: string): Record<string, unknown> =>
            reportingIds({ [wth2('1.PARTY_MODE')]: true, [wth2('1.PARTY_TIME_END')]: end });

        const running = await mount(data, at('2026_11_29 18:00'), START_BOX, 'de');
        expect(hintOf(running)?.[0]).toBe('heating_hinweis_urlaub_bis(So., 29.11., 18:00)');
        expect(chipOf(running)).toEqual(['heating_status_urlaub', 'neutral']);
        expect(hintOf(await mount(data, at('2000_01_01 00:00'), START_BOX, 'de'))?.[0]).toBe('heating_hinweis_urlaub');
    });

    it.each([
        ['Mittel', { width: 296, height: 400 }],
        ['Quer', { width: 600, height: 100 }],
        ['Kompakt', { width: 280, height: 180 }],
    ])(
        '%s: a Meldung takes the hint place; without one Mittel shows none and Einfach the actual temperature',
        async (_case, box) => {
            const quiet = await mount(statusData(), reporting({ betriebsart: 1 }), box);
            expect(hintOf(quiet)).toBeNull();
            expect(quiet.querySelector('[data-heating-slot="hint"] [data-heating-actual]') !== null).toBe(
                _case !== 'Mittel',
            );

            const low = await mount(statusData(), reporting({ batterieSchwach: true }), box);
            expect(hintOf(low)).toEqual(['heating_hinweis_batterie_schwach', 'hinweis', true]);
            expect(low.querySelector('[data-heating-slot="hint"] [data-heating-actual]')).toBeNull();
        },
    );

    it('the tile footer shows a Meldung instead of the actual temperature', async () => {
        // The Meldung's padded line at its least Maßstab fits from 84 px of height.
        const box = { width: 156, height: 84 };
        const footer = (container: HTMLElement): Element | null =>
            container.querySelector(
                '[data-widget-family-tile] [data-heating-hint], [data-widget-family-tile] [data-heating-actual]',
            );

        expect(footer(await mount(statusData(), reporting({}), box))?.hasAttribute('data-heating-actual')).toBe(true);
        const low = footer(await mount(statusData(), reporting({ batterieSchwach: true }), box));
        expect([low?.textContent, low?.getAttribute('data-tone')]).toEqual([
            'heating_hinweis_batterie_schwach',
            'hinweis',
        ]);
    });
});

describe('HeatingThermostatCollectionWidget: the tile status', () => {
    const TILE_BOX = { width: 156, height: 66 };

    /** The tile's sign (kind and tone) and its button's accessible name. */
    const tileOf = async (reports: Record<string, unknown>): Promise<[string | null, string | null, string | null]> => {
        const container = await mount(statusData({ bezeichnung: 'Bad' }), reporting(reports), TILE_BOX);
        const sign = container.querySelector('[data-widget-family-tile] [data-heating-status]');
        return [
            sign?.getAttribute('data-heating-status') ?? null,
            sign?.getAttribute('data-tone') ?? null,
            container.querySelector('[data-widget-family-tile] button')?.getAttribute('aria-label') ?? null,
        ];
    };

    it('shows Störung over Hinweis over the chip tone, and names the status', async () => {
        expect(await tileOf({ erreichbarkeit: false, batterieSchwach: true })).toEqual([
            'triangle',
            'störung',
            'Bad, heating_status_unerreichbar',
        ]);
        expect(await tileOf({ batterieSchwach: true })).toEqual([
            'triangle',
            'hinweis',
            'Bad, heating_status_heizt, heating_hinweis_batterie_schwach',
        ]);
        // No sign without a Meldung (ADR-0124 Nachtrag 2): the tile says heizt or kühl in its name only.
        expect(await tileOf({})).toEqual([null, null, 'Bad, heating_status_heizt']);
        expect(await tileOf({ fenster: 1 })).toEqual([null, null, 'Bad, heating_status_fenster']);
    });
});

describe('HeatingThermostatCollectionWidget: not reachable', () => {
    it('draws the set-point dimmed and keeps the device operable', async () => {
        const reachable = await mount(statusData(), reporting({}));
        expect(reachable.querySelector('[data-heating-dimmed]')).toBeNull();

        const container = await mount(statusData(), reporting({ erreichbarkeit: false }));
        expect(container.querySelector('[data-heating-dimmed] [data-heating-setpoint]')).not.toBeNull();

        const tile = await mount(statusData(), reporting({ erreichbarkeit: false }), { width: 156, height: 66 });
        expect(tile.querySelector('[data-heating-dimmed] [data-heating-setpoint]')).not.toBeNull();
        const button = tile.querySelector<HTMLButtonElement>('[data-widget-family-tile] button')!;
        expect(button.disabled).toBe(false);
        act(() => button.click());
        expect(button.getAttribute('aria-expanded')).toBe('true');
    });
});

describe('HeatingThermostatCollectionWidget: the Mini-Dialog keeps its size (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“)', () => {
    it('opens the tile in a dialog of its dialog size, whatever the plan', async () => {
        const tile = await mount(statusData(), reporting({ soll: 21 }), { width: 156, height: 66 });
        act(() => tile.querySelector<HTMLButtonElement>('[data-widget-family-tile] button')!.click());
        const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;

        expect(getComputedStyle(dialog).width).toBe(`${THERMOSTAT_START.dialogSize.width}px`);
        expect(getComputedStyle(dialog.querySelector<HTMLElement>('[data-widget-family-dialog-box]')!).height).toBe(
            `${THERMOSTAT_START.dialogSize.height}px`,
        );
    });
});

describe('HeatingThermostatCollectionWidget: no dots (ADR-0124 Nachtrag 2 2026-11-27)', () => {
    /** The signs drawn in the Kartenkopf's chip, by kind. */
    const chipSigns = (container: HTMLElement): (string | null)[] =>
        [...container.querySelectorAll('[data-heating-chip] [data-heating-chip-sign]')].map(sign =>
            sign.getAttribute('data-heating-chip-sign'),
        );

    it('draws no dot in a chip and nothing pulses while heating', async () => {
        const container = await mount(statusData(), reporting({}));

        expect(chipOf(container)).toEqual(['heating_status_heizt', 'heizt']);
        expect(chipSigns(container)).toEqual([]);
        expect(container.querySelector('[data-pulse]')).toBeNull();
    });

    it('keeps the warning triangle in a Meldung chip', async () => {
        const container = await mount(statusData(), reporting({ erreichbarkeit: false }));

        expect(chipOf(container)).toEqual(['heating_status_unerreichbar', 'störung']);
        expect(chipSigns(container)).toEqual(['triangle']);
    });
});

/** The states written through the socket, as `[id, value]`. */
const writes = (): [string, unknown][] =>
    (socket.setState.mock.calls as unknown as [string, unknown][]).map(([id, value]) => [id, value]);

/** A pill of the pill row (Absenk / Komfort / Aus) by its key; `null` when it is not there. */
const pill = (container: HTMLElement, key: string): HTMLButtonElement | null =>
    container.querySelector<HTMLButtonElement>(`[data-heating-slot="pills"] [data-widget-family-pill="${key}"]`);

/** Clicks a control. */
const press = async (control: HTMLElement | null): Promise<void> => {
    expect(control).not.toBeNull();
    await act(() => {
        control!.click();
        return Promise.resolve();
    });
};

describe('HeatingThermostatCollectionWidget: Komfort and Absenk', () => {
    it('Komfort writes 21 and Absenk 17 into the set-point, one state per action', async () => {
        const container = await mount(statusData(), reporting({ soll: 19 }));

        await press(pill(container, 'komfort'));
        expect(writes()).toEqual([[neutral('soll'), 21]]);

        socket.setState.mockClear();
        await press(pill(container, 'absenk'));
        expect(writes()).toEqual([[neutral('soll'), 17]]);
    });
});

/** Own data points of these tests, behind the same socket. */
const OWN = {
    /** A set-point without `common.min/max` and without a step. */
    bareSetpoint: 'hz.own.bare.setpoint',
    /** A set-point that is not writable. */
    readOnlySetpoint: 'hz.own.readonly.setpoint',
    /** A writable „Betriebsart setzen“. */
    modeSet: 'hz.own.mode.set',
    /** A „Betriebsart“ that is not writable. */
    readOnlyMode: 'hz.own.mode.readonly',
} as const;

const ownState = (id: string, common: Record<string, unknown>): ioBroker.Object =>
    ({ _id: id, type: 'state', common: { name: id, read: true, ...common }, native: {} }) as ioBroker.Object;

Object.assign(DEVICES.objects, {
    [OWN.bareSetpoint]: ownState(OWN.bareSetpoint, {
        role: 'level.temperature',
        type: 'number',
        unit: '°C',
        write: true,
    }),
    [OWN.readOnlySetpoint]: ownState(OWN.readOnlySetpoint, {
        role: 'level.temperature',
        type: 'number',
        unit: '°C',
        min: 5,
        max: 30,
        write: false,
    }),
    [OWN.modeSet]: ownState(OWN.modeSet, { role: 'level.mode.thermostat', type: 'number', write: true }),
    [OWN.readOnlyMode]: ownState(OWN.readOnlyMode, { role: 'level.mode.thermostat', type: 'number', write: false }),
});

/** Lets the write chain's debounce (300 ms) pass. */
const debounced = (): Promise<void> => act(() => new Promise<void>(resolve => setTimeout(resolve, 350)));

/** The ± button of a direction; `null` when it is not there. */
const stepButton = (container: HTMLElement, direction: 'down' | 'up'): HTMLButtonElement | null =>
    container.querySelector<HTMLButtonElement>(`[data-heating-step="${direction}"]`);

/** The pills of the pill row present, in display order. */
const pillKeys = (container: HTMLElement): string[] =>
    [...container.querySelectorAll('[data-heating-slot="pills"] [data-widget-family-pill]')].map(element =>
        element.getAttribute('data-widget-family-pill')!,
    );

/** The lit pills of the pill row. */
const litPills = (container: HTMLElement): string[] =>
    [...container.querySelectorAll('[data-heating-slot="pills"] [data-widget-family-pill][aria-pressed="true"]')].map(
        element => element.getAttribute('data-widget-family-pill')!,
    );

/** The shown set-point. */
const shownSetpoint = (container: HTMLElement): string | null | undefined =>
    container.querySelector('[data-heating-setpoint]')?.textContent;

describe('HeatingThermostatCollectionWidget: pills', () => {
    it('shows Absenk, Komfort and Aus in Groß, with the values they write', async () => {
        const container = await mount(statusData(), reporting({ soll: 19 }));

        expect(pillKeys(container)).toEqual(['absenk', 'komfort', 'aus']);
        expect(
            [...container.querySelectorAll('[data-widget-family-pill-detail]')].map(element => element.textContent),
        ).toEqual(['17.0 °C', '21.0 °C']);
    });

    it('writes the widget values of Komfort and Absenk', async () => {
        const container = await mount(statusData({ komfort: 22.5, absenk: 16 }), reporting({ soll: 19 }));

        await press(pill(container, 'komfort'));
        await press(pill(container, 'absenk'));
        expect(writes()).toEqual([
            [neutral('soll'), 22.5],
            [neutral('soll'), 16],
        ]);
    });

    it('lights a pill while the reported set-point equals its value, not while it has not reported', async () => {
        expect(litPills(await mount(statusData(), reporting({ soll: 21 })))).toEqual(['komfort']);
        expect(litPills(await mount(statusData(), reporting({ soll: 17 })))).toEqual(['absenk']);
        expect(litPills(await mount(statusData(), reporting({ soll: 19.5 })))).toEqual([]);

        const notReported = { ...reporting({ soll: 21 }), [`${neutral('soll')}.q`]: 0x20 };
        expect(litPills(await mount(statusData(), notReported))).toEqual([]);
    });

    it('stands only in Groß', async () => {
        const mittel = await mount(statusData(), reporting({ soll: 19 }), { width: 300, height: 400 });
        expect(mittel.querySelector('[data-heating-dial]')).not.toBeNull();
        expect(pillKeys(mittel)).toEqual([]);
    });
});

describe('HeatingThermostatCollectionWidget: Aus', () => {
    it('writes the first value of `aus` into „Betriebsart setzen“ where it is bound', async () => {
        const data = statusData({ betriebsartSetzen: OWN.modeSet, betriebsartSetzenZuordnung: { aus: [7, 8] } });
        const container = await mount(data, reporting({ soll: 19 }));

        await press(pill(container, 'aus'));
        expect(writes()).toEqual([[OWN.modeSet, 7]]);
    });

    it('writes through „Betriebsart“ without „Betriebsart setzen“', async () => {
        const container = await mount(statusData(), reporting({ soll: 19 }));

        await press(pill(container, 'aus'));
        expect(writes()).toEqual([[neutral('betriebsart'), 3]]);
    });

    it('writes the real minimum into the set-point without a mapped `aus` (5 °C)', async () => {
        const data = statusData({ betriebsartZuordnung: { auto: [0], manuell: [1] } });
        const container = await mount(data, reporting({ soll: 19 }));

        await press(pill(container, 'aus'));
        expect(writes()).toEqual([[neutral('soll'), 5]]);
    });

    it('shows no Aus without a mapped `aus` and without a real minimum', async () => {
        const data = statusData({ soll: OWN.bareSetpoint, betriebsartZuordnung: { auto: [0], manuell: [1] } });
        const container = await mount(data, reportingIds({ [OWN.bareSetpoint]: 19 }));

        expect(pillKeys(container)).toEqual(['absenk', 'komfort']);
    });

    it('lights Aus by the rule of the chip „Aus“', async () => {
        const off = await mount(statusData(), reporting({ soll: 19, betriebsart: 3 }));
        expect(litPills(off)).toEqual(['aus']);

        expect(litPills(await mount(statusData(), reporting({ soll: 19, betriebsart: 1 })))).toEqual([]);
    });

    it('shows no Aus where its operating-mode target is not writable', async () => {
        const data = statusData({ betriebsart: OWN.readOnlyMode });
        const container = await mount(data, reportingIds({ [OWN.readOnlyMode]: 1 }, reporting({ soll: 19 })));

        expect(pillKeys(container)).toEqual(['absenk', 'komfort']);
    });
});

describe('HeatingThermostatCollectionWidget: ± and the scale', () => {
    it('± writes one step of 0.5 K after the debounce, one state per press', async () => {
        const container = await mount(statusData(), reporting({ soll: 21 }));

        await press(stepButton(container, 'up'));
        expect(writes()).toEqual([]);
        await debounced();
        expect(writes()).toEqual([[neutral('soll'), 21.5]]);

        socket.setState.mockClear();
        await press(stepButton(container, 'down'));
        await debounced();
        expect(writes()).toEqual([[neutral('soll'), 20.5]]);
    });

    it('snaps a set-point off the grid to the next step', async () => {
        const container = await mount(statusData(), reporting({ soll: 20.3 }));

        await press(stepButton(container, 'up'));
        await debounced();
        expect(writes()).toEqual([[neutral('soll'), 20.5]]);
    });

    it('locks + at the maximum and − at the minimum of the real limits (5–30)', async () => {
        const top = await mount(statusData(), reporting({ soll: 30 }));
        expect([stepButton(top, 'down')!.disabled, stepButton(top, 'up')!.disabled]).toEqual([false, true]);

        const bottom = await mount(statusData(), reporting({ soll: 5 }));
        expect([stepButton(bottom, 'down')!.disabled, stepButton(bottom, 'up')!.disabled]).toEqual([true, false]);
    });

    it('runs on 5–30 °C for a set-point without `common.min/max`', async () => {
        const data = { soll: OWN.bareSetpoint };
        const top = await mount(data, reportingIds({ [OWN.bareSetpoint]: 30 }));
        expect(stepButton(top, 'up')!.disabled).toBe(true);
        expect(top.querySelector('[data-heating-ring]')?.getAttribute('aria-valuemax')).toBe('30');

        const bottom = await mount(data, reportingIds({ [OWN.bareSetpoint]: 5 }));
        expect(stepButton(bottom, 'down')!.disabled).toBe(true);
        expect(bottom.querySelector('[data-heating-ring]')?.getAttribute('aria-valuemin')).toBe('5');
    });

    it('runs on the real limits 4.5–30.5 °C where the object has them', async () => {
        const setpoint = wth2('1.SET_POINT_TEMPERATURE');
        const data = { soll: setpoint };

        const below = await mount(data, reportingIds({ [setpoint]: 30 }));
        await press(stepButton(below, 'up'));
        await debounced();
        expect(writes()).toEqual([[setpoint, 30.5]]);

        const top = await mount(data, reportingIds({ [setpoint]: 30.5 }));
        expect(stepButton(top, 'up')!.disabled).toBe(true);
        const bottom = await mount(data, reportingIds({ [setpoint]: 4.5 }));
        expect(stepButton(bottom, 'down')!.disabled).toBe(true);
    });

    it('stands with the big set-point in Quer and Kompakt, and in the tile from about 220 px', async () => {
        for (const box of [
            { width: 456, height: 120 },
            { width: 256, height: 150 },
            { width: 197, height: 64 },
        ]) {
            const container = await mount(statusData(), reporting({ soll: 21 }), box);
            expect([stepButton(container, 'down'), stepButton(container, 'up')]).not.toContain(null);
        }

        const narrowTile = await mount(statusData(), reporting({ soll: 21 }), { width: 196, height: 64 });
        expect(stepButton(narrowTile, 'up')).toBeNull();
    });

    it('draws the big set-point of Kompakt no wider than its row beside ± (300 × 190 px outer)', async () => {
        const container = await mount(statusData(), reporting({ soll: 21 }), { width: 274, height: 164 });
        const setpoint = container.querySelector<HTMLElement>(
            '[data-heating-slot="setpoint"] [data-heating-setpoint]',
        )!;
        const font = parseFloat(getComputedStyle(setpoint).fontSize);
        const step = parseFloat(getComputedStyle(stepButton(container, 'up')!).width);

        // „21,0 °C“ measured 161 px wide at 48 px of font; ± with 12 px of gap at the design, both at
        // the set-point's Maßstab (font / 48).
        expect(step).toBeGreaterThanOrEqual(40);
        expect(font * (161 / 48) + 2 * step + 2 * 12 * (font / 48)).toBeLessThanOrEqual(274);
    });

    it('draws the set-point of the tile so that ± and the footer fit (240 × 110 and 240 × 130 px outer)', async () => {
        // „21,0 °C“ measured 161 px wide at 48 px of font, its line 1.2 × the font; ± with 6 px of gap;
        // head row 20 px, the footer line 28 px at the design, 4 px between the rows.
        const fontOf = (container: HTMLElement): number =>
            parseFloat(
                getComputedStyle(
                    container.querySelector<HTMLElement>('[data-widget-family-tile] [data-heating-setpoint]')!,
                ).fontSize,
            );
        const stepOf = (container: HTMLElement): number =>
            parseFloat(getComputedStyle(stepButton(container, 'up')!).width);

        const withButtons = await mount(statusData(), reporting({ soll: 21 }), { width: 214, height: 84 });
        expect(stepOf(withButtons)).toBeGreaterThanOrEqual(40);
        expect(fontOf(withButtons) * (161 / 48) + 2 * stepOf(withButtons) + 2 * 6).toBeLessThanOrEqual(214);

        const withFooter = await mount(statusData(), reporting({ soll: 21 }), { width: 214, height: 104 });
        const scale = stepOf(withFooter) / 44;
        expect(withFooter.querySelector('[data-widget-family-tile] [data-heating-actual]')).not.toBeNull();
        expect(20 + 4 + Math.max(44 * scale, 1.2 * fontOf(withFooter)) + 4 + 28 * scale).toBeLessThanOrEqual(104);
    });

    it("grows the tile's ± with the plan's Maßstab", async () => {
        const stepOf = async (box: ContentBox): Promise<number> =>
            parseFloat(
                getComputedStyle(stepButton(await mount(statusData(), reporting({ soll: 21 }), box), 'up')!).width,
            );

        // The plan: 0.909 at the least box of ±, 1.072 in a tile of 230 × 130 px.
        expect(await stepOf({ width: 197, height: 64 })).toBeCloseTo(40, 3);
        expect(await stepOf({ width: 230, height: 130 })).toBeCloseTo(44 * 1.072, 3);
    });

    it('keeps the set-point of the dial inside the ring in Mittel (330 × 450 px outer)', async () => {
        const container = await mount(statusData(), reporting({ soll: 21 }), { width: 304, height: 424 });
        const dial = container.querySelector<HTMLElement>('[data-heating-dial]')!;
        const size = parseFloat(getComputedStyle(dial).width);
        const font = parseFloat(getComputedStyle(dial.querySelector<HTMLElement>('[data-heating-setpoint]')!).fontSize);
        const k = size / 320;

        // „21,0 °C“ measured 161 px wide at 48 px of font, its line 1.2 × the font; below it 4 px of gap
        // and the 28 px actual line, centred above 26 units; the ring's inner edge at 111 units.
        const top = 13 * k + (1.2 * font + 4 + 28) / 2;
        expect(Math.hypot((font * (161 / 48)) / 2, top)).toBeLessThanOrEqual(111 * k);
    });

    it('steps from the tile', async () => {
        const tile = await mount(statusData(), reporting({ soll: 21 }), { width: 197, height: 68 });

        await press(stepButton(tile, 'down'));
        await debounced();
        expect(writes()).toEqual([[neutral('soll'), 20.5]]);
        expect(tile.querySelector('[data-widget-family-tile] button[aria-expanded="true"]')).toBeNull();
    });

    it('draws the tile’s ± at the Abblendung, above the tile button and operable', async () => {
        // ± fades with the zone in every type (ADR-0124 Nachtrag 2026-11-29, family question).
        const opacityIn = (element: Element, top: Element): number => {
            let product = 1;
            for (let at: Element | null = element; at && at !== top; at = at.parentElement) {
                product *= Number(getComputedStyle(at).opacity || 1);
            }
            return product;
        };
        const reachable = await mount(statusData(), reporting({ soll: 21 }), { width: 214, height: 84 });
        const reachableTile = reachable.querySelector('[data-widget-family-tile]')!;
        expect(opacityIn(stepButton(reachable, 'up')!, reachableTile)).toBe(1);

        const container = await mount(statusData(), reporting({ soll: 21, erreichbarkeit: false }), {
            width: 214,
            height: 84,
        });
        const tile = container.querySelector('[data-widget-family-tile]')!;
        for (const direction of ['down', 'up'] as const) {
            expect(opacityIn(stepButton(container, direction)!, tile)).toBeCloseTo(0.4);
        }

        await press(stepButton(container, 'up'));
        await debounced();
        expect(writes()).toEqual([[neutral('soll'), 21.5]]);
        expect(tile.querySelector('[data-widget-family-tile] > button')?.getAttribute('aria-expanded')).toBe('false');
    });
});

describe('HeatingThermostatCollectionWidget: Voll draws at its Maßstab (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“)', () => {
    /** The rendered px of a style property. */
    const px = (element: Element | null, property: 'width' | 'height' | 'fontSize'): number =>
        parseFloat(getComputedStyle(element as HTMLElement)[property]);

    it.each([
        ['Mittel, tall and narrow (380 × 800 px outer)', { width: 332, height: 752 }],
        ['Groß, its column narrower than the ring', { width: 370, height: 900 }],
        ['Groß at the start box', { width: 396, height: 636 }],
        ['Mittel in the narrowest grid section', { width: 272, height: 608 }],
        ['Groß in a very large box', { width: 2000, height: 2000 }],
    ])('%s: ring, ± and the set-point as the plan names them', async (_case, box) => {
        const plan = thermostatPlan('voll', box, true);
        const container = await mount(statusData(), reporting({ soll: 21 }), box);
        const dial = container.querySelector('[data-heating-dial]');

        expect(container.querySelector('[data-heating-arrangement]')?.getAttribute('data-heating-arrangement')).toBe(
            plan.arrangement,
        );
        expect(px(dial, 'width')).toBeCloseTo(plan.dial.size, 1);
        expect(px(stepButton(container, 'up'), 'width')).toBeCloseTo(plan.dial.step, 1);
        expect(px(dial!.querySelector('[data-heating-setpoint]'), 'fontSize')).toBe(plan.dial.font);
    });

    it.each([
        ['Mittel of the finding (330 × 620 px outer)', { width: 282, height: 572 }],
        ['Mittel in the narrowest grid section', { width: 272, height: 608 }],
        ['Groß at its least box', { width: 360, height: 505 }],
        ['Breit at its least box', { width: 622, height: 252 }],
        ['Groß at the start box', { width: 396, height: 636 }],
    ])("draws the ring's scale labels in %s: at least 11 px, inside the dial, off the ticks", async (_case, box) => {
        const container = await mount(statusData(), reporting({ soll: 21 }), box);
        const svg = container.querySelector<SVGSVGElement>('[data-heating-dial] svg')!;
        const [minX, minY, viewWidth, viewHeight] = svg.getAttribute('viewBox')!.split(' ').map(Number);
        const perUnit = parseFloat(svg.style.width) / viewWidth;
        const [cx, cy] = [minX + viewWidth / 2, minY + viewHeight / 2];
        // The long ticks' outer end, read from the drawn path, with their round cap.
        const major = [...container.querySelectorAll<SVGPathElement>('[data-heating-dial] path')][1];
        const points = major
            .getAttribute('d')!
            .match(/-?\d+(\.\d+)?/g)!
            .map(Number);
        let ticksEnd = 0;
        for (let at = 0; at < points.length; at += 2) {
            ticksEnd = Math.max(ticksEnd, Math.hypot(points[at] - cx, points[at + 1] - cy));
        }
        const ticksOuter = ticksEnd + parseFloat(major.style.strokeWidth) / 2;
        const labels = [...container.querySelectorAll<SVGTextElement>('[data-heating-dial] text')];

        expect(labels.map(label => label.textContent)).toEqual(['5', '10', '15', '20', '25', '30']);
        for (const label of labels) {
            const font = parseFloat(label.style.fontSize);
            // The digits' box, centred on its point: 0.6 em per digit and 0.75 em high — lining
            // figures of the usual UI fonts (Roboto: 0.56 em advance, 0.71 em high).
            const halfWidth = 0.3 * font * label.textContent.length;
            const halfHeight = 0.375 * font;
            const [x, y] = [Number(label.getAttribute('x')), Number(label.getAttribute('y'))];
            const nearest = Math.hypot(
                Math.max(0, Math.abs(x - cx) - halfWidth),
                Math.max(0, Math.abs(y - cy) - halfHeight),
            );

            expect(font * perUnit).toBeGreaterThanOrEqual(11 - 1e-6);
            expect(x - halfWidth).toBeGreaterThanOrEqual(minX);
            expect(x + halfWidth).toBeLessThanOrEqual(minX + viewWidth);
            expect(y - halfHeight).toBeGreaterThanOrEqual(minY);
            expect(y + halfHeight).toBeLessThanOrEqual(minY + viewHeight);
            expect(nearest).toBeGreaterThan(ticksOuter);
        }
    });

    it('fills a tall, narrow box with the ring: 332 px instead of 280 px', async () => {
        const container = await mount(statusData(), reporting({ soll: 21 }), { width: 332, height: 752 });

        expect(px(container.querySelector('[data-heating-dial]'), 'width')).toBe(332);
    });

    it('lays a wide, low box out as Breit: the ring, and beside it the whole rest of Groß', async () => {
        const box = { width: 752, height: 472 };
        const plan = thermostatPlan('voll', box, true);
        const container = await mount(statusData(), reporting({ soll: 21, betriebsart: 0, ventil: 35 }), box);
        const breit = container.querySelector('[data-heating-region="breit"]')!;
        const side = breit.querySelector('[data-heating-region="side"]')!;

        expect(plan.arrangement).toBe('breit');
        expect(container.querySelector('[data-heating-arrangement]')?.getAttribute('data-heating-arrangement')).toBe(
            'breit',
        );
        expect(breit.querySelector(':scope > [data-heating-slot="dial"] [data-heating-dial]')).not.toBeNull();
        expect(
            ['head', 'hint', 'pills', 'modes', 'readings'].map(
                name => side.querySelector(`[data-heating-slot="${name}"]`) !== null,
            ),
        ).toEqual([true, true, true, true, true]);
        expect(side.querySelector('[data-heating-head-symbol]')).not.toBeNull();
        expect(px(side, 'width')).toBeCloseTo((plan as { column: number }).column, 1);
        expect(px(breit.querySelector('[data-heating-dial]'), 'width')).toBeCloseTo(plan.dial.size, 1);
        expect(px(stepButton(container, 'up'), 'width')).toBeCloseTo(plan.dial.step, 1);
    });

    it("keeps Groß's pills, operating modes and readings in the plan's column", async () => {
        const box = { width: 900, height: 800 };
        const plan = thermostatPlan('voll', box, true);
        const container = await mount(statusData(), reporting({ soll: 21 }), box);
        const column = container.querySelector('[data-heating-region="controls"]');

        expect(plan.arrangement).toBe('gross');
        expect(px(column, 'width')).toBeCloseTo((plan as { column: number }).column, 1);
        expect(column?.querySelector('[data-widget-family-pills]')).not.toBeNull();
    });
});

/** Fires a pointer event on the ring at a point of its 320-unit box. */
const pointer = async (ring: Element, type: string, [x, y]: [number, number]): Promise<void> => {
    await act(() => {
        ring.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1 }));
        return Promise.resolve();
    });
};

/** The ring of a mounted dial, laid out as a 320 × 320 px box at the origin. */
const ringOf = (container: HTMLElement): Element => {
    const ring = container.querySelector('[data-heating-ring]')!;
    ring.getBoundingClientRect = () => ({ left: 0, top: 0, width: 320, height: 320 }) as DOMRect;
    return ring;
};

/** Points of the ring (radius 118 around 160/160): the top and the right. */
const RING_TOP: [number, number] = [160, 42];
const RING_RIGHT: [number, number] = [278, 160];

describe('HeatingThermostatCollectionWidget: dragging the ring', () => {
    it('shows the value while dragging and writes it once on release', async () => {
        const container = await mount(statusData(), reporting({ soll: 21 }));
        const ring = ringOf(container);

        // Top of 5–30: 17.5; right: 225° of 270° → 25.83 → 26.0 on the 0.5 grid.
        await pointer(ring, 'pointerdown', RING_TOP);
        expect(shownSetpoint(container)).toBe('17.5 °C');
        await pointer(ring, 'pointermove', RING_RIGHT);
        expect(shownSetpoint(container)).toBe('26.0 °C');
        expect(writes()).toEqual([]);

        await pointer(ring, 'pointerup', RING_RIGHT);
        expect(writes()).toEqual([[neutral('soll'), 26]]);
    });

    it('takes the real limits: the top of 4.5–30.5 is 17.5', async () => {
        const setpoint = wth2('1.SET_POINT_TEMPERATURE');
        const container = await mount({ soll: setpoint }, reportingIds({ [setpoint]: 21 }));
        const ring = ringOf(container);

        await pointer(ring, 'pointerdown', [
            160 + 118 * Math.cos(Math.PI * 1.25),
            160 + 118 * Math.sin(Math.PI * 1.25),
        ]);
        await pointer(ring, 'pointerup', RING_TOP);
        // 225° is 90° along the 270° ring: 4.5 + 26 / 3 = 13.17 → 13.0.
        expect(writes()).toEqual([[setpoint, 13]]);
    });

    it('writes nothing on a cancelled drag or a press beside the ring', async () => {
        const container = await mount(statusData(), reporting({ soll: 21 }));
        const ring = ringOf(container);

        await pointer(ring, 'pointerdown', RING_TOP);
        await pointer(ring, 'pointercancel', RING_TOP);
        await pointer(ring, 'pointerdown', [160, 160]);
        await pointer(ring, 'pointerup', [160, 160]);
        expect(writes()).toEqual([]);
        expect(shownSetpoint(container)).toBe('21.0 °C');
    });

    it('steps like ± with the arrow keys', async () => {
        const container = await mount(statusData(), reporting({ soll: 21 }));
        const ring = ringOf(container);
        expect(ring.getAttribute('tabindex')).toBe('0');

        await act(() => {
            ring.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowUp' }));
            return Promise.resolve();
        });
        await debounced();
        expect(writes()).toEqual([[neutral('soll'), 21.5]]);
    });

    it('writes nothing when released on the reported value', async () => {
        const container = await mount(statusData(), reporting({ soll: 17.5 }));
        const ring = ringOf(container);

        await pointer(ring, 'pointerdown', RING_TOP);
        await pointer(ring, 'pointerup', RING_TOP);
        expect(writes()).toEqual([]);
    });
});

describe('HeatingThermostatCollectionWidget: set-point not reported', () => {
    const notReported = (): Record<string, unknown> => ({
        ...reporting({ soll: 21 }),
        [`${neutral('soll')}.q`]: 0x20,
    });

    it('locks ± and the ring while the set-point has not reported (q = 0x20)', async () => {
        const container = await mount(statusData(), notReported());
        expect([stepButton(container, 'down')!.disabled, stepButton(container, 'up')!.disabled]).toEqual([true, true]);
        const ring = ringOf(container);
        expect([ring.getAttribute('aria-disabled'), ring.getAttribute('tabindex')]).toEqual(['true', '-1']);

        await pointer(ring, 'pointerdown', RING_TOP);
        await pointer(ring, 'pointerup', RING_TOP);
        expect(writes()).toEqual([]);
    });

    it('locks them as well on the host placeholder (val "null", q = 0)', async () => {
        const values = { ...reporting({}), [`${neutral('soll')}.val`]: 'null', [`${neutral('soll')}.q`]: 0 };
        const container = await mount(statusData(), values);

        expect(stepButton(container, 'up')!.disabled).toBe(true);
    });

    it('still writes Komfort, Absenk and Aus', async () => {
        const container = await mount(statusData(), notReported());

        await press(pill(container, 'komfort'));
        await press(pill(container, 'absenk'));
        await press(pill(container, 'aus'));
        expect(writes()).toEqual([
            [neutral('soll'), 21],
            [neutral('soll'), 17],
            [neutral('betriebsart'), 3],
        ]);
    });
});

describe('HeatingThermostatCollectionWidget: set-point not writable', () => {
    it('shows no control that writes into it, and Aus only through the writable operating mode', async () => {
        const data = statusData({ soll: OWN.readOnlySetpoint });
        const values = reportingIds({ [OWN.readOnlySetpoint]: 21 });
        const container = await mount(data, values);

        expect([stepButton(container, 'down'), stepButton(container, 'up')]).toEqual([null, null]);
        expect(pillKeys(container)).toEqual(['aus']);
        const ring = ringOf(container);
        expect(ring.getAttribute('aria-disabled')).toBe('true');
        await pointer(ring, 'pointerdown', RING_TOP);
        await pointer(ring, 'pointerup', RING_TOP);
        await debounced();
        expect(writes()).toEqual([]);

        const minimumOnly = await mount({ ...data, betriebsartZuordnung: { auto: [0] } }, values);
        expect(pillKeys(minimumOnly)).toEqual([]);

        for (const box of [
            { width: 456, height: 120 },
            { width: 214, height: 84 },
        ]) {
            expect(stepButton(await mount(data, values, box), 'up')).toBeNull();
        }
    });
});

/** The pills of the operating-mode segment (with the Urlaub row), in display order. */
const modeKeys = (container: HTMLElement): string[] =>
    [
        ...container.querySelectorAll(
            '[data-heating-slot="modes"] :is([data-heating-pill], [data-widget-family-pill])',
        ),
    ].map(element => (element.getAttribute('data-heating-pill') ?? element.getAttribute('data-widget-family-pill'))!);

/** The lit pills of the operating-mode segment. */
const litModes = (container: HTMLElement): string[] =>
    [
        ...container.querySelectorAll(
            '[data-heating-slot="modes"] :is([data-heating-pill], [data-widget-family-pill])[aria-pressed="true"]',
        ),
    ].map(element => (element.getAttribute('data-heating-pill') ?? element.getAttribute('data-widget-family-pill'))!);

/** A pill of the operating-mode segment by its key. */
const modePill = (container: HTMLElement, key: string): HTMLButtonElement | null =>
    container.querySelector<HTMLButtonElement>(
        `[data-heating-slot="modes"] :is([data-heating-pill="${key}"], [data-widget-family-pill="${key}"])`,
    );

describe('HeatingThermostatCollectionWidget: operating mode', () => {
    it('writes the first device value of Auto and Manuell into „Betriebsart“ without „Betriebsart setzen“', async () => {
        const data = statusData({ betriebsartZuordnung: { auto: [0, 5], manuell: [1, 6], aus: [3] } });
        const container = await mount(data, reporting({ betriebsart: 1 }));

        expect(modeKeys(container)).toEqual(['auto', 'manuell', 'boost']);
        expect(litModes(container)).toEqual(['manuell']);
        await press(modePill(container, 'auto'));
        await press(modePill(container, 'manuell'));
        expect(writes()).toEqual([
            [neutral('betriebsart'), 0],
            [neutral('betriebsart'), 1],
        ]);
    });

    it('HmIP-like: Auto writes 0 and Manuell 1 into „Betriebsart setzen“, lit by the read operating mode', async () => {
        const data = {
            soll: wth2('1.SET_POINT_TEMPERATURE'),
            betriebsart: wth2('1.SET_POINT_MODE'),
            betriebsartZuordnung: { auto: [0], manuell: [1], urlaub: [2] },
            betriebsartSetzen: wth2('1.CONTROL_MODE'),
            betriebsartSetzenZuordnung: { auto: [0], manuell: [1] },
        };
        const container = await mount(data, reportingIds({ [wth2('1.SET_POINT_MODE')]: 0 }));

        expect(modeKeys(container)).toEqual(['auto', 'manuell']);
        expect(litModes(container)).toEqual(['auto']);
        await press(modePill(container, 'manuell'));
        await press(modePill(container, 'auto'));
        expect(writes()).toEqual([
            [wth2('1.CONTROL_MODE'), 1],
            [wth2('1.CONTROL_MODE'), 0],
        ]);
    });

    it('shows no pill for a value mapped as „nicht vorhanden“ (empty list) or not mapped', async () => {
        const data = statusData({ betriebsartZuordnung: { auto: [], manuell: [1] } });

        expect(modeKeys(await mount(data, reporting({ betriebsart: 1 })))).toEqual(['manuell', 'boost']);
    });

    it('shows no Auto or Manuell where the target is not writable — a bound „Betriebsart setzen“ never falls back', async () => {
        const readOnly = statusData({ betriebsart: OWN.readOnlyMode });
        expect(modeKeys(await mount(readOnly, reportingIds({ [OWN.readOnlyMode]: 1 }, reporting({}))))).toEqual([
            'boost',
        ]);

        const readOnlySet = statusData({
            betriebsartSetzen: OWN.readOnlyMode,
            betriebsartSetzenZuordnung: { auto: [0], manuell: [1] },
        });
        expect(modeKeys(await mount(readOnlySet, reporting({ betriebsart: 1 })))).toEqual(['boost']);
    });

    it('lights no pill for a device value without a mapping; the chip names the raw value', async () => {
        const data = statusData({
            ventilAnzahl: 0,
            ventil1: undefined,
            betriebsartZuordnung: { auto: [0], manuell: [1] },
        });
        const container = await mount(data, reporting({ betriebsart: 3 }));

        expect(modeKeys(container)).toEqual(['auto', 'manuell', 'boost']);
        expect(litModes(container)).toEqual([]);
        expect(chipOf(container)).toEqual(['3', 'neutral']);
    });

    it('stands in Groß and in Quer from sufficient height, not in Mittel, Kompakt or a low Quer', async () => {
        const at = async (box: ContentBox): Promise<string[]> =>
            modeKeys(await mount(statusData(), reporting({ betriebsart: 0 }), box));

        expect(await at({ width: 741, height: 194 })).toEqual(['auto', 'manuell', 'boost']);
        expect(await at({ width: 741, height: 135 })).toEqual(['auto', 'manuell', 'boost']);
        expect(await at({ width: 741, height: 134 })).toEqual([]);
        expect(await at({ width: 300, height: 400 })).toEqual([]);
        expect(await at({ width: 256, height: 150 })).toEqual([]);
    });

    it('stays in Quer with the segment where Kompakt would draw larger (789 × 290 px outer: 741 × 242 px)', async () => {
        const container = await mount(statusData(), reporting({ betriebsart: 0 }), { width: 741, height: 242 });

        expect(container.querySelector('[data-heating-arrangement]')?.getAttribute('data-heating-arrangement')).toBe(
            'quer',
        );
        expect(modeKeys(container)).toEqual(['auto', 'manuell', 'boost']);
        // The segment stands in the middle below the head row.
        expect(container.querySelector('[data-heating-region="middle"] [data-heating-slot="modes"]')).not.toBeNull();
    });
});

describe('HeatingThermostatCollectionWidget: the operating-mode segment (ADR-0124 Nachtrag 2026-11-29 design review)', () => {
    /** The tones of the theme the widget draws in: the host's light theme without a user theme. */
    const theme = resolveCollectionTheme(Theme('light'), undefined, {});
    const quiet = neutralColors(theme);
    const accent = accentColors(theme);
    /** A colour as the browser writes it, without spaces. */
    const css = (color: string | null | undefined): string => (color ?? '').replace(/\s+/g, '');
    /** The segment block in the modes slot. */
    const segmentOf = (container: HTMLElement): HTMLElement | null =>
        container.querySelector<HTMLElement>('[data-heating-slot="modes"] [data-heating-segment]');
    /** The segment's parts, in display order. */
    const partsOf = (segment: HTMLElement): HTMLElement[] => [
        ...segment.querySelectorAll<HTMLElement>('[data-heating-pill]'),
    ];

    it('draws Auto, Manuell and Boost as one named group, the chosen part pressed', async () => {
        const container = await mount(statusData(), reporting({ betriebsart: 1 }));
        const segment = segmentOf(container)!;

        expect(segment).not.toBeNull();
        expect([segment.getAttribute('role'), segment.getAttribute('aria-label')]).toEqual([
            'group',
            'heating_betriebsart',
        ]);
        expect(partsOf(segment).map(part => part.getAttribute('data-heating-pill'))).toEqual([
            'auto',
            'manuell',
            'boost',
        ]);
        expect(partsOf(segment).map(part => part.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
    });

    it('puts a symbol before the word of each part: clock, sliders, bolt', async () => {
        const container = await mount(statusData(), reporting({ betriebsart: 0 }));
        const parts = partsOf(segmentOf(container)!);

        expect(
            parts.map(part => {
                const symbol = part.querySelector('[data-heating-segment-symbol]');
                return [
                    symbol?.getAttribute('data-heating-segment-symbol'),
                    symbol?.getAttribute('aria-hidden'),
                    part.firstElementChild === symbol,
                ];
            }),
        ).toEqual([
            ['clock', 'true', true],
            ['sliders', 'true', true],
            ['bolt', 'true', true],
        ]);
        expect(parts.map(part => part.textContent)).toEqual([
            'heating_neutral_auto',
            'heating_neutral_manuell',
            'heating_neutral_boost',
        ]);
    });

    it('frames the group with the 2:1 line and the faint Neutralstufe surface; its parts draw no line', async () => {
        const container = await mount(statusData(), reporting({ betriebsart: 1 }));
        const segment = segmentOf(container)!;
        const frame = getComputedStyle(segment);

        expect([css(frame.borderTopColor), css(frame.backgroundColor)]).toEqual([css(quiet.line), css(quiet.surface)]);
        expect(partsOf(segment).map(part => getComputedStyle(part).borderTopWidth)).toEqual(['0px', '0px', '0px']);
    });

    it('tints the chosen part in the Bedienakzent; the others take no surface of their own and the Neutralstufe label', async () => {
        const container = await mount(statusData(), reporting({ betriebsart: 1 }));
        const [auto, manuell] = partsOf(segmentOf(container)!).map(part => getComputedStyle(part));

        expect([css(manuell.backgroundColor), css(manuell.color)]).toEqual([css(accent.surface), css(accent.text)]);
        expect([css(auto.backgroundColor), css(auto.color)]).toEqual(['transparent', css(quiet.label)]);
    });

    it('chooses the operating mode by a tap as before: one held write per part', async () => {
        const container = await mount(statusData(), reporting({ betriebsart: 1 }));
        const [auto, , boost] = partsOf(segmentOf(container)!);

        await press(auto);
        await press(boost);
        expect(writes()).toEqual([
            [neutral('betriebsart'), 0],
            [neutral('boost'), true],
        ]);
    });

    it('shows the same segment in Quer', async () => {
        const container = await mount(statusData(), reporting({ betriebsart: 0 }), { width: 741, height: 194 });

        expect(container.querySelector('[data-heating-arrangement]')?.getAttribute('data-heating-arrangement')).toBe(
            'quer',
        );
        const segment = segmentOf(container)!;
        expect(partsOf(segment).map(part => part.getAttribute('data-heating-pill'))).toEqual([
            'auto',
            'manuell',
            'boost',
        ]);
        expect(partsOf(segment).every(part => part.querySelector('[data-heating-segment-symbol]'))).toBe(true);
    });

    it('keeps the running Urlaub in its own pill row below the segment', async () => {
        // The neutral device reports Urlaub as operating mode 2.
        const container = await mount(statusData(), reporting({ betriebsart: 2 }));
        const urlaub = modePill(container, 'urlaub')!;

        expect(urlaub).not.toBeNull();
        expect(segmentOf(container)!.contains(urlaub)).toBe(false);
        expect(urlaub.closest('[data-widget-family-pills]')).not.toBeNull();
    });
});

describe('HeatingThermostatCollectionWidget: the plan counts what the content shows', () => {
    const arrangementOf = (container: HTMLElement): string | null | undefined =>
        container.querySelector('[data-heating-arrangement]')?.getAttribute('data-heating-arrangement');

    it('counts a Meldung in the need of Voll only while it shows', async () => {
        // Groß's least box without a Meldung; the Meldung's padded hint line needs a few px more.
        const box = vollLeastBox('gross');

        expect(arrangementOf(await mount(statusData(), reporting({ soll: 21 }), box))).toBe('gross');
        expect(arrangementOf(await mount(statusData(), reporting({ soll: 21, batterieSchwach: true }), box))).toBe(
            'mittel',
        );
    });
});

describe('HeatingThermostatCollectionWidget: Theme-Ecken 96/0 lower the arrangement (ADR-0122 addendum 2026-11-28)', () => {
    // The preview host is gui-components' Theme('light'): vis-2 radius 4 px. The frame keeps the
    // Eckeneinzug of a 96 px corner, 92 · 0.2929 ≈ 26.95 px, and at 96/0 every side borders one
    // (the Rahmen-Geometrie, core/widget/frameGeometry.test): the box it publishes, and the plan
    // reads, is 53.9 px smaller on both axes than the frame's surface — rounded like a measurement.

    /** Theme-Ecken 96/0: top left and bottom right 96 px, the other two square. */
    const CORNERS_96_0: UserTheme = { corners: { topLeft: 96, topRight: 0, bottomRight: 96, bottomLeft: 0 } };

    /** The Eckeneinzug the frame publishes at 96/0. */
    const INSET_96_0 = { top: 26.95, right: 26.95, bottom: 26.95, left: 26.95 };

    const arrangementOf = (container: HTMLElement): string | null | undefined =>
        container.querySelector('[data-heating-arrangement]')?.getAttribute('data-heating-arrangement');

    /** The Raumthermostat in a box the frame publishes at 96/0, `published` px off Groß's least box on both axes. */
    const beyondGross = async (published: number): Promise<HTMLElement> => {
        const least = vollLeastBox('gross');
        return mount(statusData(), reporting({ soll: 21 }), {
            width: least.width + published,
            height: least.height + published,
            cornerInset: INSET_96_0,
        });
    };

    afterEach(async () => {
        clearDraftTheme();
        await act(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));
    });

    it('draws Groß at its least box without Theme-Ecken, and one arrangement lower under 96/0', async () => {
        const least = vollLeastBox('gross');
        expect(arrangementOf(await mount(statusData(), reporting({ soll: 21 }), least))).toBe('gross');

        setDraftTheme(CORNERS_96_0);
        await act(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));

        // The same surface under 96/0: 0 − 53.9 → 54 px off the least box.
        expect(arrangementOf(await beyondGross(-54))).toBe('mittel');
    });

    it('keeps Groß under 96/0 once the box holds the Eckeneinzug on both sides, not a pixel before', async () => {
        setDraftTheme(CORNERS_96_0);
        await act(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));

        // A surface + 54 px: 54 − 53.9 leaves Groß's least box; + 53 px leaves it 1 px short.
        expect(arrangementOf(await beyondGross(0))).toBe('gross');
        expect(arrangementOf(await beyondGross(-1))).not.toBe('gross');
    });
});

describe('HeatingThermostatCollectionWidget: Quer at its Maßstab', () => {
    /** The Raumthermostat in a box that draws Quer. */
    const querAt = async (box: ContentBox): Promise<HTMLElement> => {
        const container = await mount(statusData(), reporting({ soll: 21, betriebsart: 0 }), box);
        expect(container.querySelector('[data-heating-arrangement]')?.getAttribute('data-heating-arrangement')).toBe(
            'quer',
        );
        return container;
    };
    const stepOf = (container: HTMLElement): number => parseFloat(getComputedStyle(stepButton(container, 'up')!).width);
    const setpointSize = (container: HTMLElement): number =>
        parseFloat(
            getComputedStyle(
                container.querySelector<HTMLElement>('[data-heating-slot="setpoint"] [data-heating-setpoint]')!,
            ).fontSize,
        );

    it('stands the head block at the top and the operating-mode segment flush at the bottom', async () => {
        const container = await querAt({ width: 741, height: 194 });
        const head = container.querySelector('[data-heating-region="head"]')!;
        const middle = container.querySelector('[data-heating-region="middle"]')!;
        const modes = middle.querySelector<HTMLElement>('[data-heating-slot="modes"]')!;

        expect(head.nextElementSibling).toBe(middle);
        expect(head.contains(container.querySelector('[data-heating-slot="setpoint"]'))).toBe(true);
        // The rest of the height above the segment: it stands at the bottom, and scrolls from the top
        // when the box is too low.
        expect(getComputedStyle(modes).marginTop).toBe('auto');
        expect(getComputedStyle(middle).justifyContent).toBe('flex-start');
    });

    it('draws the set-point and ± larger with more height', async () => {
        const low = await querAt({ width: 741, height: 160 });
        const high = await querAt({ width: 741, height: 194 });

        // 741 × 160: Maßstab 1.031 with the segment; 741 × 194: 1.33.
        expect(stepOf(low)).toBeCloseTo(52 * 1.031, 3);
        expect(stepOf(high)).toBeCloseTo(52 * 1.33, 3);
        // The theme's h3 (48 px in the standard theme) at the Maßstab.
        expect(setpointSize(low)).toBeCloseTo(48 * 1.031, 3);
        expect(setpointSize(high)).toBeCloseTo(48 * 1.33, 3);
    });
});

/** Own Boost and Urlaub data points of these tests. */
const OWN_OVERRIDES = {
    /** A writable „Boost beenden“ (a button). */
    boostStop: 'hz.own.boost.stop',
    /** A „Boost beenden“ that is not writable. */
    readOnlyBoostStop: 'hz.own.boost.stop.readonly',
    /** A writable „Urlaub“. */
    holiday: 'hz.own.holiday',
} as const;

Object.assign(DEVICES.objects, {
    [OWN_OVERRIDES.boostStop]: ownState(OWN_OVERRIDES.boostStop, { role: 'button', type: 'boolean', write: true }),
    [OWN_OVERRIDES.readOnlyBoostStop]: ownState(OWN_OVERRIDES.readOnlyBoostStop, {
        role: 'button',
        type: 'boolean',
        write: false,
    }),
    [OWN_OVERRIDES.holiday]: ownState(OWN_OVERRIDES.holiday, { role: 'switch', type: 'boolean', write: true }),
});

describe('HeatingThermostatCollectionWidget: Boost pill', () => {
    it('starts Boost with `boost` = an', async () => {
        const container = await mount(statusData(), reporting({ boost: false }));

        expect(litModes(container)).not.toContain('boost');
        await press(modePill(container, 'boost'));
        expect(writes()).toEqual([[neutral('boost'), true]]);
    });

    it('ends a running Boost with `boost` = aus without „Boost beenden“', async () => {
        const container = await mount(statusData(), reporting({ boost: true }));

        expect(litModes(container)).toContain('boost');
        await press(modePill(container, 'boost'));
        expect(writes()).toEqual([[neutral('boost'), false]]);
    });

    it('ends a running Boost with `boostBeenden` = beenden where it is bound', async () => {
        const data = statusData({ boostBeenden: OWN_OVERRIDES.boostStop, boostBeendenZuordnung: { beenden: [true] } });
        const container = await mount(data, reporting({ boost: true }));

        await press(modePill(container, 'boost'));
        expect(writes()).toEqual([[OWN_OVERRIDES.boostStop, true]]);
    });

    it('follows „Boost läuft“ of the status: a running Boost by the operating mode ends through `boost` = aus', async () => {
        const container = await mount(statusData(), reporting({ betriebsart: 4, boost: 'x' }));

        expect(litModes(container)).toEqual(['boost']);
        await press(modePill(container, 'boost'));
        expect(writes()).toEqual([[neutral('boost'), false]]);
    });

    it('shows no Boost pill while the action a tap would take is not writable', async () => {
        const stopReadOnly = statusData({
            boostBeenden: OWN_OVERRIDES.readOnlyBoostStop,
            boostBeendenZuordnung: { beenden: [true] },
        });
        expect(modeKeys(await mount(stopReadOnly, reporting({ boost: true })))).toEqual(['auto', 'manuell']);
        expect(modeKeys(await mount(stopReadOnly, reporting({ boost: false })))).toEqual(['auto', 'manuell', 'boost']);

        const noStart = statusData({ boostZuordnung: { an: [], aus: [false] } });
        expect(modeKeys(await mount(noStart, reporting({ boost: false })))).toEqual(['auto', 'manuell']);
    });
});

describe('HeatingThermostatCollectionWidget: Urlaub pill', () => {
    const END = `${PREFIX}${NEUTRAL_DEVICE.baits.urlaubEnde}`;
    /** The neutral device with its holiday end bound as a pattern. */
    const holidayData = (extra: Record<string, unknown> = {}): Record<string, unknown> =>
        statusData({ urlaubEnde: END, urlaubEndeZuordnung: { zeitformat: 'YYYY_MM_DD HH:mm' }, ...extra });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('shows only while Urlaub runs, lit, with its end', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(new Date(2026, 10, 27, 12, 0, 0));
        const running = await mount(
            holidayData(),
            reportingIds({ [END]: '2026_11_29 18:00' }, reporting({ betriebsart: 2 })),
        );

        expect(modeKeys(running)).toEqual(['auto', 'manuell', 'boost', 'urlaub']);
        expect(litModes(running)).toEqual(['urlaub']);
        expect(modePill(running, 'urlaub')?.querySelector('[data-widget-family-pill-detail]')?.textContent).toBe(
            'heating_pill_bis(Sun, 11/29, 06:00 PM)',
        );

        const none = await mount(
            holidayData(),
            reportingIds({ [END]: '2026_11_29 18:00' }, reporting({ betriebsart: 0 })),
        );
        expect(modeKeys(none)).toEqual(['auto', 'manuell', 'boost']);
    });

    it('is ended by Auto or Manuell through „Betriebsart setzen“, as the CCU WebUI does', async () => {
        const data = {
            soll: wth2('1.SET_POINT_TEMPERATURE'),
            betriebsart: wth2('1.SET_POINT_MODE'),
            betriebsartZuordnung: { auto: [0], manuell: [1], urlaub: [2] },
            betriebsartSetzen: wth2('1.CONTROL_MODE'),
            betriebsartSetzenZuordnung: { auto: [0], manuell: [1] },
            urlaub: wth2('1.PARTY_MODE'),
            urlaubZuordnung: { an: [true], aus: [false] },
        };
        const container = await mount(
            data,
            reportingIds({ [wth2('1.SET_POINT_MODE')]: 2, [wth2('1.PARTY_MODE')]: true }),
        );

        expect(modeKeys(container)).toEqual(['auto', 'manuell', 'urlaub']);
        await press(modePill(container, 'auto'));
        await press(modePill(container, 'manuell'));
        expect(writes()).toEqual([
            [wth2('1.CONTROL_MODE'), 0],
            [wth2('1.CONTROL_MODE'), 1],
        ]);
    });

    it('writes nothing on a tap where `urlaub` is not writable (PARTY_MODE only shows)', async () => {
        const data = {
            soll: wth2('1.SET_POINT_TEMPERATURE'),
            urlaub: wth2('1.PARTY_MODE'),
            urlaubZuordnung: { an: [true], aus: [false] },
        };
        const container = await mount(data, reportingIds({ [wth2('1.PARTY_MODE')]: true }));
        const holiday = modePill(container, 'urlaub');

        expect(holiday?.disabled).toBe(true);
        await press(holiday);
        expect(writes()).toEqual([]);
    });

    it('writes `aus` of a writable `urlaub` on a tap of the active pill', async () => {
        const data = holidayData({ urlaub: OWN_OVERRIDES.holiday, urlaubZuordnung: { an: [true], aus: [false] } });
        const container = await mount(
            data,
            reportingIds({ [OWN_OVERRIDES.holiday]: true }, reporting({ betriebsart: 0 })),
        );

        expect(litModes(container)).toEqual(['auto', 'urlaub']);
        await press(modePill(container, 'urlaub'));
        expect(writes()).toEqual([[OWN_OVERRIDES.holiday, false]]);
    });
});

describe('HeatingThermostatCollectionWidget: inserted by the assistant (ids only)', () => {
    it('reads the operating mode and Boost of the HmIP-WTH-2 and writes what the pick would have stored', async () => {
        const data = Object.freeze({
            soll: wth2('1.SET_POINT_TEMPERATURE'),
            betriebsart: wth2('1.SET_POINT_MODE'),
            betriebsartSetzen: wth2('1.CONTROL_MODE'),
            boost: wth2('1.BOOST_MODE'),
        });
        const stored = JSON.stringify(data);
        const container = await mount(
            data,
            reportingIds({ [wth2('1.SET_POINT_MODE')]: 1, [wth2('1.BOOST_MODE')]: false }),
        );

        expect(modeKeys(container)).toEqual(['auto', 'manuell', 'boost']);
        expect(litModes(container)).toEqual(['manuell']);
        expect(chipOf(container)).toEqual(['heating_neutral_manuell', 'neutral']);
        await press(modePill(container, 'auto'));
        await press(modePill(container, 'manuell'));
        await press(modePill(container, 'boost'));
        expect(writes()).toEqual([
            [wth2('1.CONTROL_MODE'), 0],
            [wth2('1.CONTROL_MODE'), 1],
            [wth2('1.BOOST_MODE'), true],
        ]);
        expect(JSON.stringify(data)).toBe(stored);
        expect(socket.setObject).not.toHaveBeenCalled();
    });

    it('writes the neutral device’s first device values into „Betriebsart“ and reads a running Boost', async () => {
        const data = Object.freeze(
            neutralData({ betriebsart: neutral('betriebsart'), boost: neutral('boost'), ventilAnzahl: 0, ventil1: '' }),
        );
        const container = await mount(data, reporting({ betriebsart: 0, boost: true }));

        expect(litModes(container)).toEqual(['auto', 'boost']);
        expect(chipOf(container)).toEqual(['heating_status_boost', 'heizt']);
        await press(modePill(container, 'manuell'));
        await press(modePill(container, 'boost'));
        expect(writes()).toEqual([
            [neutral('betriebsart'), 1],
            [neutral('boost'), false],
        ]);
    });
});

describe('HeatingThermostatCollectionWidget: the Bedienakzent (ADR-0124 Nachtrag 2026-11-27)', () => {
    /** The accent of the theme the widget draws in: the host's light theme without a user theme. */
    const accent = accentColors(resolveCollectionTheme(Theme('light'), undefined, {}));
    /** A colour as the browser writes it, without spaces. */
    const css = (color: string | null | undefined): string => (color ?? '').replace(/\s+/g, '');
    const ring = (container: HTMLElement): { arc: string; handle: string; track: string } => {
        const circles = [...container.querySelectorAll<SVGCircleElement>('[data-heating-dial] circle')];
        const arc = container.querySelector<SVGCircleElement>('[data-heating-arc]')!;
        return {
            arc: css(arc.style.stroke),
            handle: css(circles.at(-1)!.style.stroke),
            track: css(circles[circles.indexOf(arc) - 1].style.stroke),
        };
    };

    it('draws the ring — arc, handle and track — in the accent, not in the heizt tone', async () => {
        const container = await mount(statusData(), reporting({ soll: 21 }));

        expect(ring(container)).toEqual({
            arc: css(accent.line),
            handle: css(accent.line),
            track: css(accent.surface),
        });
    });

    it('keeps the ring in the accent with a window open: the chip says kühl, the ring does not', async () => {
        const container = await mount(statusData(), reporting({ soll: 21, fenster: 1 }));

        expect(chipOf(container)).toEqual(['heating_status_fenster', 'kühl']);
        expect(ring(container).arc).toBe(css(accent.line));
    });

    it('lights the active pill with the accent surface and text', async () => {
        const container = await mount(statusData(), reporting({ soll: 21 }));
        const lit = container.querySelector<HTMLElement>('[data-widget-family-pill="komfort"][aria-pressed="true"]')!;

        expect([css(getComputedStyle(lit).backgroundColor), css(getComputedStyle(lit).color)]).toEqual([
            css(accent.surface),
            css(accent.text),
        ]);
    });

    it('fills the ± keys with the accent surface, their signs in the accent text', async () => {
        const container = await mount(statusData(), reporting({ soll: 21 }));
        const looks = [
            container.querySelector<HTMLElement>('[data-heating-step="up"]')!,
            container.querySelector<HTMLElement>('[data-heating-step="down"]')!,
        ].map(element => [css(getComputedStyle(element).backgroundColor), css(getComputedStyle(element).color)]);

        expect(looks).toEqual([
            [css(accent.surface), css(accent.text)],
            [css(accent.surface), css(accent.text)],
        ]);
    });

    it('draws the Kartenkopf symbol without a surface, in the accent line (ADR-0124 Nachtrag 2)', async () => {
        const container = await mount(statusData(), reporting({ soll: 21 }));
        const symbol = getComputedStyle(container.querySelector<HTMLElement>('[data-heating-head-symbol]')!);

        expect(symbol.backgroundColor).toBe('');
        expect(css(symbol.color)).toBe(css(accent.line));
    });
});

describe('HeatingThermostatCollectionWidget: the Neutralstufe (ADR-0124 Nachtrag 2 2026-11-27)', () => {
    /** The Neutralstufe of the theme the widget draws in: the host's light theme without a user theme. */
    const quiet = neutralColors(resolveCollectionTheme(Theme('light'), undefined, {}));
    /** A colour as the browser writes it, without spaces. */
    const css = (color: string | null | undefined): string => (color ?? '').replace(/\s+/g, '');

    it('draws the neutral chip without a surface, its text in the Neutralstufe; a toned chip keeps its capsule', async () => {
        // Without a valve the chip shows the operating mode, in the neutral tone.
        const neutralChip = await mount(
            statusData({ ventilAnzahl: 0, ventil1: undefined }),
            reporting({ betriebsart: 0 }),
        );
        const quietChip = neutralChip.querySelector<HTMLElement>('[data-heating-chip]')!;
        expect(quietChip.getAttribute('data-tone')).toBe('neutral');
        expect(getComputedStyle(quietChip).backgroundColor).toBe('');
        expect(css(getComputedStyle(quietChip).color)).toBe(css(quiet.label));

        // „Heizt“ is a neutral capsule (ADR-0124 Nachtrag 2026-11-29): no warning hue, standing off the
        // card as clearly as the Erhöhte Fläche (1.3:1), its text readable.
        const heating = await mount(statusData(), reporting({}));
        const heatingChip = heating.querySelector<HTMLElement>('[data-heating-chip]')!;
        const theme = resolveCollectionTheme(Theme('light'), undefined, {});
        const heizt = toneColors(theme, 'heizt');
        expect(heatingChip.getAttribute('data-tone')).toBe('heizt');
        expect([css(getComputedStyle(heatingChip).backgroundColor), css(getComputedStyle(heatingChip).color)]).toEqual([
            css(heizt.surface),
            css(heizt.text),
        ]);
        const paper = theme.palette.background.paper;
        const [pr, pg, pb] = decomposeColor(paper).values;
        const [r, g, b, alpha = 1] = decomposeColor(heizt.surface).values;
        const mix = (beneath: number, top: number): number => Math.round(beneath * (1 - alpha) + top * alpha);
        const capsule = `rgb(${mix(pr, r)}, ${mix(pg, g)}, ${mix(pb, b)})`;
        expect(contrastOrThrow(capsule, paper)).toBeGreaterThanOrEqual(1.3);
        expect(contrastOrThrow(heizt.text, capsule)).toBeGreaterThanOrEqual(4.5);
    });

    it('draws the quiet pills in the Neutralstufe: line, label and a faint surface', async () => {
        const container = await mount(statusData(), reporting({ soll: 21 }));
        const resting = container.querySelector<HTMLElement>('[data-widget-family-pill][aria-pressed="false"]')!;
        const look = getComputedStyle(resting);

        expect([css(look.borderTopColor), css(look.color), css(look.backgroundColor)]).toEqual([
            css(quiet.line),
            css(quiet.label),
            css(quiet.surface),
        ]);
    });

    it('draws the scale in the Neutralstufe: ticks and numbers', async () => {
        const container = await mount(statusData(), reporting({ soll: 21 }));
        const [minor, major] = [...container.querySelectorAll<SVGPathElement>('[data-heating-dial] path')];
        const number = container.querySelector<SVGTextElement>('[data-heating-dial] text')!;

        expect([css(minor.style.stroke), css(major.style.stroke), css(number.style.fill)]).toEqual([
            css(quiet.tick),
            css(quiet.tick),
            css(quiet.label),
        ]);
    });

    it('draws the readings bar in the Neutralstufe: its line, the names and the word „Ist“', async () => {
        const container = await mount(statusData(), reporting({}));
        const reading = container.querySelector<HTMLElement>('[data-heating-reading]')!;
        const bar = reading.parentElement!;
        const name = reading.lastElementChild!;
        const word = container.querySelector('[data-heating-actual]')!.firstElementChild!;

        expect([
            css(getComputedStyle(bar).borderTopColor),
            css(getComputedStyle(name).color),
            css(getComputedStyle(word).color),
        ]).toEqual([css(quiet.line), css(quiet.label), css(quiet.label)]);
    });
});

describe('the Werttexte follow the widget text colour (ADR-0124 Nachtrag 2026-11-27)', () => {
    const RED = { color: '#d51515' };
    const theme = resolveCollectionTheme(Theme('light'), undefined, {});
    /** A colour as `rgb(r,g,b)` without spaces (happy-dom keeps the source notation, e.g. hex). */
    const rgb = (color: string): string => {
        const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color.trim());
        return hex
            ? `rgb(${hex
                  .slice(1)
                  .map(part => parseInt(part, 16))
                  .join(',')})`
            : color.replace(/\s+/g, '');
    };
    /** The computed colour of `element`, normalised by {@link rgb}. */
    const colorOf = (element: Element | null | undefined): string =>
        element ? rgb(getComputedStyle(element).color) : '';
    const actualValue = (container: HTMLElement): Element | null =>
        container.querySelector('[data-heating-actual-value]');

    it('paints the actual value in the vis-2 colour', async () => {
        const { container } = await mountWidget(neutralData(), allValues(), START_BOX, 'en', RED);
        expect(colorOf(actualValue(container))).toBe('rgb(213,21,21)');
    });

    it('keeps the word „Ist“ and the reading names muted next to it', async () => {
        const { container } = await mountWidget(neutralData(), allValues(), START_BOX, 'en', RED);
        const actual = container.querySelector('[data-heating-actual]');
        const word = actual?.firstElementChild;
        expect(word?.textContent).toBe('heating_messwert_ist');
        expect(colorOf(word)).not.toBe('rgb(213,21,21)');
        expect(colorOf(word)).toBe(rgb(neutralColors(theme).label));
    });

    it('lets a tone win over the vis-2 colour: an open window stays kühl', async () => {
        const { container } = await mountWidget(
            neutralData({ fensterZuordnung: { zu: [0], offen: [1, 2] } }),
            { ...allValues(), [`${neutral('fenster')}.val`]: 1 },
            START_BOX,
            'en',
            RED,
        );
        const value = container.querySelector('[data-heating-reading="fenster"] [data-heating-reading-value]');
        expect(value?.getAttribute('data-tone')).toBe('kühl');
        expect(colorOf(value)).toBe(rgb(toneColors(theme, 'kühl').text));
    });

    it('lets a Hinweis win over the vis-2 colour: a low battery stays toned', async () => {
        const { container } = await mountWidget(
            neutralData({ batterieSchwachZuordnung: { schwach: [true], ok: [false] } }),
            { ...allValues(), [`${neutral('batterieSchwach')}.val`]: true },
            START_BOX,
            'en',
            RED,
        );
        const value = container.querySelector('[data-heating-reading="batteriestand"] [data-heating-reading-value]');
        expect(value?.getAttribute('data-tone')).toBe('hinweis');
        expect(colorOf(value)).toBe(rgb(toneColors(theme, 'hinweis').text));
    });

    it('reaches the tile and the Mini-Dialog portal, which lies outside the widget', async () => {
        const { container } = await mountWidget(neutralData(), allValues(), { width: 156, height: 66 }, 'en', RED);
        expect(colorOf(container.querySelector('[data-widget-family-tile] [data-heating-setpoint]'))).toBe(
            'rgb(213,21,21)',
        );

        // The dialog measures its own area (ADR-0122 Nr. 6): report the start size for it while it opens.
        const inert = globalThis.ResizeObserver;
        globalThis.ResizeObserver = class {
            readonly #callback: ResizeObserverCallback;

            constructor(callback: ResizeObserverCallback) {
                this.#callback = callback;
            }

            observe(element: Element): void {
                if (element.hasAttribute('data-widget-family-dialog-box')) {
                    this.#callback([{ contentRect: START_BOX } as unknown as ResizeObserverEntry], this);
                }
            }

            // eslint-disable-next-line class-methods-use-this -- nothing to stop
            unobserve(): void {}

            // eslint-disable-next-line class-methods-use-this -- nothing to stop
            disconnect(): void {}
        };
        try {
            act(() => container.querySelector<HTMLButtonElement>('[data-widget-family-tile] button')!.click());
        } finally {
            globalThis.ResizeObserver = inert;
        }
        const dialog = document.querySelector('[role="dialog"]');
        expect(dialog).not.toBeNull();
        expect(container.contains(dialog)).toBe(false);
        expect(colorOf(dialog!.querySelector('[data-heating-actual-value]'))).toBe('rgb(213,21,21)');
        expect(colorOf(dialog!.querySelector('[data-heating-setpoint]'))).toBe('rgb(213,21,21)');
    });

    it('paints the actual value in the theme text colour without a vis-2 colour', async () => {
        const { container } = await mountWidget(neutralData(), allValues());
        expect(colorOf(actualValue(container))).toBe(rgb(theme.palette.text.primary));
    });
});

describe('HeatingThermostatCollectionWidget: the Inhaltsabstand (ADR-0122 Nachtrag 2026-11-27)', () => {
    /** The padding inside the card around the content, if drawn. */
    const insetOf = (container: HTMLElement): string | null => {
        const inset = container.querySelector<HTMLElement>('[data-widget-family-inset]');
        return inset ? getComputedStyle(inset).padding : null;
    };

    it('offers „inhaltsabstand“ in the Raumthermostat group: a slider of spacing units 0–4, standard 1.5', () => {
        const group = HeatingThermostatCollectionWidget.getWidgetInfo().visAttrs.find(
            attrs => attrs.name === 'thermostat',
        );
        const field = group?.fields.find(entry => 'name' in entry && entry.name === 'inhaltsabstand');

        expect(field).toMatchObject({
            type: 'slider',
            label: 'widget_family_inhaltsabstand',
            min: 0,
            max: 4,
            step: 0.5,
            default: 1.5,
        });
    });

    it('keeps 12 px around the content of a widget stored without it (the standard 1.5)', async () => {
        const data = { ...statusData(), inhaltsabstand: undefined };
        const container = await mount(data, reporting({}), { width: 420, height: 640 });

        expect(insetOf(container)).toBe('12px');
        expect(container.querySelector('[data-heating-arrangement]')?.getAttribute('data-heating-arrangement')).toBe(
            'gross',
        );
    });

    it('drops a stage when a large Inhaltsabstand leaves the content too little room', async () => {
        const box = { width: 360, height: 636 };
        expect(
            (await mount(statusData(), reporting({}), box))
                .querySelector('[data-heating-arrangement]')
                ?.getAttribute('data-heating-arrangement'),
        ).toBe('gross');
        const container = await mount({ ...statusData(), inhaltsabstand: 4 }, reporting({}), box);

        // 360 − 2 × 32 = 296 px < Groß's least width of 302 px: Mittel instead of Groß.
        expect(insetOf(container)).toBe('32px');
        expect(container.querySelector('[data-heating-arrangement]')?.getAttribute('data-heating-arrangement')).toBe(
            'mittel',
        );
    });

    it('names „inhaltsabstand“ in the KI-Leitfaden of every language', () => {
        const languages = import.meta.glob<Record<string, string>>('../../../../i18n/*.json', {
            eager: true,
            import: 'default',
        });
        const missing = Object.entries(languages)
            .filter(([, texts]) => !texts.heating_thermostat_collection_widget_ai_guide?.includes('"inhaltsabstand"'))
            .map(([file]) => file);

        expect(Object.keys(languages).length).toBeGreaterThan(1);
        expect(missing).toEqual([]);
    });
});

describe('HeatingThermostatCollectionWidget: Ventilzustand (stage-3 spec)', () => {
    /** A circuit channel of the FALMOT of the installation extract. */
    const falmot = (name: string): string => `${PREFIX}${ANLAGE_FALMOT.id}.1.${name}`;
    /** The hint line: text and tone. */
    const hintOf = (container: HTMLElement): [string, string | null] | null => {
        const hint = container.querySelector('[data-heating-slot="hint"] [data-heating-hint]');
        return hint ? [hint.textContent ?? '', hint.getAttribute('data-tone')] : null;
    };
    /** The status data with the FALMOT's circuit 1 as valve and, on request, its VALVE_STATE beside it. */
    const valveData = (state: boolean): Record<string, unknown> =>
        statusData({ ventil1: falmot('LEVEL'), ...(state ? { ventilZustand1: falmot('VALVE_STATE') } : {}) });
    const valveValues = (valveState: number): Record<string, unknown> =>
        reportingIds({ [falmot('LEVEL')]: 30, [falmot('VALVE_STATE')]: valveState }, reporting({ betriebsart: 1 }));

    it('reports a valve in adaption (VALVE_STATE 3) as a Störung; the Lese-Naht reads the bare id as picked', async () => {
        const container = await mount(valveData(true), valveValues(3));

        expect(hintOf(container)).toEqual(['heating_meldung_ventil_adaption', 'störung']);
        // The chip states the heating from the reported opening, as before.
        expect(chipOf(container)).toEqual(['heating_status_heizt', 'heizt']);
    });

    it.each([
        ['not available (0)', 0],
        ['adjusted (4)', 4],
    ])('is no Meldung while %s', async (_case, valveState) => {
        expect(hintOf(await mount(valveData(true), valveValues(valveState)))).toEqual([
            'heating_hinweis_manuell',
            null,
        ]);
    });

    it('stays as before without the state key, whatever the channel reports', async () => {
        expect(hintOf(await mount(valveData(false), valveValues(5)))).toEqual(['heating_hinweis_manuell', null]);
    });
});
