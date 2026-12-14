/**
 * Boost und Urlaub at the widget seam: an instance of its class rendered from raw data with a fake
 * socket and values carrying `.q`, `.ts` and `.lc`, as vis-2 renders it (Naht 2 of the AI integration).
 *
 * @module widgets/families/heating/HeatingBoostHolidayCollectionWidget/HeatingBoostHolidayCollectionWidget.test
 * @remarks
 * The frame publishes the injected Content-Box (the scene's test seam). Objects come from the heating
 * test devices behind the socket plus own data points of these tests: a Bedeutung stored with its id
 * only reads its object the way the pick would store it (Lese-Naht). Pinned here: the type's own
 * notice without its main Bedeutung `soll`; its Kartenkopf — the Bezeichnung, else the type name,
 * with the Unterzeile as second line, and the chip of the zone's status rule; the hint line; the
 * Boost surface — its ring counting the remaining time down, its duration pills, the ordered writes
 * of „Boost starten“ (duration, then Boost) and „Boost beenden“ —, the plan's stages — Voll
 * nebeneinander or gestapelt, Einfach's rows writing as Voll writes, „Plan“ and the tile opening the
 * Mini-Dialog — and that reading writes nothing.
 */
import { act, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Theme } from '@iobroker/gui-components';

import { InjectedContentBoxContext, type ContentBox } from '@/core/widget/useContentBox';
import { formatUntil } from '@/widgets/families/heating/shared/readingFormat';
import { frameContentBoxOf } from '@/widgets/families/shared/standardFrame';
import { accentColors } from '@/widgets/families/shared/accentColors';
import { MIN_GRAPHIC_CONTRAST } from '@/widgets/families/shared/colorStepping';
import { neutralColors } from '@/widgets/families/shared/neutralColors';
import { werttextOn } from '@/widgets/families/shared/werttext';
import { resolveCollectionTheme } from '@/core/theme/resolveCollectionTheme';
import { installInertResizeObserver } from '@/testing/collectionScene';
import {
    ANLAGE_FALMOT,
    ANLAGE_WTH2,
    heatingTestDevices,
    NEUTRAL_BOOST_HOLIDAY_DEVICE,
    NEUTRAL_DEVICE,
    valuesOf,
} from '@/testing/heatingTestDevices';
import { aiGuideExampleOf } from '@/testing/aiGuideExample';
import { createTestRoot } from '@/testing/testRoots';
import HeatingBoostHolidayCollectionWidget from './HeatingBoostHolidayCollectionWidget';
import { BOOST_HOLIDAY_START } from './boostHolidayStages';

// The host base class with what renderWidgetBody reaches (as in core/widget/aiRawDataRender.test).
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

/** A Content-Box that holds the Voll design size. */
const BOX: ContentBox = { width: 800, height: 400 };

/** The fake socket: objects from the test devices; every write is recorded. */
const socket = {
    getState: (): Promise<null> => Promise.resolve(null),
    subscribeState: (): Promise<void> => Promise.resolve(),
    unsubscribeState: (): void => undefined,
    getObject: vi.fn((id: string): Promise<unknown> => Promise.resolve(DEVICES.objects[id] ?? null)),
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

/** A mounted Boost und Urlaub: its container, and a new report of state values rendered into it. */
interface MountedWidget {
    container: HTMLElement;
    report: (values: Record<string, unknown>) => Promise<void>;
}

/**
 * Mounts Boost und Urlaub the way vis-2 renders it, inside a frame that publishes `box`.
 *
 * @param data - The stored data (`rxData` and `props.widget.data`).
 * @param values - The subscribed state values (`<id>.val/.ack/.ts/.lc/.q`).
 * @param box - The Content-Box the frame publishes.
 * @returns The container and a way to render new state values, as the host does on a report.
 */
async function mountWidget(
    data: Record<string, unknown>,
    values: Record<string, unknown> = {},
    box: ContentBox = BOX,
): Promise<MountedWidget> {
    const instance = new (HeatingBoostHolidayCollectionWidget as unknown as new (props: unknown) => WidgetInstance)({
        context: { socket, themeType: 'light', lang: 'en', theme: Theme('light') },
    });
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createTestRoot(container);
    const render = async (current: Record<string, unknown>): Promise<void> => {
        instance.state = { rxData: data, rxStyle: {}, values: current, editMode: false };
        await act(() => {
            root.render(
                <InjectedContentBoxContext.Provider value={box}>
                    {instance.renderWidgetBody({
                        id: 'preview-heating-boost-holiday',
                        widget: { data, style: {} },
                        style: {},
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
 * Mounts Boost und Urlaub and returns its container.
 *
 * @param data - The stored data.
 * @param values - The subscribed state values.
 * @returns The container.
 */
async function mount(data: Record<string, unknown>, values: Record<string, unknown> = {}): Promise<HTMLElement> {
    return (await mountWidget(data, values)).container;
}

/** The Kartenkopf's name and second line. */
const headOf = (container: HTMLElement): { name: string; second: string } => {
    const head = container.querySelector('[data-heating-region="head"]');
    return {
        name: head?.querySelector('[data-heating-head-name]')?.textContent ?? '',
        second: head?.querySelector('[data-heating-head-second]')?.textContent ?? '',
    };
};

describe('HeatingBoostHolidayCollectionWidget: without its main Bedeutung', () => {
    it.each([
        ['no data', {}],
        ['an empty soll', { soll: '' }],
        ['vis-2’s nothing selected', { soll: 'nothing_selected' }],
    ])('shows its own notice with %s, never the frame’s OID hint', async (_case, data) => {
        const html = (await mount(data)).innerHTML;

        expect(html).toContain('heating_notice_bind_zone');
        expect(html).not.toContain('collection_base_select_oid');
        expect(html).not.toContain('collection_base_invalid_type');
        expect(html).not.toContain('data-heating-region="head"');
    });

    it('writes nothing while it shows the notice', async () => {
        await mount({});

        expect(socket.setState).not.toHaveBeenCalled();
        expect(socket.setObject).not.toHaveBeenCalled();
    });
});

// The family rule (ADR-0123 Nr. 5, Nachtrag 2026-11-30): a set-point whose data point is no number
// shows the set-point's own sentence, as in the Raumthermostat — not the content, left empty.
describe('HeatingBoostHolidayCollectionWidget: with a set-point that is no number', () => {
    it('says the set-point must be a number for a stored text data point', async () => {
        const html = (
            await mount({
                soll: 'hz.zone.1.SET_POINT_TEMPERATURE',
                sollObject: { _id: 'hz.zone.1.SET_POINT_TEMPERATURE', type: 'string', write: true },
            })
        ).innerHTML;

        expect(html).toContain('heating_notice_setpoint_not_number');
        expect(html).not.toContain('heating_notice_bind_zone');
        expect(html).not.toContain('collection_base_invalid_type');
        expect(html).not.toContain('data-heating-region="head"');
    });
});

describe('HeatingBoostHolidayCollectionWidget: Kartenkopf', () => {
    it('names the type without a Bezeichnung', async () => {
        const container = await mount({ soll: 'hz.zone.1.SET_POINT_TEMPERATURE' });

        expect(headOf(container)).toEqual({ name: 'heating_boost_holiday_collection_widget', second: '' });
        expect(container.innerHTML).not.toContain('heating_notice_bind_zone');
    });

    it('names its Bezeichnung with the Unterzeile as second line', async () => {
        const container = await mount({
            soll: 'hz.zone.1.SET_POINT_TEMPERATURE',
            bezeichnung: 'Bath',
            unterzeile: 'Bathroom',
        });

        expect(headOf(container)).toEqual({ name: 'Bath', second: 'Bathroom' });
    });
});

/** The id of a neutral-device state bound to a Bedeutung. */
const neutral = (meaning: string): string => `${PREFIX}${NEUTRAL_DEVICE.binding[meaning]}`;

/** The neutral device's remaining Boost time (a number data point, unbound by the pick). */
const REST = `${PREFIX}${NEUTRAL_DEVICE.baits.boostRestzeit}`;

/** A state of the installation's HmIP-WTH-2. */
const wth2 = (name: string): string => `${PREFIX}${ANLAGE_WTH2.id}.${name}`;

/** Own data points of these tests. */
const OWN = {
    /** A writable Boost-Dauer in minutes, 0–60. */
    duration: 'hz.own.boost.duration',
    /** A writable Boost-Dauer whose maximum is 20 (minutes). */
    shortDuration: 'hz.own.boost.duration.short',
    /** A writable Boost-Dauer in seconds, 0–3600. */
    seconds: 'hz.own.boost.duration.seconds',
    /** A Boost-Dauer that is not writable. */
    readOnlyDuration: 'hz.own.boost.duration.readonly',
    /** A writable „Boost beenden“ (a button). */
    boostStop: 'hz.own.boost.stop',
} as const;

/** An own state object. */
const ownState = (id: string, common: Record<string, unknown>): ioBroker.Object =>
    ({ _id: id, type: 'state', common: { name: id, read: true, ...common }, native: {} }) as ioBroker.Object;

Object.assign(DEVICES.objects, {
    [OWN.duration]: ownState(OWN.duration, { role: 'level.timer', type: 'number', min: 0, max: 60, write: true }),
    [OWN.shortDuration]: ownState(OWN.shortDuration, {
        role: 'level.timer',
        type: 'number',
        min: 0,
        max: 20,
        write: true,
    }),
    [OWN.seconds]: ownState(OWN.seconds, { role: 'level.timer', type: 'number', min: 0, max: 3600, write: true }),
    [OWN.readOnlyDuration]: ownState(OWN.readOnlyDuration, { role: 'value.timer', type: 'number', write: false }),
    [OWN.boostStop]: ownState(OWN.boostStop, { role: 'button', type: 'boolean', write: true }),
});

/** The neutral device bound as a zone with Boost, its remaining time and a stored mapping each. */
const zoneData = (extra: Record<string, unknown> = {}): Record<string, unknown> => ({
    soll: neutral('soll'),
    ist: neutral('ist'),
    betriebsart: neutral('betriebsart'),
    boost: neutral('boost'),
    boostRestzeit: REST,
    erreichbarkeit: neutral('erreichbarkeit'),
    batterieSchwach: neutral('batterieSchwach'),
    betriebsartZuordnung: { auto: [0], manuell: [1], urlaub: [2], aus: [3], boost: [4] },
    boostZuordnung: { an: [true], aus: [false] },
    boostRestzeitZuordnung: { einheit: 'min' },
    erreichbarkeitZuordnung: { erreichbar: [true], unerreichbar: [false] },
    batterieSchwachZuordnung: { schwach: [true], ok: [false] },
    ...extra,
});

/** All values of the test devices as the host spreads them. */
const allValues = (): Record<string, unknown> => valuesOf(DEVICES.states);

/**
 * All values, with the given ids reporting `val` (q = 0) now.
 *
 * @param reports - The values by id.
 * @returns The values.
 */
const reportingIds = (reports: Record<string, unknown>): Record<string, unknown> => ({
    ...allValues(),
    ...Object.fromEntries(
        Object.entries(reports).flatMap(([id, val]) => [
            [`${id}.val`, val],
            [`${id}.q`, 0],
            [`${id}.ts`, Date.now()],
            [`${id}.lc`, Date.now()],
        ]),
    ),
});

/** The status chip of the Kartenkopf: its text and tone; `null` without a chip. */
const chipOf = (container: HTMLElement): [string, string | null] | null => {
    const chip = container.querySelector('[data-heating-region="head"] [data-heating-chip]');
    return chip ? [chip.textContent ?? '', chip.getAttribute('data-tone')] : null;
};

/** The hint line's text; `null` without one. */
const hintOf = (container: HTMLElement): string | null =>
    container.querySelector('[data-heating-hint]')?.textContent ?? null;

describe('HeatingBoostHolidayCollectionWidget: Kartenkopf chip and hint line (status rule of the Heizzone)', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('shows a running Boost with its remaining time as the neutral capsule `heizt`, and its hint', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(new Date(2026, 10, 29, 12, 0, 0));
        const container = await mount(zoneData(), reportingIds({ [neutral('boost')]: true, [REST]: 10 }));

        expect(chipOf(container)).toEqual(['heating_status_boost_rest(10:00)', 'heizt']);
        expect(hintOf(container)).toBe('heating_hinweis_boost_rest(10:00)');
    });

    it('shows a running Urlaub by the operating mode with the status rule’s chip', async () => {
        const container = await mount(zoneData(), reportingIds({ [neutral('betriebsart')]: 2 }));

        expect(chipOf(container)).toEqual(['heating_status_urlaub', 'neutral']);
        expect(hintOf(container)).toBe('heating_hinweis_urlaub');
    });

    it('reports a valve fault from the bare id of its Ventilzustand, as the pick would have read it', async () => {
        const falmot = (name: string): string => `${PREFIX}${ANLAGE_FALMOT.id}.${name}`;
        const container = await mount(
            zoneData({ ventilAnzahl: 1, ventil1: falmot('1.LEVEL'), ventilZustand1: falmot('1.VALVE_STATE') }),
            reportingIds({ [falmot('1.LEVEL')]: 30, [falmot('1.VALVE_STATE')]: 5 }),
        );

        expect(hintOf(container)).toBe('heating_meldung_ventil_stoerung');
        expect(container.querySelector('[data-heating-hint]')?.getAttribute('data-tone')).toBe('störung');
    });

    it('tones the hint line as a Störung for an unreachable device', async () => {
        const container = await mount(zoneData(), reportingIds({ [neutral('erreichbarkeit')]: false }));

        expect(chipOf(container)).toEqual(['heating_status_unerreichbar', 'störung']);
        expect(container.querySelector('[data-heating-hint]')?.getAttribute('data-tone')).toBe('störung');
    });
});

/** The states written through the socket, as `[id, value]`, in order. */
const writes = (): [string, unknown][] =>
    (socket.setState.mock.calls as unknown as [string, unknown][]).map(([id, value]) => [id, value]);

/** Clicks a control and lets the ordered write run to its end. */
const press = async (control: HTMLElement | null | undefined): Promise<void> => {
    expect(control).toBeTruthy();
    await act(async () => {
        control!.click();
        await Promise.resolve();
    });
    await act(() => new Promise<void>(resolve => setTimeout(resolve, 0)));
};

/** The Boost surface. */
const surface = (container: HTMLElement): HTMLElement =>
    container.querySelector<HTMLElement>('[data-heating-surface="boost"]')!;

/** The duration pills: their labels, the chosen one marked with `*`. */
const pillsOf = (container: HTMLElement): string[] =>
    [...surface(container).querySelectorAll<HTMLElement>('[data-widget-family-pill]')].map(
        pill => `${pill.textContent ?? ''}${pill.getAttribute('aria-pressed') === 'true' ? '*' : ''}`,
    );

/** A duration pill by its minutes. */
const durationPill = (container: HTMLElement, minutes: number): HTMLElement | null =>
    surface(container).querySelector<HTMLElement>(`[data-widget-family-pill="${minutes}"]`);

/** The surface's button: `start`, `end`, or none. */
const button = (container: HTMLElement): HTMLButtonElement | null =>
    surface(container).querySelector<HTMLButtonElement>('[data-heating-boost-button]');

/** The note „Dauer wie am Gerät eingestellt“; `null` without it. */
const noteOf = (container: HTMLElement): string | null =>
    surface(container).querySelector('[data-heating-boost-note]')?.textContent ?? null;

/** The ring as a progress bar: its time and its seconds left of the full circle; `null` without a countdown. */
const countdownOf = (container: HTMLElement): { text: string; now: number; max: number } | null => {
    const ring = surface(container).querySelector<HTMLElement>('[role="progressbar"]');
    return ring
        ? {
              text: ring.getAttribute('aria-valuetext') ?? '',
              now: Number(ring.getAttribute('aria-valuenow')),
              max: Number(ring.getAttribute('aria-valuemax')),
          }
        : null;
};

/** The neutral zone with a Boost-Dauer and its stored unit. */
const withDuration = (id: string, einheit = 'min', extra: Record<string, unknown> = {}): Record<string, unknown> =>
    zoneData({ boostDauer: id, boostDauerZuordnung: { einheit }, ...extra });

/** The installation's HmIP-WTH-2 as a zone: set-point, BOOST_MODE and BOOST_TIME (minutes, hint table). */
const wth2Data = (): Record<string, unknown> => ({
    soll: wth2('1.SET_POINT_TEMPERATURE'),
    boost: wth2('1.BOOST_MODE'),
    boostRestzeit: wth2('1.BOOST_TIME'),
    boostZuordnung: { an: [true], aus: [false] },
    boostRestzeitZuordnung: { einheit: 'min' },
});

describe('HeatingBoostHolidayCollectionWidget: Boost with a writable duration', () => {
    it('offers 5, 10, 15 and 30 min and writes the chosen duration, then Boost (minutes)', async () => {
        const container = await mount(withDuration(OWN.duration), reportingIds({ [neutral('boost')]: false }));

        expect(pillsOf(container)).toEqual([
            'heating_boost_minuten(5)',
            'heating_boost_minuten(10)',
            'heating_boost_minuten(15)',
            'heating_boost_minuten(30)',
        ]);
        expect(noteOf(container)).toBeNull();
        await press(durationPill(container, 15));
        expect(pillsOf(container)[2]).toBe('heating_boost_minuten(15)*');
        expect(writes()).toEqual([]);

        await press(button(container));
        expect(writes()).toEqual([
            [OWN.duration, 15],
            [neutral('boost'), true],
        ]);
    });

    it('writes the duration in seconds where its unit is s: 15 min are 900', async () => {
        const container = await mount(withDuration(OWN.seconds, 's'), reportingIds({ [neutral('boost')]: false }));

        await press(durationPill(container, 15));
        await press(button(container));
        expect(writes()).toEqual([
            [OWN.seconds, 900],
            [neutral('boost'), true],
        ]);
    });

    it('preselects the reported duration and starts with it', async () => {
        const container = await mount(
            withDuration(OWN.duration),
            reportingIds({ [neutral('boost')]: false, [OWN.duration]: 10 }),
        );

        expect(pillsOf(container)[1]).toBe('heating_boost_minuten(10)*');
        await press(button(container));
        expect(writes()).toEqual([
            [OWN.duration, 10],
            [neutral('boost'), true],
        ]);
    });

    it('starts with the device’s duration where no pill is chosen: Boost only', async () => {
        const container = await mount(
            withDuration(OWN.duration),
            reportingIds({ [neutral('boost')]: false, [OWN.duration]: 7 }),
        );

        expect(pillsOf(container).some(label => label.endsWith('*'))).toBe(false);
        await press(button(container));
        expect(writes()).toEqual([[neutral('boost'), true]]);
    });

    it('leaves out the pills above the duration’s maximum', async () => {
        const container = await mount(withDuration(OWN.shortDuration), reportingIds({ [neutral('boost')]: false }));

        expect(pillsOf(container)).toEqual([
            'heating_boost_minuten(5)',
            'heating_boost_minuten(10)',
            'heating_boost_minuten(15)',
        ]);
    });

    it('shows no pills without a stored unit and says the device sets the duration', async () => {
        const container = await mount(
            zoneData({ boostDauer: OWN.duration }),
            reportingIds({ [neutral('boost')]: false }),
        );

        expect(pillsOf(container)).toEqual([]);
        expect(noteOf(container)).toBe('heating_boost_dauer_geraet');
    });
});

describe('HeatingBoostHolidayCollectionWidget: Boost without a writable duration', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('shows no pills for a read-only duration, says so, and starts with Boost only', async () => {
        const container = await mount(
            withDuration(OWN.readOnlyDuration),
            reportingIds({ [neutral('boost')]: false, [OWN.readOnlyDuration]: 15 }),
        );

        expect(pillsOf(container)).toEqual([]);
        expect(noteOf(container)).toBe('heating_boost_dauer_geraet');
        await press(button(container));
        expect(writes()).toEqual([[neutral('boost'), true]]);
    });

    it('WTH-2: no pills, starts with BOOST_MODE only, and counts down from BOOST_TIME in minutes', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(new Date(2026, 10, 29, 12, 0, 0));
        const idle = await mount(wth2Data(), reportingIds({ [wth2('1.BOOST_MODE')]: false }));

        expect(pillsOf(idle)).toEqual([]);
        expect(noteOf(idle)).toBe('heating_boost_dauer_geraet');
        expect(countdownOf(idle)).toBeNull();
        await press(button(idle));
        expect(writes()).toEqual([[wth2('1.BOOST_MODE'), true]]);

        const running = await mount(
            wth2Data(),
            reportingIds({ [wth2('1.BOOST_MODE')]: true, [wth2('1.BOOST_TIME')]: 5 }),
        );
        // The full circle is the first remaining time reported since the start.
        expect(countdownOf(running)).toEqual({ text: '5:00', now: 300, max: 300 });
        act(() => {
            vi.advanceTimersByTime(60_000);
        });
        expect(countdownOf(running)).toEqual({ text: '4:00', now: 240, max: 300 });
    });
});

describe('HeatingBoostHolidayCollectionWidget: the ring', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('counts from the reported duration as its full circle, locally between two reports', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(new Date(2026, 10, 29, 12, 0, 0));
        const { container, report } = await mountWidget(
            withDuration(OWN.duration),
            reportingIds({ [neutral('boost')]: true, [OWN.duration]: 15, [REST]: 10 }),
        );

        expect(countdownOf(container)).toEqual({ text: '10:00', now: 600, max: 900 });
        act(() => {
            vi.advanceTimersByTime(1000);
        });
        expect(countdownOf(container)).toEqual({ text: '9:59', now: 599, max: 900 });

        await report(reportingIds({ [neutral('boost')]: true, [OWN.duration]: 15, [REST]: 5 }));
        expect(countdownOf(container)?.text).toBe('5:00');
    });

    it('shows no countdown without a reported Boost, and a full circle without a remaining time', async () => {
        const idle = await mount(withDuration(OWN.duration), reportingIds({ [neutral('boost')]: false, [REST]: 10 }));
        expect(countdownOf(idle)).toBeNull();
        expect(surface(idle).querySelector('[data-heating-boost-ring]')?.getAttribute('data-heating-boost-ring')).toBe(
            'idle',
        );

        const running = await mount(zoneData({ boostRestzeit: '' }), reportingIds({ [neutral('boost')]: true }));
        expect(countdownOf(running)).toBeNull();
        expect(
            surface(running).querySelector('[data-heating-boost-ring]')?.getAttribute('data-heating-boost-ring'),
        ).toBe('running');
        expect(surface(running).querySelector('[data-heating-boost-time]')?.textContent).toBe('heating_status_boost');
    });
});

describe('HeatingBoostHolidayCollectionWidget: Boost beenden', () => {
    it('ends a running Boost with Boost = aus without „Boost beenden“, and locks the pills', async () => {
        const container = await mount(withDuration(OWN.duration), reportingIds({ [neutral('boost')]: true }));

        expect(button(container)?.getAttribute('data-heating-boost-button')).toBe('end');
        expect(button(container)?.textContent).toBe('heating_boost_stop');
        expect(durationPill(container, 15)?.hasAttribute('disabled')).toBe(true);
        await press(button(container));
        expect(writes()).toEqual([[neutral('boost'), false]]);
    });

    it('ends a running Boost with „Boost beenden“ = beenden where it is bound', async () => {
        const data = zoneData({ boostBeenden: OWN.boostStop, boostBeendenZuordnung: { beenden: [true] } });
        const container = await mount(data, reportingIds({ [neutral('boost')]: true }));

        await press(button(container));
        expect(writes()).toEqual([[OWN.boostStop, true]]);
    });
});

describe('HeatingBoostHolidayCollectionWidget: without a writable Boost only shows', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('has no button and no pills, but still counts a reported Boost down', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(new Date(2026, 10, 29, 12, 0, 0));
        // Boost read through its remaining time alone: no writable Boost bound.
        const data = withDuration(OWN.duration, 'min', { boost: '' });
        const container = await mount(data, reportingIds({ [REST]: 10 }));

        expect(button(container)).toBeNull();
        expect(noteOf(container)).toBeNull();
        expect(countdownOf(container)?.text).toBe('10:00');
        expect(
            [...surface(container).querySelectorAll('[data-widget-family-pill]')].every(pill =>
                pill.hasAttribute('disabled'),
            ),
        ).toBe(true);
    });
});

describe('HeatingBoostHolidayCollectionWidget: colour rule (ADR-0124 Nachtrag 2026-11-29)', () => {
    /** The theme the widget draws in: the host's light theme without a user theme. */
    const theme = resolveCollectionTheme(Theme('light'), undefined, {});
    /** A colour as the browser writes it, without spaces. */
    const css = (color: string | null | undefined): string => (color ?? '').replace(/\s+/g, '');

    afterEach(() => {
        vi.useRealTimers();
    });

    it('draws the ring in the Werttext, the button and the chosen pill in the Bedienakzent, the chip as `heizt`', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(new Date(2026, 10, 29, 12, 0, 0));
        const running = await mount(
            withDuration(OWN.duration),
            reportingIds({ [neutral('boost')]: true, [OWN.duration]: 15, [REST]: 10 }),
        );
        const arc = surface(running).querySelector('[data-heating-boost-arc]');
        const time = surface(running).querySelector<HTMLElement>('[data-heating-boost-time]')!;

        expect(css(arc?.getAttribute('stroke'))).toBe(
            css(werttextOn(theme, undefined, 'second', MIN_GRAPHIC_CONTRAST)),
        );
        expect(css(getComputedStyle(time).color)).toBe(css(werttextOn(theme, undefined, 'first')));
        expect(chipOf(running)?.[1]).toBe('heizt');

        const accent = accentColors(theme, 'first');
        const end = getComputedStyle(button(running)!);
        expect([css(end.backgroundColor), css(end.color)]).toEqual([css(accent.surface), css(accent.text)]);
        const chosen = getComputedStyle(durationPill(running, 15)!);
        expect([css(chosen.backgroundColor), css(chosen.color)]).toEqual([css(accent.surface), css(accent.text)]);
    });

    it('edges a resting pill in the line of the Erhöhte Fläche it lies on, not of the card', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(new Date(2026, 10, 29, 12, 0, 0));
        const running = await mount(
            withDuration(OWN.duration),
            reportingIds({ [neutral('boost')]: true, [OWN.duration]: 15, [REST]: 10 }),
        );
        const resting = getComputedStyle(durationPill(running, 30)!);

        expect(css(resting.borderColor)).toBe(css(neutralColors(theme).raised.first.line));
    });
});

/** A state of the neutral boost-holiday device bound to a Bedeutung. */
const bh = (meaning: keyof typeof NEUTRAL_BOOST_HOLIDAY_DEVICE.binding): string =>
    `${PREFIX}${NEUTRAL_BOOST_HOLIDAY_DEVICE.binding[meaning]}`;

/** The neutral boost-holiday device as a zone: Urlaub with Beginn, Ende (timestamps) and its temperature. */
const holidayData = (extra: Record<string, unknown> = {}): Record<string, unknown> => ({
    soll: bh('soll'),
    betriebsart: bh('betriebsart'),
    urlaub: bh('urlaub'),
    urlaubBeginn: bh('urlaubBeginn'),
    urlaubEnde: bh('urlaubEnde'),
    urlaubTemperatur: bh('urlaubTemperatur'),
    betriebsartZuordnung: { auto: [0], manuell: [1], urlaub: [2] },
    urlaubZuordnung: { an: [true], aus: [false] },
    urlaubBeginnZuordnung: { zeitformat: 'timestamp' },
    urlaubEndeZuordnung: { zeitformat: 'timestamp' },
    ...extra,
});

/** The clock of the Urlaub tests: Sunday, 29 November 2026, 12:00 local time. */
const NOW = new Date(2026, 10, 29, 12, 0, 0).getTime();
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** The Urlaub surface. */
const holiday = (container: HTMLElement): HTMLElement =>
    container.querySelector<HTMLElement>('[data-heating-surface="holiday"]')!;

/** The Urlaub surface's status line; `null` without one. */
const holidayStatusOf = (container: HTMLElement): string | null =>
    holiday(container).querySelector('[data-heating-holiday-status]')?.textContent ?? null;

describe('HeatingBoostHolidayCollectionWidget: Urlaub geplant and running (status rule, clock set)', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('says „Geplant ab … bis …“ while the reported Beginn lies ahead, and the chip says Urlaub only from the Beginn on', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(NOW);
        const begin = NOW + 30_000;
        const end = NOW + 7 * DAY;
        const container = await mount(
            holidayData(),
            reportingIds({ [bh('urlaub')]: true, [bh('urlaubBeginn')]: begin, [bh('urlaubEnde')]: end }),
        );

        expect(holidayStatusOf(container)).toBe(
            `heating_urlaub_geplant(${formatUntil(begin, 'en')}|${formatUntil(end, 'en')})`,
        );
        expect(chipOf(container)?.[0]).not.toBe('heating_status_urlaub');
        expect(chipOf(container)?.[0]).not.toBe('heating_neutral_urlaub');
        // The hint line goes on with the operating mode until the Beginn.
        expect(hintOf(container)).toBe('heating_hinweis_auto');

        // The clock passes the Beginn: the Urlaub runs.
        act(() => {
            vi.advanceTimersByTime(60_000);
        });
        expect(holidayStatusOf(container)).toBe(`heating_urlaub_laeuft_bis(${formatUntil(end, 'en')})`);
        expect(chipOf(container)).toEqual(['heating_status_urlaub', 'neutral']);
    });

    it('keeps the chip off Urlaub while planned also where the operating mode already reads urlaub', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(NOW);
        const container = await mount(
            holidayData({ urlaub: '' }),
            reportingIds({
                [bh('betriebsart')]: 2,
                [bh('urlaubBeginn')]: NOW + DAY,
                [bh('urlaubEnde')]: NOW + 2 * DAY,
            }),
        );

        expect(holidayStatusOf(container)).toContain('heating_urlaub_geplant');
        expect(chipOf(container)).toBeNull();
    });

    it('shows no status line without an Urlaub', async () => {
        const container = await mount(holidayData(), reportingIds({ [bh('urlaub')]: false }));

        expect(holidayStatusOf(container)).toBeNull();
    });
});

/** A pill of the Urlaub surface by its key. */
const holidayPill = (container: HTMLElement, key: string): HTMLElement | null =>
    holiday(container).querySelector<HTMLElement>(`[data-widget-family-pill="${key}"]`);

/** The Urlaub switch's input. */
const holidaySwitch = (container: HTMLElement): HTMLInputElement | null =>
    holiday(container).querySelector<HTMLInputElement>('[data-heating-holiday-switch] input');

/** A step of the temperature's Stepper-Leiste. */
const temperatureStep = (container: HTMLElement, direction: 'down' | 'up'): HTMLButtonElement | null =>
    holiday(container).querySelector<HTMLButtonElement>(
        `[data-heating-holiday-temperature] [data-heating-step="${direction}"]`,
    );

/** The temperature the stepper shows. */
const temperatureOf = (container: HTMLElement): string =>
    holiday(container).querySelector('[data-heating-holiday-temperature-value]')?.textContent ?? '';

/** The installation's HmIP-WTH-2 as a zone with its Urlaub, each mapping as the hint table stores it. */
const wth2HolidayData = (): Record<string, unknown> => ({
    soll: wth2('1.SET_POINT_TEMPERATURE'),
    betriebsart: wth2('1.SET_POINT_MODE'),
    betriebsartSetzen: wth2('1.CONTROL_MODE'),
    urlaub: wth2('1.PARTY_MODE'),
    urlaubBeginn: wth2('1.PARTY_TIME_START'),
    urlaubEnde: wth2('1.PARTY_TIME_END'),
    urlaubTemperatur: wth2('1.PARTY_SET_POINT_TEMPERATURE'),
    betriebsartZuordnung: { auto: [0], manuell: [1], urlaub: [2] },
    betriebsartSetzenZuordnung: { auto: [0], manuell: [1] },
    urlaubZuordnung: { an: [true], aus: [false] },
    urlaubBeginnZuordnung: { zeitformat: 'YYYY_MM_DD HH:mm' },
    urlaubEndeZuordnung: { zeitformat: 'YYYY_MM_DD HH:mm' },
});

describe('HeatingBoostHolidayCollectionWidget: Urlaub colour rule (ADR-0124 Neutralstufe)', () => {
    /** The theme the widget draws in: the host's light theme without a user theme. */
    const theme = resolveCollectionTheme(Theme('light'), undefined, {});
    /** A colour as the browser writes it, without spaces. */
    const css = (color: string | null | undefined): string => (color ?? '').replace(/\s+/g, '');

    afterEach(() => {
        vi.useRealTimers();
    });

    it('edges the resting VON and BIS fields in the line of the Erhöhte Fläche they lie on', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(NOW);
        const container = await mount(holidayData(), reportingIds({ [bh('urlaub')]: false }));
        const outlines = [...holiday(container).querySelectorAll<HTMLElement>('[data-heating-holiday-field]')].map(
            field => field.querySelector<HTMLElement>('.MuiPickersOutlinedInput-notchedOutline'),
        );

        expect(outlines).toHaveLength(2);
        for (const outline of outlines) {
            expect(css(getComputedStyle(outline!).borderColor)).toBe(css(neutralColors(theme).raised.first.line));
        }
    });
});

describe('HeatingBoostHolidayCollectionWidget: switching Urlaub on writes the ordered sequence', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('neutral device with every parameter: Beginn, Ende, temperature, then Urlaub = an, as timestamps', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(NOW);
        const container = await mount(holidayData({ absenk: 16 }), reportingIds({ [bh('urlaub')]: false }));

        expect(temperatureOf(container)).toContain('16');
        await press(holidayPill(container, 'woche'));
        await press(temperatureStep(container, 'down'));
        expect(temperatureOf(container)).toContain('15.5');
        // The draft writes nothing.
        expect(writes()).toEqual([]);

        await press(holidaySwitch(container));
        expect(writes()).toEqual([
            [bh('urlaubBeginn'), NOW],
            [bh('urlaubEnde'), NOW + 7 * DAY],
            [bh('urlaubTemperatur'), 15.5],
            [bh('urlaub'), true],
        ]);
    });

    it('WTH-2: PARTY_TIME_START, PARTY_TIME_END in its pattern, SET_POINT_MODE = 2, the set-point last; never the party temperature', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(NOW);
        const container = await mount(wth2HolidayData(), allValues());

        await press(holidayPill(container, 'wochenende'));
        await press(holidaySwitch(container));
        expect(writes()).toEqual([
            [wth2('1.PARTY_TIME_START'), '2026_11_29 12:00'],
            [wth2('1.PARTY_TIME_END'), '2026_12_01 12:00'],
            [wth2('1.SET_POINT_MODE'), 2],
            [wth2('1.SET_POINT_TEMPERATURE'), 17],
        ]);
        expect(writes().some(([id]) => id === wth2('1.PARTY_SET_POINT_TEMPERATURE'))).toBe(false);
    });

    it('without a bound Beginn: no VON, the Urlaub starts at once and the pills count from now', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(NOW);
        const container = await mount(
            holidayData({ urlaubBeginn: '', urlaubTemperatur: '' }),
            reportingIds({ [bh('urlaub')]: false }),
        );

        expect(holiday(container).querySelector('[data-heating-holiday-field="begin"]')).toBeNull();
        expect(holiday(container).querySelector('[data-heating-holiday-field="end"]')).not.toBeNull();
        await press(holidayPill(container, 'zweiWochen'));
        await press(holidaySwitch(container));
        expect(writes()).toEqual([
            [bh('urlaubEnde'), NOW + 14 * DAY],
            [bh('urlaub'), true],
            [bh('soll'), 17],
        ]);
    });

    it('keeps the switch locked without an Ende and says why', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(NOW);
        const container = await mount(holidayData(), reportingIds({ [bh('urlaub')]: false }));

        expect(holidaySwitch(container)?.disabled).toBe(true);
        expect(holiday(container).querySelector('[data-heating-holiday-problem]')?.textContent).toBe(
            'heating_urlaub_problem_ende',
        );
        await press(holidaySwitch(container));
        expect(writes()).toEqual([]);
    });
});

describe('HeatingBoostHolidayCollectionWidget: an active Urlaub', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('writes the whole sequence again when its Ende or temperature changes', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(NOW);
        const begin = NOW + DAY;
        const container = await mount(
            holidayData(),
            reportingIds({
                [bh('urlaub')]: true,
                [bh('urlaubBeginn')]: begin,
                [bh('urlaubEnde')]: begin + 2 * DAY,
                [bh('urlaubTemperatur')]: 15,
            }),
        );

        expect(holidaySwitch(container)?.checked).toBe(true);
        expect(temperatureOf(container)).toContain('15');
        await press(holidayPill(container, 'woche'));
        expect(writes()).toEqual([
            [bh('urlaubBeginn'), begin],
            [bh('urlaubEnde'), begin + 7 * DAY],
            [bh('urlaubTemperatur'), 15],
            [bh('urlaub'), true],
        ]);

        socket.setState.mockClear();
        await press(temperatureStep(container, 'up'));
        expect(writes()).toEqual([
            [bh('urlaubBeginn'), begin],
            [bh('urlaubEnde'), begin + 7 * DAY],
            [bh('urlaubTemperatur'), 15.5],
            [bh('urlaub'), true],
        ]);
    });

    it('switches off with Urlaub = aus where it is writable — also a geplant one', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(NOW);
        const container = await mount(
            holidayData(),
            reportingIds({ [bh('urlaub')]: true, [bh('urlaubBeginn')]: NOW + DAY, [bh('urlaubEnde')]: NOW + 3 * DAY }),
        );

        await press(holidaySwitch(container));
        expect(writes()).toEqual([[bh('urlaub'), false]]);
    });

    it('WTH-2: switches off by returning to Auto through „Betriebsart setzen“', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(NOW);
        const container = await mount(
            wth2HolidayData(),
            reportingIds({
                [wth2('1.SET_POINT_MODE')]: 2,
                [wth2('1.PARTY_MODE')]: true,
                [wth2('1.PARTY_TIME_START')]: '2026_11_28 12:00',
                [wth2('1.PARTY_TIME_END')]: '2026_12_02 12:00',
            }),
        );

        expect(holidayStatusOf(container)).toContain('heating_urlaub_laeuft_bis');
        await press(holidaySwitch(container));
        expect(writes()).toEqual([[wth2('1.CONTROL_MODE'), 0]]);
    });

    it('writes nothing after the sequence: the set-point has no debounced ± chain in this type', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(NOW);
        const container = await mount(holidayData({ urlaubTemperatur: '' }), reportingIds({ [bh('urlaub')]: false }));

        await press(holidayPill(container, 'woche'));
        await press(temperatureStep(container, 'up'));
        await press(holidaySwitch(container));
        const sequence = writes();
        expect(sequence.at(-1)).toEqual([bh('soll'), 17.5]);

        // Past the write chain's debounce (300 ms): no late set-point arrives behind the sequence.
        await act(() => new Promise<void>(resolve => setTimeout(resolve, 400)));
        expect(writes()).toEqual(sequence);
    });
});

describe('HeatingBoostHolidayCollectionWidget: Urlaub without a writable Ende or trigger only shows', () => {
    it.each([
        ['no Ende', { urlaubEnde: '' }],
        ['no trigger', { urlaub: '', betriebsartZuordnung: { auto: [0], manuell: [1] } }],
    ])('%s: no fields, a locked switch, nothing written', async (_case, extra) => {
        const container = await mount(holidayData(extra), reportingIds({ [bh('urlaub')]: false }));

        expect(holiday(container).querySelector('[data-heating-holiday-field]')).toBeNull();
        expect(holiday(container).querySelector('[data-widget-family-pill]')).toBeNull();
        expect(holidaySwitch(container)?.disabled).toBe(true);
        expect(writes()).toEqual([]);
    });
});

describe('HeatingBoostHolidayCollectionWidget: the panel says when Urlaub only shows', () => {
    /** The panel's notice field and whether it hides for the given data. */
    const notice = (): { index: number; hidden: (data: Record<string, unknown>) => boolean } => {
        const fields =
            HeatingBoostHolidayCollectionWidget.getWidgetInfo().visAttrs.find(group => group.name === 'binding')
                ?.fields ?? [];
        const index = fields.findIndex(field => field.name === 'urlaub:anzeige');
        const field = fields[index] as unknown as { hidden: (data: Record<string, unknown>) => boolean };
        return { index, hidden: field.hidden };
    };
    /** The objects a pick stores beside the ids (writable unless named). */
    const stored = (readOnly: string[] = []): Record<string, unknown> =>
        Object.fromEntries(
            (['soll', 'urlaub', 'urlaubEnde'] as const).map(field => [
                `${field}Object`,
                { _id: bh(field), write: !readOnly.includes(field), type: field === 'urlaub' ? 'boolean' : 'number' },
            ]),
        );

    it('stands after the Urlaubstemperatur', () => {
        const names =
            HeatingBoostHolidayCollectionWidget.getWidgetInfo()
                .visAttrs.find(group => group.name === 'binding')
                ?.fields.map(field => field.name) ?? [];

        expect(notice().index).toBe(names.indexOf('urlaubTemperatur') + 1);
    });

    it('shows its InfoBox without a writable Ende or trigger, hides while Urlaub may be planned or the zone is unbound', () => {
        const { hidden } = notice();
        const planned = { ...holidayData({ urlaubBeginn: '', urlaubTemperatur: '' }), ...stored() };

        expect(hidden(planned)).toBe(true);
        expect(hidden({ ...planned, urlaubEnde: '' })).toBe(false);
        expect(hidden({ ...planned, ...stored(['urlaub']), betriebsartZuordnung: { auto: [0] } })).toBe(false);
        expect(hidden({})).toBe(true);
    });
});

describe('HeatingBoostHolidayCollectionWidget: reading writes nothing', () => {
    it('renders the zone, its Boost and its countdown without writing a state or an object', async () => {
        await mount(
            withDuration(OWN.duration),
            reportingIds({ [neutral('boost')]: true, [OWN.duration]: 15, [REST]: 10 }),
        );
        await mount(wth2Data(), allValues());

        expect(socket.setState).not.toHaveBeenCalled();
        expect(socket.setObject).not.toHaveBeenCalled();
    });
});

describe('HeatingBoostHolidayCollectionWidget: the example of its KI-Leitfaden, as the assistant writes it', () => {
    /**
     * The guide's example over the installation's HmIP-WTH-2, whose units and time formats the hint
     * table knows, and an own writable Boost-Dauer: no objects, no mappings.
     */
    const example = (): Record<string, unknown> =>
        aiGuideExampleOf(
            'heating_boost_holiday_collection_widget_ai_guide',
            key =>
                ({
                    soll: wth2('1.SET_POINT_TEMPERATURE'),
                    betriebsart: wth2('1.SET_POINT_MODE'),
                    boost: wth2('1.BOOST_MODE'),
                    boostDauer: OWN.duration,
                    boostRestzeit: wth2('1.BOOST_TIME'),
                    urlaub: wth2('1.PARTY_MODE'),
                    urlaubBeginn: wth2('1.PARTY_TIME_START'),
                    urlaubEnde: wth2('1.PARTY_TIME_END'),
                    urlaubTemperatur: wth2('1.PARTY_SET_POINT_TEMPERATURE'),
                })[key],
        );

    afterEach(() => {
        vi.useRealTimers();
    });

    it('reads the zone without objects and mappings and writes nothing while it reads', async () => {
        const container = await mount(example(), allValues());

        expect(headOf(container).name).toBe('Bath');
        expect(container.querySelector('[data-heating-surface="boost"]')).not.toBeNull();
        expect(container.querySelector('[data-heating-surface="holiday"]')).not.toBeNull();
        expect(socket.setState).not.toHaveBeenCalled();
        expect(socket.setObject).not.toHaveBeenCalled();
    });

    it('starts a Boost with the device’s duration: no unit of the Boost-Dauer is derived, so Boost only', async () => {
        const container = await mount(example(), allValues());

        expect(pillsOf(container)).toEqual([]);
        expect(noteOf(container)).toBe('heating_boost_dauer_geraet');
        await press(button(container));
        expect(writes()).toEqual([[wth2('1.BOOST_MODE'), true]]);
    });

    it('switches the Urlaub on in the time format the hint table knows: Beginn, Ende, mode, then the set-point', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(NOW);
        const container = await mount(example(), allValues());

        await press(holidayPill(container, 'wochenende'));
        await press(holidaySwitch(container));
        expect(writes()).toEqual([
            [wth2('1.PARTY_TIME_START'), '2026_11_29 12:00'],
            [wth2('1.PARTY_TIME_END'), '2026_12_01 12:00'],
            [wth2('1.SET_POINT_MODE'), 2],
            [wth2('1.SET_POINT_TEMPERATURE'), 17],
        ]);
    });
});

describe('HeatingBoostHolidayCollectionWidget: the panel binds the Boost-und-Urlaub subset', () => {
    it('lists the Raumthermostat’s Bedeutungen plus Boost-Dauer, Urlaub Beginn, Urlaubstemperatur and the valve list', () => {
        const binding = HeatingBoostHolidayCollectionWidget.getWidgetInfo().visAttrs.find(
            group => group.name === 'binding',
        );
        const names = binding?.fields.map(field => field.name) ?? [];

        expect(names.slice(0, 1)).toEqual(['soll']);
        expect(names).toEqual(
            expect.arrayContaining([
                'bezeichnung',
                'unterzeile',
                'boost',
                'boostBeenden',
                'boostRestzeit',
                'boostDauer',
                'urlaub',
                'urlaubBeginn',
                'urlaubEnde',
                'urlaubTemperatur',
                'erreichbarkeit',
                'ventilAnzahl',
            ]),
        );
        // Each parameter beside its kin, in panel order.
        const at = (name: string): number => names.indexOf(name);
        expect(at('boostRestzeit') < at('boostDauer') && at('boostDauer') < at('urlaub')).toBe(true);
        expect(at('urlaubBeginn') < at('urlaubEnde') && at('urlaubEnde') < at('urlaubTemperatur')).toBe(true);
    });
});

/** The box of the Content-Box (standard Inhaltsabstand 12 px around) for a content of `width` × `height`. */
const outer = (width: number, height: number): ContentBox => ({ width: width + 24, height: height + 24 });

/** The drawn arrangement: nebeneinander, gestapelt or einfach; `null` for the tile. */
const arrangementOf = (container: HTMLElement): string | null =>
    container.querySelector('[data-heating-arrangement]')?.getAttribute('data-heating-arrangement') ?? null;

/** A row of Einfach: its text and its button's key. */
const rowOf = (container: HTMLElement, name: 'boost' | 'holiday'): { text: string; button: string | null } => {
    const row = container.querySelector(`[data-heating-row="${name}"]`);
    return {
        text: row?.querySelector('[data-heating-row-text]')?.textContent ?? '',
        button: row?.querySelector('[data-heating-row-button]')?.getAttribute('data-heating-row-button') ?? null,
    };
};

/** A row's button. */
const rowButton = (container: HTMLElement, name: 'boost' | 'holiday'): HTMLButtonElement | null =>
    container.querySelector<HTMLButtonElement>(`[data-heating-row="${name}"] [data-heating-row-button]`);

describe('HeatingBoostHolidayCollectionWidget: Voll nebeneinander or gestapelt (plan)', () => {
    it('stands the surfaces side by side at the design size and stacks them, across the width, in a high narrow box', async () => {
        const wide = await mount(holidayData(), reportingIds({ [bh('urlaub')]: false }));
        const narrow = (await mountWidget(holidayData(), reportingIds({ [bh('urlaub')]: false }), outer(440, 750)))
            .container;

        expect(arrangementOf(wide)).toBe('nebeneinander');
        expect(arrangementOf(narrow)).toBe('gestapelt');
        const region = narrow.querySelector<HTMLElement>('[data-heating-region="surfaces"]')!;
        expect(getComputedStyle(region).flexDirection).toBe('column');
        expect(getComputedStyle(surface(narrow)).width).toBe('100%');
        expect(holiday(narrow).querySelector('[data-heating-holiday-switch]')).not.toBeNull();
    });
});

describe('HeatingBoostHolidayCollectionWidget: start size (plan)', () => {
    /** Every Bedeutung of the type bound, as the pick of the neutral boost-holiday device stores them. */
    const fullBinding = (): Record<string, unknown> =>
        holidayData({
            ist: bh('ist'),
            boost: bh('boost'),
            boostDauer: bh('boostDauer'),
            boostRestzeit: bh('boostRestzeit'),
            boostZuordnung: { an: [true], aus: [false] },
            boostDauerZuordnung: { einheit: 'min' },
            boostRestzeitZuordnung: { einheit: 'min' },
        });

    it('shows Voll nebeneinander at its start size in the standard frame with every Bedeutung bound', async () => {
        const container = (
            await mountWidget(
                fullBinding(),
                reportingIds({ [bh('urlaub')]: false, [bh('boost')]: false }),
                frameContentBoxOf(BOOST_HOLIDAY_START.size),
            )
        ).container;

        expect(arrangementOf(container)).toBe('nebeneinander');
        expect(pillsOf(container)).toHaveLength(4);
        expect(holiday(container).querySelector('[data-heating-holiday-switch]')).not.toBeNull();
    });
});

describe('HeatingBoostHolidayCollectionWidget: Einfach (plan)', () => {
    /** A box too small for Voll, large enough for Einfach. */
    const EINFACH = outer(400, 200);

    afterEach(() => {
        vi.useRealTimers();
    });

    it('draws two rows instead of the surfaces', async () => {
        const container = (await mountWidget(withDuration(OWN.duration), reportingIds({ [OWN.duration]: 15 }), EINFACH))
            .container;

        expect(arrangementOf(container)).toBe('einfach');
        expect(container.querySelector('[data-heating-surface]')).toBeNull();
        expect(rowOf(container, 'boost')).toEqual({ text: 'heating_neutral_boost · 15:00', button: 'start' });
        expect(rowOf(container, 'holiday').text).toBe('heating_urlaub · heating_neutral_aus');
    });

    it('starts Boost with the preselected duration as Voll does: duration, then Boost', async () => {
        const container = (
            await mountWidget(
                withDuration(OWN.duration),
                reportingIds({ [neutral('boost')]: false, [OWN.duration]: 15 }),
                EINFACH,
            )
        ).container;

        await press(rowButton(container, 'boost'));
        expect(writes()).toEqual([
            [OWN.duration, 15],
            [neutral('boost'), true],
        ]);
    });

    it('counts a running Boost down in its row and ends it as Voll does', async () => {
        const container = (
            await mountWidget(
                withDuration(OWN.duration),
                reportingIds({ [neutral('boost')]: true, [OWN.duration]: 15, [REST]: 10 }),
                EINFACH,
            )
        ).container;

        expect(rowOf(container, 'boost')).toEqual({ text: 'heating_neutral_boost · 10:00', button: 'end' });
        await press(rowButton(container, 'boost'));
        expect(writes()).toEqual([[neutral('boost'), false]]);
    });

    it('ends an active Urlaub from its row as the switch does, its status as the value', async () => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(NOW);
        const end = NOW + 3 * DAY;
        const container = (
            await mountWidget(
                holidayData(),
                reportingIds({ [bh('urlaub')]: true, [bh('urlaubBeginn')]: NOW - DAY, [bh('urlaubEnde')]: end }),
                EINFACH,
            )
        ).container;

        expect(rowOf(container, 'holiday')).toEqual({
            text: `heating_urlaub · heating_urlaub_laeuft_bis(${formatUntil(end, 'en')})`,
            button: 'off',
        });
        await press(rowButton(container, 'holiday'));
        expect(writes()).toEqual([[bh('urlaub'), false]]);
    });

    it('plans an Urlaub in the Mini-Dialog: „Plan“ opens it and writes nothing', async () => {
        const container = (await mountWidget(holidayData(), reportingIds({ [bh('urlaub')]: false }), EINFACH))
            .container;

        expect(rowOf(container, 'holiday').button).toBe('plan');
        await press(rowButton(container, 'holiday'));
        expect(document.body.querySelector('[role="dialog"] [data-widget-family-dialog-title]')?.textContent).toBe(
            'heating_boost_holiday_collection_widget',
        );
        expect(writes()).toEqual([]);
    });

    it('offers no „Plan“ where the Urlaub only shows', async () => {
        const container = (await mountWidget(zoneData(), allValues(), EINFACH)).container;

        expect(rowOf(container, 'holiday')).toEqual({ text: 'heating_urlaub · heating_neutral_aus', button: null });
    });
});

describe('HeatingBoostHolidayCollectionWidget: the tile (plan)', () => {
    /** A box too small for Einfach. */
    const TILE = outer(200, 100);

    /** The tile's main value and footer line. */
    const tileOf = (container: HTMLElement): { main: string; line: string } => ({
        main: container.querySelector('[data-heating-tile-count]')?.textContent ?? '',
        line: container.querySelector('[data-widget-family-tile] [data-heating-hint]')?.textContent ?? '',
    });

    it('says there is no Übersteuerung, and opens the Mini-Dialog on a tap', async () => {
        const container = (await mountWidget(zoneData(), reportingIds({ [neutral('boost')]: false }), TILE)).container;

        expect(arrangementOf(container)).toBeNull();
        expect(tileOf(container).main).toBe('heating_boost_urlaub_keine');
        await press(container.querySelector<HTMLElement>('[data-widget-family-tile] button'));
        expect(document.body.querySelector('[role="dialog"] [data-widget-family-dialog-title]')).not.toBeNull();
        expect(writes()).toEqual([]);
    });

    it('shows a running Boost with its remaining time', async () => {
        const container = (
            await mountWidget(
                withDuration(OWN.duration),
                reportingIds({ [neutral('boost')]: true, [OWN.duration]: 15, [REST]: 10 }),
                TILE,
            )
        ).container;

        expect(tileOf(container).main).toBe('10:00');
    });
});
